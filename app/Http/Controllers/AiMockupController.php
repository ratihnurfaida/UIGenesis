<?php

namespace App\Http\Controllers;

use App\Support\PageLayoutBlueprint;
use App\Support\DraftProjectManager;
use App\Support\ReadableCode;
use App\Support\WorkersAiResponse;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Pool;
use Illuminate\Support\Facades\File;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use JsonException;
use RuntimeException;
use Throwable;
use UnexpectedValueException;

class AiMockupController
{
    private const FREE_MOCKUP_LIMIT = 5;
    private array $generatedAssetFiles = [];

    public function __invoke(Request $request)
    {
        $input = $request->validate([
            'app_name' => ['required', 'string', 'max:80'],
            'category' => ['required', 'in:commerce,productivity,education,wellness,food,portfolio,content'],
            'style' => ['required', 'in:modern,playful,elegant,natural,minimal'],
            'template_name' => ['nullable', 'in:Landing Page,E-Commerce,Blog,Portofolio,Dashboard App,Kafe & Kuliner,Kursus Online,Akademi Burgundy,Kelas Interaktif,Perpustakaan Digital,Travel & Wisata,Beauty & Skincare,Studio Arsitektur,Restoran & Bistro,Wellness & Yoga,Acara & Festival,Hotel & Penginapan,TK & Prasekolah,Fitness Studio,Saltbox — Resep & Masak,Aurelia Finch — Author & Novelist,Your Logo — Kursus Online,Lexa Translations,Ledgerock — Fisioterapi,Showcase — Studio Fotografi,Hollr — Studio Kreatif,Velora — Toko Pilihan,SehatPrima — Klinik & Pusat Medis,Lantera — Berita Lokal,MariBertemu — Nara Wijaya Studio,SMA Cendekia Nusantara'],
            'site_structure' => ['nullable', 'in:single_page,multi_page'],
            'framework' => ['nullable', 'in:html,react,next,laravel'],
            'css_framework' => ['nullable', 'in:css,tailwind'],
            'pages' => ['required', 'array', 'min:1', 'max:12'],
            'pages.*' => ['required', 'string', 'max:80'],
            'features' => ['nullable', 'array', 'max:16'],
            'features.*' => ['string', 'max:80'],
            'project_id' => ['nullable', 'string', 'regex:/^PRJ-[0-9]{6,}$/'],
            'palette' => ['required', 'array'],
            'palette.name' => ['required', 'string', 'max:80'],
            'palette.colors' => ['required', 'array'],
            'palette.colors.primary' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'palette.colors.secondary' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'palette.colors.accent' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'palette.colors.background' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'palette.colors.text' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ]);

        $userId = (string) $request->session()->get('uig_user_id', '');
        $usage = DB::transaction(function () use ($userId): array {
            $user = DB::table('users')->where('id', $userId)->lockForUpdate()->first();
            if (!$user || !$user->email_verified_at) {
                return ['authorized' => false];
            }

            if ($user->plan === 'free' && (int) $user->mockups_used >= self::FREE_MOCKUP_LIMIT) {
                return [
                    'authorized' => true,
                    'limit_reached' => true,
                    'used' => (int) $user->mockups_used,
                    'limit' => self::FREE_MOCKUP_LIMIT,
                ];
            }

            DB::table('users')->where('id', $userId)->increment('mockups_used');

            return [
                'authorized' => true,
                'limit_reached' => false,
                'used' => (int) $user->mockups_used + 1,
                'limit' => $user->plan === 'free' ? self::FREE_MOCKUP_LIMIT : null,
            ];
        });

        if (!$usage['authorized']) {
            return response()->json(['message' => 'Sesi login tidak valid. Silakan masuk kembali.'], 401);
        }

        if ($usage['limit_reached']) {
            return response()->json([
                'limit_reached' => true,
                'used' => $usage['used'],
                'limit' => $usage['limit'],
                'message' => 'Kuota gratis 5 mockup sudah habis. Upgrade akun untuk melanjutkan.',
            ], 429);
        }

        try {
            $input['project_id'] = DraftProjectManager::ensure(
                $userId,
                $input['app_name'],
                $input['category'],
                $input['style'],
                $input['project_id'] ?? null,
            );
        } catch (Throwable $exception) {
            $this->refundUsage($userId);
            throw $exception;
        }

        $generationStartedAt = now();
        try {
            $mockup = $this->generate($input, $userId);
            $this->recordGenerationRun($userId, $input, $mockup, 'completed', true, null, $generationStartedAt);

            return response()->json([
                'mockup' => $mockup,
                'project_id' => $input['project_id'],
                'used' => $usage['used'],
                'limit' => $usage['limit'],
            ]);
        } catch (ConnectionException $exception) {
            $this->removeGeneratedAssets();
            $this->refundUsage($userId);
            $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
            report($exception);

            return response()->json(['message' => 'Tidak dapat menghubungi penyedia AI saat ini. Coba lagi.'], 502);
        } catch (JsonException|UnexpectedValueException $exception) {
            $this->removeGeneratedAssets();
            $this->refundUsage($userId);
            $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
            report($exception);

            return response()->json(['message' => 'AI mengirim struktur mockup yang tidak valid. Coba lagi.'], 502);
        } catch (Throwable $exception) {
            $this->removeGeneratedAssets();
            $this->refundUsage($userId);
            $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
            report($exception);

            $message = match (true) {
                str_contains($exception->getMessage(), 'Workers AI returned HTTP 503') => 'Layanan Workers AI sedang tidak tersedia (503). Tunggu sebentar lalu coba lagi.',
                default => 'Mockup AI belum dapat dibuat. Coba lagi sebentar.',
            };

            return response()->json(['message' => $message], 502);
        }
    }

