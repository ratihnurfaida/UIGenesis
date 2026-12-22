<?php

namespace App\Http\Controllers;

use App\Support\PageLayoutBlueprint;
use App\Support\DraftProjectManager;
use App\Support\ReadableCode;
use App\Support\WorkersAiResponse;
use App\Support\MockupPaletteUsage;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\Response;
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
            'regenerate_page' => ['nullable', 'string', 'max:80'],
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
        if (!empty($input['regenerate_page']) && !in_array($input['regenerate_page'], $input['pages'], true)) {
            return response()->json(['message' => 'Halaman yang dipilih tidak ada di proyek ini.'], 422);
        }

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
        return response()->stream(function () use ($input, $userId, $usage, $generationStartedAt): void {
            @ini_set('output_buffering', 'off');
            @ini_set('zlib.output_compression', '0');
            while (ob_get_level() > 0) @ob_end_flush();
            $generatedPages = 0;
            $send = static function (array $event): void {
                echo json_encode($event, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE)."\n";
                if (ob_get_level() > 0) @ob_flush();
                flush();
            };
            $send(['type' => 'start', 'project_id' => $input['project_id'], 'used' => $usage['used'], 'limit' => $usage['limit'], 'total' => !empty($input['regenerate_page']) ? 1 : count($input['pages'])]);

            try {
                $mockup = $this->generate($input, $userId, function (string $type, array $payload) use ($send, &$generatedPages): void {
                    if ($type === 'page') $generatedPages++;
                    $send(['type' => $type, ...$payload]);
                });
                $this->recordGenerationRun($userId, $input, $mockup, 'completed', true, null, $generationStartedAt);
                $send(['type' => 'complete', 'project_id' => $input['project_id'], 'used' => $usage['used'], 'limit' => $usage['limit'], 'total' => count($mockup['pages'])]);
            } catch (ConnectionException $exception) {
                if ($generatedPages === 0) $this->removeGeneratedAssets();
                $this->refundUsage($userId);
                $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
                report($exception);
                $send(['type' => 'error', 'message' => 'Tidak dapat menghubungi penyedia AI saat ini. Coba lagi.', 'used' => (int) DB::table('users')->where('id', $userId)->value('mockups_used'), 'limit' => $usage['limit']]);
            } catch (JsonException|UnexpectedValueException $exception) {
                if ($generatedPages === 0) $this->removeGeneratedAssets();
                $this->refundUsage($userId);
                $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
                report($exception);
                $send(['type' => 'error', 'message' => 'AI mengirim struktur mockup yang tidak valid. Coba lagi.', 'used' => (int) DB::table('users')->where('id', $userId)->value('mockups_used'), 'limit' => $usage['limit']]);
            } catch (Throwable $exception) {
                if ($generatedPages === 0) $this->removeGeneratedAssets();
                $this->refundUsage($userId);
                $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
                report($exception);
                $error = $exception->getMessage();
                $message = match (true) {
                    str_contains($error, 'OPENAI_API_KEY is not configured') => 'Tambahkan OPENAI_API_KEY ke file .env, lalu bersihkan konfigurasi Laravel.',
                    str_contains($error, 'OpenAI returned HTTP 401') => 'Kunci API OpenAI tidak valid. Periksa OPENAI_API_KEY di file .env.',
                    str_contains($error, 'OpenAI returned HTTP 403') => 'Akses model gambar OpenAI ditolak. Periksa verifikasi organisasi dan izin model di API Platform.',
                    str_contains($error, 'OpenAI rate limit returned') => 'OpenAI sedang membatasi laju permintaan. Tunggu sebentar sebelum mencoba lagi.',
                    str_contains($error, 'OpenAI quota/billing limit returned') => 'Kuota atau batas penggunaan API OpenAI tercapai. Periksa Billing dan Limits.',
                    str_contains($error, 'OpenAI returned HTTP 429') => 'OpenAI menolak permintaan (429). Periksa API Logs dan Limits untuk mengetahui penyebabnya.',
                    str_contains($error, 'Workers AI returned HTTP 503') => 'Layanan Workers AI sedang tidak tersedia (503). Tunggu sebentar lalu coba lagi.',
                    default => 'Mockup AI belum dapat dibuat. Coba lagi sebentar.',
                };
                $send(['type' => 'error', 'message' => $message, 'used' => (int) DB::table('users')->where('id', $userId)->value('mockups_used'), 'limit' => $usage['limit']]);
            }
        }, 200, [
            'Content-Type' => 'application/x-ndjson; charset=UTF-8',
            'Cache-Control' => 'no-cache, no-transform',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    private function generate(array $input, string $userId, ?callable $onProgress = null): array
    {
        $textProvider = config('ai.mockup_text_provider', 'cloudflare');
        $imageProvider = config('ai.mockup_image_provider', 'cloudflare');
        $accountId = config('cloudflare.account_id');
        $apiToken = config('cloudflare.api_token');
        $model = $textProvider === 'openai'
            ? config('openai.mockup_model')
            : config('cloudflare.workers_ai_model');
        $imageModel = $imageProvider === 'openai'
            ? config('openai.image_model')
            : config('cloudflare.workers_ai_image_model');
        if (!in_array($textProvider, ['cloudflare', 'openai'], true) || !$model) {
            throw new RuntimeException('AI mockup text provider is not configured.');
        }
        if (!in_array($imageProvider, ['cloudflare', 'openai'], true) || !$imageModel) {
            throw new RuntimeException('AI mockup image provider is not configured.');
        }
        if (($textProvider === 'openai' || $imageProvider === 'openai') && !config('openai.api_key')) {
            throw new RuntimeException('OPENAI_API_KEY is not configured.');
        }
        if (($textProvider === 'cloudflare' || $imageProvider === 'cloudflare') && (!$accountId || !$apiToken)) {
            throw new RuntimeException('Cloudflare text generation is not configured.');
        }

        $variationSeed = random_int(100000, 999999);
        $blueprints = PageLayoutBlueprint::assignForPages(
            array_values($input['pages']),
            $input['category'],
            $input['style'],
            array_values($input['features'] ?? []),
            $variationSeed,
        );
        if (!empty($input['regenerate_page'])) {
            $blueprints = array_values(array_filter(
                $blueprints,
                static fn (array $blueprint): bool => ($blueprint['page_name'] ?? null) === $input['regenerate_page'],
            ));
            if (!$blueprints) throw new UnexpectedValueException('The selected page blueprint was not found.');
        }
        $designPages = [];
        $previousSummaries = [];

        // Meminta satu halaman per panggilan mengurangi risiko model memotong
        // JSON atau menghilangkan CSS/image_prompt pada respons yang panjang,
        // sambil mengunci blueprint arsitektur berbeda untuk setiap halaman.
        foreach ($blueprints as $blueprint) {
            $pageName = $blueprint['page_name'];
            if ($onProgress) $onProgress('page-start', ['name' => $pageName, 'index' => count($designPages) + 1, 'total' => count($blueprints)]);
            $prompt = $this->buildPagePrompt($input, $blueprint, $previousSummaries);
            $content = $this->requestJson($textProvider, $model, $prompt);
            $page = $this->extractPageFromResponse($content, $pageName);
            if (!is_array($page)) {
                throw new UnexpectedValueException('Workers AI omitted generated code for '.$pageName.'.');
            }

            $html = $this->text($page['html'] ?? '');
            $css = $this->text($page['css'] ?? '');
            $imagePrompt = $this->text($page['image_prompt'] ?? '');
            $usesInlineStyles = preg_match('/\sstyle\s*=/i', $html) === 1;
            $usesPalette = MockupPaletteUsage::referencesPalette($css);
            $isIncomplete = mb_strlen($html) < 120 || $css === '' || $imagePrompt === '' || $usesInlineStyles || !$usesPalette;
            $diversity = $isIncomplete
                ? ['ok' => false, 'reason' => $usesInlineStyles
                    ? 'HTML memakai inline style. Semua aturan tampilan harus ditulis di CSS terpisah.'
                    : (!$usesPalette ? 'CSS belum merujuk variabel palet background, text dan warna identitas.' : 'HTML, CSS, atau image_prompt terlalu singkat atau kosong.'), 'skeleton' => '']
                : PageLayoutBlueprint::inspectDiversity($blueprint, $html, $css, $previousSummaries);

            if ($isIncomplete || !$diversity['ok']) {
                $repairPrompt = $prompt;
                $repairPrompt[] = 'PERBAIKAN WAJIB: '.$diversity['reason']
                    .' Bangun ulang satu halaman ini saja dengan layout "'.$blueprint['id'].'" ('.$blueprint['title'].').'
                    .' Isi name, html (minimal 600 karakter dengan komponen wajib), css (minimal 600 karakter dengan aturan layout & warna lengkap), serta image_prompt yang spesifik.'
                    .' DILARANG menyalin susunan hero + grid 3 kartu generik dari halaman lain.';
                $repaired = $this->requestJson($textProvider, $model, $repairPrompt);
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
            if (!MockupPaletteUsage::referencesPalette($css)) {
                throw new UnexpectedValueException('Workers AI belum menggunakan variabel palet pada '.$pageName.'.');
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
            if ($onProgress) {
                $previewPage = end($designPages);
                $previewPage['html'] = preg_replace(
                    '/<img\b[^>]*>/i',
                    '<div class="ai-generated-visual ug-thumb-placeholder" role="img" aria-label="Visual sedang disiapkan"></div>',
                    $previewPage['html'],
                    1,
                ) ?? $previewPage['html'];
                unset($previewPage['image_prompt']);
                $onProgress('page', ['page' => $previewPage, 'index' => count($designPages), 'total' => count($blueprints)]);
            }
        }

        $assetFolder = 'public/generated-ai/'.substr(hash('sha256', $userId), 0, 16).'/'.bin2hex(random_bytes(8));
        $assetDirectory = public_path(str_replace('public/', '', $assetFolder));
        File::ensureDirectoryExists($assetDirectory);
        $pages = [];
        if ($onProgress) $onProgress('images-start', ['total' => count($designPages)]);
        foreach (array_chunk(array_keys($designPages), 4) as $imageBatch) {
            $batchResponses = Http::pool(function (Pool $pool) use ($designPages, $imageBatch, $imageProvider, $accountId, $apiToken, $imageModel): array {
                $requests = [];
                foreach ($imageBatch as $index) {
                    $page = $designPages[$index];
                    $request = $pool->as('image'.$index)->acceptJson()->timeout(180);
                    $requests['image'.$index] = $imageProvider === 'openai'
                        ? $request->withToken(config('openai.api_key'))
                            ->post('https://api.openai.com/v1/images/generations', [
                                'model' => $imageModel,
                                'prompt' => $page['image_prompt'],
                                'size' => config('openai.image_size', '1024x1024'),
                                'quality' => config('openai.image_quality', 'low'),
                                'output_format' => 'jpeg',
                                'n' => 1,
                            ])
                        : $request->withToken($apiToken)
                            ->post("https://api.cloudflare.com/client/v4/accounts/{$accountId}/ai/run/{$imageModel}", [
                                'prompt' => $page['image_prompt'], 'steps' => 4,
                            ]);
                }
                return $requests;
            });
            foreach ($imageBatch as $index) {
                $page = $designPages[$index];
                $response = $batchResponses['image'.$index] ?? null;
                if (!$response || !$response->successful()) {
                    if ($imageProvider === 'openai' && $response) {
                        throw $this->openAiRequestException($response);
                    }
                    throw new RuntimeException('Workers AI image generation failed for page '.$page['name'].'.');
                }
                $imageBase64 = $imageProvider === 'openai'
                    ? $response->json('data.0.b64_json')
                    : $response->json('result.image');
                if (!is_string($imageBase64) || $imageBase64 === '') {
                    throw new UnexpectedValueException(ucfirst($imageProvider).' did not return an image for page '.$page['name'].'.');
                }
                if (str_starts_with($imageBase64, 'data:image/')) {
                    $imageBase64 = substr($imageBase64, (int) strpos($imageBase64, ',') + 1);
                }
                $binary = base64_decode($imageBase64, true);
                if ($binary === false || $binary === '' || strlen($binary) > 8_000_000) {
                    throw new UnexpectedValueException(ucfirst($imageProvider).' returned an invalid or oversized image.');
                }
                $filename = 'page-'.($index + 1).'.jpg';
                $path = $assetDirectory.DIRECTORY_SEPARATOR.$filename;
                if (File::put($path, $binary) === false) {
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
                $pages[$index] = $page;
                if ($onProgress) $onProgress('image', ['page' => $page, 'index' => $index + 1, 'total' => count($designPages)]);
            }
        }

        $this->generatedAssetFiles = [];
        ksort($pages);
        return ['pages' => array_values($pages)];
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
            'Gunakan CSS mandiri tanpa @import dan tanpa url(). Gunakan variabel palet pengguna: --primary untuk tindakan utama dan identitas, --secondary untuk elemen pendukung, --accent untuk penekanan terbatas, --background untuk kanvas, --text untuk teks utama. Pertahankan kelima nilai pada semua halaman. Gunakan color-mix dengan variabel untuk hover, border, surface dan teks pendukung sesuai kebutuhan. Warna foto, logo dan status semantik boleh tetap alami. Panduan komposisi 60-30-10 bersifat fleksibel, utamakan kebutuhan dan keterbacaan. Pastikan teks, tautan dan label tombol terbaca pada latar aktual. Pilih foreground terang atau gelap yang kontras untuk tombol dan permukaan khusus. Jangan ubah nilai palet untuk memenuhi kontras. Batas ringkas: HTML maksimal 3600 karakter, CSS maksimal 3800 karakter.',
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

    private function openAiRequestException(Response $response): RuntimeException
    {
        $apiError = $response->json('error', []);
        $errorCode = (string) (data_get($apiError, 'code') ?? data_get($apiError, 'type') ?? '');
        $errorDetail = strtolower((string) data_get($apiError, 'message', ''));
        $errorPrefix = match (true) {
            $response->status() === 429 && (str_contains($errorCode, 'rate_limit') || str_contains($errorDetail, 'rate limit')) => 'OpenAI rate limit returned',
            $response->status() === 429 && (in_array($errorCode, ['insufficient_quota', 'credit_balance_exhausted', 'organization_usage_limit_exceeded', 'organization_spend_limit_exceeded', 'project_spend_limit_exceeded', 'api_key_spend_limit_exceeded'], true) || str_contains($errorDetail, 'quota')) => 'OpenAI quota/billing limit returned',
            default => 'OpenAI returned',
        };

        return new RuntimeException($errorPrefix.' HTTP '.$response->status().($errorCode !== '' ? ' code '.$errorCode : ''));
    }

    private function requestJson(string $provider, string $model, array $prompt): array
    {
        for ($attempt = 0; $attempt < 2; $attempt++) {
            $attemptPrompt = $prompt;
            if ($attempt === 1) $attemptPrompt[] = 'Perbaiki dan ringkas keluaran. Pastikan JSON valid dan tiap halaman memiliki name, html, css, image_prompt.';

            if ($provider === 'openai') {
                $response = Http::withToken(config('openai.api_key'))->acceptJson()->timeout(90)
                    ->post('https://api.openai.com/v1/responses', [
                        'model' => $model,
                        'instructions' => 'Kamu adalah desainer produk dan frontend developer senior. Rancang setiap halaman dengan arsitektur layout dan komponen UI yang berbeda sesuai perannya, bukan satu template hero+kartu yang diulang. Keluarkan JSON sesuai skema.',
                        'input' => implode("\n", $attemptPrompt),
                        'reasoning' => ['effort' => 'low'],
                        'max_output_tokens' => 4096,
                        'text' => [
                            'format' => [
                                'type' => 'json_schema',
                                'name' => 'uigenesis_mockup_page',
                                'strict' => true,
                                'schema' => [
                                    'type' => 'object',
                                    'additionalProperties' => false,
                                    'properties' => [
                                        'pages' => [
                                            'type' => 'array',
                                            'items' => [
                                                'type' => 'object',
                                                'additionalProperties' => false,
                                                'properties' => [
                                                    'name' => ['type' => 'string'],
                                                    'html' => ['type' => 'string'],
                                                    'css' => ['type' => 'string'],
                                                    'image_prompt' => ['type' => 'string'],
                                                ],
                                                'required' => ['name', 'html', 'css', 'image_prompt'],
                                            ],
                                        ],
                                    ],
                                    'required' => ['pages'],
                                ],
                            ],
                        ],
                    ]);
                if (!$response->successful()) {
                    throw $this->openAiRequestException($response);
                }

                $outputText = '';
                foreach ((array) $response->json('output', []) as $item) {
                    if (!is_array($item) || ($item['type'] ?? null) !== 'message') continue;
                    foreach ((array) ($item['content'] ?? []) as $part) {
                        if (!is_array($part)) continue;
                        if (($part['type'] ?? null) === 'refusal') {
                            throw new UnexpectedValueException('OpenAI refused the mockup generation request.');
                        }
                        if (($part['type'] ?? null) === 'output_text') {
                            $outputText .= (string) ($part['text'] ?? '');
                        }
                    }
                }
                if ($outputText === '' && is_string($response->json('output_text'))) {
                    $outputText = $response->json('output_text');
                }
                if (trim($outputText) === '') continue;

                try {
                    $decoded = json_decode($outputText, true, 512, JSON_THROW_ON_ERROR);
                } catch (JsonException) {
                    continue;
                }
            } else {
                $accountId = config('cloudflare.account_id');
                $apiToken = config('cloudflare.api_token');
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
            }

            if (is_array($decoded) && isset($decoded['pages']) && is_array($decoded['pages'])) return $decoded;
        }
        throw new UnexpectedValueException(ucfirst($provider).' did not return a valid pages array.');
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
                    'regenerate_page' => $input['regenerate_page'] ?? null,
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