    private function generate(array $input, string $userId): array
    {
        $accountId = config('cloudflare.account_id');
        $apiToken = config('cloudflare.api_token');
        $model = config('cloudflare.workers_ai_model');
        $imageModel = config('cloudflare.workers_ai_image_model');
        if (!$accountId || !$apiToken || !$imageModel || !$model) {
            throw new RuntimeException('AI text or image provider is not configured.');
        }

        $variationSeed = random_int(100000, 999999);
        $blueprints = PageLayoutBlueprint::assignForPages(
            array_values($input['pages']),
            $input['category'],
            $input['style'],
            array_values($input['features'] ?? []),
            $variationSeed,
        );
        $designPages = [];
        $previousSummaries = [];

        // Meminta satu halaman per panggilan mengurangi risiko model memotong
        // JSON atau menghilangkan CSS/image_prompt pada respons yang panjang,
        // sambil mengunci blueprint arsitektur berbeda untuk setiap halaman.
        foreach ($blueprints as $blueprint) {
            $pageName = $blueprint['page_name'];
            $prompt = $this->buildPagePrompt($input, $blueprint, $previousSummaries);
            $content = $this->requestJson($accountId, $model, $prompt);
            $page = $this->extractPageFromResponse($content, $pageName);
            if (!is_array($page)) {
                throw new UnexpectedValueException('Workers AI omitted generated code for '.$pageName.'.');
            }

            $html = $this->text($page['html'] ?? '');
            $css = $this->text($page['css'] ?? '');
            $imagePrompt = $this->text($page['image_prompt'] ?? '');
            $usesInlineStyles = preg_match('/\sstyle\s*=/i', $html) === 1;
            $isIncomplete = mb_strlen($html) < 120 || $css === '' || $imagePrompt === '' || $usesInlineStyles;
            $diversity = $isIncomplete
                ? ['ok' => false, 'reason' => $usesInlineStyles
                    ? 'HTML memakai inline style. Semua aturan tampilan harus ditulis di CSS terpisah.'
                    : 'HTML, CSS, atau image_prompt terlalu singkat atau kosong.', 'skeleton' => '']
                : PageLayoutBlueprint::inspectDiversity($blueprint, $html, $css, $previousSummaries);

            if ($isIncomplete || !$diversity['ok']) {
                $repairPrompt = $prompt;
                $repairPrompt[] = 'PERBAIKAN WAJIB: '.$diversity['reason']
                    .' Bangun ulang satu halaman ini saja dengan layout "'.$blueprint['id'].'" ('.$blueprint['title'].').'
                    .' Isi name, html (minimal 600 karakter dengan komponen wajib), css (minimal 600 karakter dengan aturan layout & warna lengkap), serta image_prompt yang spesifik.'
                    .' DILARANG menyalin susunan hero + grid 3 kartu generik dari halaman lain.';
                $repaired = $this->requestJson($accountId, $model, $repairPrompt);
                $repairedPage = $this->extractPageFromResponse($repaired, $pageName);
                if (is_array($repairedPage)) {
                    $repairedHtml = $this->text($repairedPage['html'] ?? '');
                    $repairedCss = $this->text($repairedPage['css'] ?? '');
                    $repairedImagePrompt = $this->text($repairedPage['image_prompt'] ?? '');
                    if (mb_strlen($repairedHtml) >= 120 && $repairedCss !== '' && $repairedImagePrompt !== '') {
                        $html = $repairedHtml;
                        $css = $repairedCss;
                        $imagePrompt = $repairedImagePrompt;
                        $usesInlineStyles = preg_match('/\sstyle\s*=/i', $html) === 1;
                        $diversity['skeleton'] = PageLayoutBlueprint::extractSkeleton($html);
                    }
                }
            }

            if (mb_strlen($html) < 80 || $css === '' || $imagePrompt === '' || $usesInlineStyles) {
                $missing = [];
                if (mb_strlen($html) < 80) $missing[] = 'HTML';
                if ($css === '') $missing[] = 'CSS';
                if ($imagePrompt === '') $missing[] = 'image_prompt';
                if ($usesInlineStyles) $missing[] = 'HTML tanpa inline style';
                throw new UnexpectedValueException('Workers AI still returned incomplete '.implode(', ', $missing).' for '.$pageName.' after a repair attempt.');
            }

            $sanitizedHtml = $this->sanitizeHtml($html);
            $sanitizedCss = $this->sanitizeCss($css);
            $previousSummaries[] = [
                'name' => $pageName,
                'layout_id' => $blueprint['id'],
                'layout_title' => $blueprint['title'],
                'skeleton' => $diversity['skeleton'] !== '' ? $diversity['skeleton'] : PageLayoutBlueprint::extractSkeleton($sanitizedHtml),
            ];
            $designPages[] = [
                'name' => $pageName,
                'html' => $sanitizedHtml,
                'css' => $sanitizedCss,
                'image_prompt' => mb_substr($imagePrompt, 0, 1800),
            ];
        }

        $imageResponses = [];
        foreach (array_chunk(array_keys($designPages), 4) as $imageBatch) {
            $batchResponses = Http::pool(function (Pool $pool) use ($designPages, $imageBatch, $accountId, $apiToken, $imageModel): array {
                $requests = [];
                foreach ($imageBatch as $index) {
                    $page = $designPages[$index];
                    $requests['image'.$index] = $pool->as('image'.$index)
                        ->withToken($apiToken)->acceptJson()->timeout(120)
                        ->post("https://api.cloudflare.com/client/v4/accounts/{$accountId}/ai/run/{$imageModel}", [
                            'prompt' => $page['image_prompt'], 'steps' => 4,
                        ]);
                }
                return $requests;
            });
            $imageResponses += $batchResponses;
        }

        $images = [];
        foreach ($designPages as $index => $page) {
            $response = $imageResponses['image'.$index] ?? null;
            if (!$response || !$response->successful()) {
                throw new RuntimeException('Workers AI image generation failed for page '.$page['name'].'.');
            }
            $imageBase64 = $response->json('result.image');
            if (!is_string($imageBase64) || $imageBase64 === '') {
                throw new UnexpectedValueException('Workers AI did not return an image for page '.$page['name'].'.');
            }
            if (str_starts_with($imageBase64, 'data:image/')) {
                $imageBase64 = substr($imageBase64, (int) strpos($imageBase64, ',') + 1);
            }
            $binary = base64_decode($imageBase64, true);
            if ($binary === false || $binary === '' || strlen($binary) > 8_000_000) {
                throw new UnexpectedValueException('Workers AI returned an invalid or oversized image.');
            }
            $images[$index] = $binary;
        }

        $assetFolder = 'public/generated-ai/'.substr(hash('sha256', $userId), 0, 16).'/'.bin2hex(random_bytes(8));
        $assetDirectory = public_path(str_replace('public/', '', $assetFolder));
        File::ensureDirectoryExists($assetDirectory);
        $pages = [];
        foreach ($designPages as $index => $page) {
            $filename = 'page-'.($index + 1).'.jpg';
            $path = $assetDirectory.DIRECTORY_SEPARATOR.$filename;
            if (File::put($path, $images[$index]) === false) {
                throw new RuntimeException('Could not save a generated mockup image.');
            }
            $this->generatedAssetFiles[] = $path;
            $assetUrl = url(str_replace('public/', '', $assetFolder).'/'.$filename);
            $safeAssetUrl = htmlspecialchars($assetUrl, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $imageMarkup = '<img class="ai-generated-visual" src="'.$safeAssetUrl.'" alt="Visual yang dibuat AI untuk '.htmlspecialchars($page['name'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8').'">';
            $page['html'] = str_replace('{{AI_IMAGE}}', $safeAssetUrl, $page['html']);
            $imageCount = 0;
            $page['html'] = preg_replace_callback('/<img\b[^>]*>/i', function () use (&$imageCount, $imageMarkup): string {
                return $imageCount++ === 0 ? $imageMarkup : '';
            }, $page['html']) ?? $page['html'];
            if ($imageCount === 0) $page['html'] = $imageMarkup.$page['html'];
            unset($page['image_prompt']);
            $page['image_url'] = $assetUrl;
            $pages[] = $page;
        }

        $this->generatedAssetFiles = [];
        return ['pages' => $pages];
    }

    /**
     * Susun prompt terarah per halaman agar tiap halaman memakai struktur layout unik.
     *
     * @param  array<string, mixed>  $input
     * @param  array<string, mixed>  $blueprint
     * @param  array<int, array{name:string, layout_id:string, layout_title:string, skeleton:string}>  $previousSummaries
     * @return array<int, string>
     */
    private function buildPagePrompt(array $input, array $blueprint, array $previousSummaries): array
    {
        $usedLayouts = array_map(
            static fn (array $item): string => $item['name'].' => '.$item['layout_id'].' ('.$item['layout_title'].')',
            $previousSummaries,
        );
        $templateDirection = !empty($input['template_name'])
            ? 'Template pilihan pengguna: "'.$input['template_name'].'". Pertahankan ciri visual template sebagai satu sistem desain di semua halaman: karakter navigasi, tipografi, bentuk komponen, treatment gambar, dan ritme layout. Susun struktur tiap halaman sesuai fungsinya dan blueprint halaman tersebut. Isi konten harus dibuat dari kategori, nama aplikasi, halaman, serta fitur pada formulir; jangan menyalin teks demo atau membatasi hasil menjadi isi template contoh. Palet yang dipilih pengguna tetap menjadi sumber semua warna.'
            : null;

        return [
            'Rancang TEPAT SATU halaman website: "'.$blueprint['page_name'].'" untuk aplikasi "'.$input['app_name'].'" (kategori: '.$input['category'].', gaya: '.$input['style'].').',
            ...($templateDirection ? [$templateDirection] : []),
            ($input['site_structure'] ?? 'multi_page') === 'single_page'
                ? 'STRUKTUR SITUS: SATU HALAMAN PANJANG. Halaman ini adalah satu bagian/section di dalam satu dokumen yang bisa di-scroll. Jangan buat navigasi global atau pembungkus website penuh yang berulang. Beri section id="ug-section-'.Str::slug($blueprint['page_name']).'". Link ke bagian lain harus memakai href="#ug-section-NAMA-BAGIAN".'
                : 'STRUKTUR SITUS: MULTI-PAGE. Halaman ini adalah dokumen/layar terpisah. Navigasi antarhalaman gunakan data-prototype-page dengan nama halaman persis.',
            'PENTING - VARIASI ANTARHALAMAN: Setiap halaman di aplikasi ini WAJIB memiliki struktur HTML, komposisi CSS grid, dan komponen UI yang BERBEDA. DILARANG menggunakan template single-page yang sama (misal header + hero besar + 3 kartu yang sama) untuk halaman ini.',
            'Blueprint layout WAJIB untuk halaman ini -> ID: '.$blueprint['id'].' ('.$blueprint['title'].').',
            'Pola navigasi: '.$blueprint['navigation_style'].'.',
            'Struktur grid & komposisi wajib: '.$blueprint['grid_structure'],
            'Komponen HTML wajib ada di halaman ini: '.implode('; ', $blueprint['required_components']).'.',
            'Penempatan visual AI: '.$blueprint['image_placement'],
            $usedLayouts !== []
                ? 'Layout yang SUDAH dipakai halaman sebelumnya (JANGAN diulang struktur & susunan DOM-nya): '.implode(' | ', $usedLayouts).'.'
                : 'Ini halaman pertama; jadikan tampilannya khas sesuai perannya tanpa mendominasi gaya halaman transaksi/dashboard.',
            'Keluarkan JSON {"pages":[{"name":"'.$blueprint['page_name'].'","html":"fragmen HTML halaman","css":"CSS lengkap halaman ini","image_prompt":"prompt bahasa Inggris spesifik sesuai peran halaman: '.$blueprint['image_prompt_style'].'"}]}. HTML harus fragmen, jangan bungkus dengan doctype/html/head/body.',
            'Gunakan kelas tata letak bawaan berikut agar grid selalu rapi dan responsif: .ug-shell (pembungkus utama), .ug-nav (header), .ug-hero (hero 2 kolom), .ug-toolbar (bar pencarian & filter), .ug-catalog (sidebar + grid katalog), .ug-sidebar (panel filter/menu kiri), .ug-grid-3 / .ug-grid-2 (grid kartu), .ug-detail (galeri + spesifikasi), .ug-cart + .ug-cart-list + .ug-cart-row + .ug-summary (keranjang), .ug-dash + .ug-kpi (dashboard), .ug-stepper + .ug-form-grid (checkout/form), .ug-badge, .ug-chip, .ug-price, .ug-breadcrumb. Kamu tetap bebas menambahkan gaya CSS tambahan pada elemen-elemen ini.',
            'Setiap HTML wajib memuat <img class="ai-generated-visual" src="{{AI_IMAGE}}" alt="..."> TEPAT SATU KALI. DILARANG membuat tag <img> kedua (untuk thumbnail kartu lain gunakan <div class="ug-thumb-placeholder"></div>). Untuk MULTI-PAGE, tautan navigasi utama wajib memakai <a href="#" data-prototype-page="NAMA HALAMAN"> dengan nama persis dari all_pages; jangan gunakan URL dashboard, route, atau pathname. Untuk SATU HALAMAN, tautan navigasi wajib menuju id section dengan href="#ug-section-slug".',
            'DILARANG keras memakai Bootstrap (class="row", "col-md-*"), FontAwesome (class="fa*"), teks generik seperti "Kategori 1", "Produk 2", "Nama Produk", JavaScript, event handler, inline style="...", iframe, script, form action eksternal, font eksternal, URL eksternal, atau lorem ipsum. Tulis nama produk/konten nyata berbahasa Indonesia sesuai '.$input['app_name'].'.',
            'Jangan pernah menulis position:fixed, position:absolute, width:100vw, height:100vh, atau margin negatif; dan JANGAN menimpa rule grid desktop (misal grid-template-columns: 1.6fr 1fr) dengan 1fr di luar @media(max-width:768px).',
            'Gunakan CSS mandiri tanpa @import dan tanpa url(). Semua warna wajib memakai var(--primary), var(--secondary), var(--accent), var(--background), atau var(--text). Gunakan var(--text) untuk teks biasa (bukan var(--primary)). Batas ringkas: HTML maksimal 3600 karakter, CSS maksimal 3800 karakter.',
            'Konten UI berbahasa Indonesia, image_prompt berbahasa Inggris tanpa teks/logo di dalam gambar.',
            'Konteks: '.json_encode([
                'app_name' => $input['app_name'],
                'category' => $input['category'],
                'style' => $input['style'],
                'selected_template' => $input['template_name'] ?? null,
                'site_structure' => $input['site_structure'] ?? 'multi_page',
                'highlight_features' => $blueprint['relevant_features'],
                'all_features' => array_values($input['features'] ?? []),
                'palette' => $input['palette'],
                'all_pages' => array_values($input['pages']),
                'target_page' => $blueprint['page_name'],
                'layout_id' => $blueprint['id'],
                'page_seed' => $blueprint['page_seed'],
            ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ];
    }

    private function extractPageFromResponse(array $content, string $pageName): ?array
    {
        $pages = $content['pages'] ?? null;
        if (!is_array($pages)) {
            throw new UnexpectedValueException('Workers AI did not return generated HTML pages.');
        }

        $targetKey = $this->pageKey($pageName);
        foreach ($pages as $generatedPage) {
            if (!is_array($generatedPage)) {
                continue;
            }
            $name = $this->text($generatedPage['name'] ?? '');
            if ($name !== '' && $this->pageKey($name) === $targetKey) {
                return $generatedPage;
            }
        }

        return is_array($pages[0] ?? null) ? $pages[0] : null;
    }

    private function requestJson(string $accountId, string $model, array $prompt): array
    {
        $apiToken = config('cloudflare.api_token');
        for ($attempt = 0; $attempt < 2; $attempt++) {
            $attemptPrompt = $prompt;
            if ($attempt === 1) $attemptPrompt[] = 'Perbaiki dan ringkas keluaran. Pastikan JSON valid dan tiap halaman memiliki name, html, css, image_prompt.';
            $response = Http::withToken($apiToken)->acceptJson()->timeout(90)
                ->post("https://api.cloudflare.com/client/v4/accounts/{$accountId}/ai/run/{$model}", [
                    'messages' => [
                        ['role' => 'system', 'content' => 'Kamu adalah desainer produk dan frontend developer senior. Rancang setiap halaman dengan arsitektur layout dan komponen UI yang berbeda sesuai perannya, bukan satu template hero+kartu yang diulang. Keluarkan JSON saja.'],
                        ['role' => 'user', 'content' => implode("\n", $attemptPrompt)],
                    ],
                    'response_format' => ['type' => 'json_object'],
                    'chat_template_kwargs' => ['enable_thinking' => false],
                    'max_tokens' => 4096, 'temperature' => 0.9, 'top_p' => 0.95,
                ]);
            if (!$response->successful()) throw new RuntimeException('Workers AI returned HTTP '.$response->status());
            $decoded = WorkersAiResponse::decodeObject($response->json() ?? [], 'pages');
            if (is_array($decoded)) return $decoded;
        }
        throw new UnexpectedValueException('Workers AI response did not contain a valid pages array.');
    }

    private function sanitizeHtml(string $html): string
    {
        $html = mb_substr($html, 0, 30000);
        if (preg_match('#<body\b[^>]*>(.*?)</body\s*>#is', $html, $body)) $html = $body[1];
        $html = preg_replace('#<!doctype[^>]*>|</?(?:html|head|body|title)\b[^>]*>#i', '', $html) ?? $html;
        $html = preg_replace('#<(script|iframe|object|embed|base|meta|link)\b[^>]*>.*?</\1\s*>#is', '', $html) ?? $html;
        $html = preg_replace('#<style\b[^>]*>.*?</style\s*>#is', '', $html) ?? $html;
        $html = preg_replace('#<(script|iframe|object|embed|base|meta|link)\b[^>]*/?>#is', '', $html) ?? $html;
        $html = preg_replace('/\s+on[a-z]+\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $html) ?? $html;
        $html = preg_replace('/\s+style\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $html) ?? $html;
        $html = preg_replace_callback('/\s+href\s*=\s*(["\'])(.*?)\1/is', static function (array $match): string {
            $href = trim($match[2]);
            // Preview links may only stay in the current page. Cross-page prototype links
            // are handled by the dashboard using their data-prototype-page attribute.
            if ($href !== '' && str_starts_with($href, '#') && !preg_match('/[\r\n]/', $href)) {
                return ' href="' . htmlspecialchars($href, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '"';
            }
            return ' href="#"';
        }, $html) ?? $html;
        $html = preg_replace_callback('/\s+href\s*=\s*([^\s>"\']+)/i', static function (array $match): string {
            return str_starts_with($match[1], '#')
                ? ' href="' . htmlspecialchars($match[1], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '"'
                : ' href="#"';
        }, $html) ?? $html;
        $html = preg_replace('/\s+target\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $html) ?? $html;
        $html = preg_replace('/\s+(action|formaction)\s*=\s*(["\'])(.*?)\2/is', ' $1="#"', $html) ?? $html;
        // Hapus ikon FontAwesome mati (tidak dimuat di preview iframe).
        $html = preg_replace('/<i\b[^>]*class\s*=\s*["\'][^"\']*\bfa-(?:angle|chevron)-right\b[^"\']*["\'][^>]*>\s*<\/i>/i', '›', $html) ?? $html;
        $html = preg_replace('/<i\b[^>]*class\s*=\s*["\'][^"\']*\bfas?\b[^"\']*["\'][^>]*>\s*<\/i>/i', '', $html) ?? $html;
        // Sisakan tepat satu tag <img> (yang memuat {{AI_IMAGE}}, atau tag pertama); ganti sisanya agar tidak ada ikon gambar rusak.
        $keptMainImage = false;
        $hasPlaceholderToken = str_contains($html, '{{AI_IMAGE}}');
        $html = preg_replace_callback('/<img\b[^>]*>/i', static function (array $match) use (&$keptMainImage, $hasPlaceholderToken): string {
            $tag = $match[0];
            if ($hasPlaceholderToken) {
                if (str_contains($tag, '{{AI_IMAGE}}') && !$keptMainImage) {
                    $keptMainImage = true;
                    return $tag;
                }
                return '<div class="ug-thumb-placeholder" aria-hidden="true"></div>';
            }
            if (!$keptMainImage) {
                $keptMainImage = true;
                return $tag;
            }
            return '<div class="ug-thumb-placeholder" aria-hidden="true"></div>';
        }, $html) ?? $html;
        return trim($html);
    }

    private function sanitizeCss(string $css): string
    {
        $css = mb_substr($css, 0, 40000);
        $css = preg_replace('/@import\b[^;]*;?/i', '', $css) ?? $css;
        $css = preg_replace('/url\s*\([^)]*\)/i', 'none', $css) ?? $css;
        $css = preg_replace('/expression\s*\([^)]*\)/i', 'none', $css) ?? $css;
        $css = preg_replace('/(?:-moz-binding|behavior)\s*:[^;}]+;?/i', '', $css) ?? $css;
        // Perbaiki kesalahan CSS umum dari AI yang merusak layout di dalam iframe preview.
        $css = preg_replace('/\.@media\b/i', '@media', $css) ?? $css;
        $css = preg_replace('/position\s*:\s*fixed\b/i', 'position:static', $css) ?? $css;
        $css = preg_replace('/\b100vw\b/i', '100%', $css) ?? $css;
        $css = preg_replace('/height\s*:\s*100vh\b/i', 'min-height:420px', $css) ?? $css;
        $css = preg_replace('/(?:margin-left|left|margin-right|right)\s*:\s*-[^;}]+;?/i', '', $css) ?? $css;
        $css = preg_replace('#</style#i', '\\3c /style', $css) ?? $css;
        return trim($css);
    }

    private function removeGeneratedAssets(): void
    {
        foreach ($this->generatedAssetFiles as $path) {
            if (is_file($path)) @unlink($path);
        }
        $this->generatedAssetFiles = [];
    }

    private function pageKey(string $value): string
    {
        return mb_strtolower(preg_replace('/[^\pL\pN]+/u', '', trim($value)) ?? trim($value));
    }

    private function text($value): string
    {
        if (is_string($value) || is_numeric($value)) return trim((string) $value);
        return '';
    }

    private function refundUsage(string $userId): void
    {
        DB::table('users')->where('id', $userId)->where('mockups_used', '>', 0)->decrement('mockups_used');
    }

    private function recordGenerationRun(string $userId, array $input, ?array $response, string $status, bool $consumesQuota, ?string $error = null, $startedAt = null): void
    {
        try {
            $generationId = ReadableCode::nextId('generation_runs');
            DB::table('generation_runs')->insert([
                'id' => $generationId,
                'user_id' => $userId,
                'project_id' => $input['project_id'],
                'generation_type' => 'mockup',
                'provider' => 'cloudflare-workers-ai',
                'model' => config('cloudflare.workers_ai_model'),
                'status' => $status,
                'consumes_quota' => $consumesQuota,
                'request_payload' => json_encode([
                    'app_name' => $input['app_name'], 'category' => $input['category'], 'style' => $input['style'],
                    'pages' => $input['pages'], 'features' => $input['features'] ?? [], 'palette' => $input['palette'],
                    'site_structure' => $input['site_structure'] ?? 'multi_page',
                ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'response_payload' => $response ? json_encode($response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
                'error_message' => $error ? mb_substr($error, 0, 60000) : null,
                'started_at' => $startedAt ?? now(),
                'finished_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}
