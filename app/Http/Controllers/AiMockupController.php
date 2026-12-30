<?php
// Menangani pembuatan dan regenerasi halaman mockup dengan AI.

namespace App\Http\Controllers;

use App\Services\OpenverseImages;
use App\Support\PageLayoutBlueprint;
use App\Support\DraftProjectManager;
use App\Support\ReadableCode;
use App\Support\WorkersAiResponse;
use App\Support\MockupPaletteUsage;
use App\Support\AiUsage;
use App\Support\MockupQuota;
use App\Support\PlanPolicy;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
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

    // Menangani permintaan utama.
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
            'pages.*' => ['required', 'string', 'max:80', 'distinct'],
            'regenerate_page' => ['nullable', 'string', 'max:80'],
            'existing_image_url' => ['nullable', 'string', 'max:2048'],
            'refresh_image' => ['sometimes', 'boolean'],
            'use_legacy_image' => ['sometimes', 'boolean'],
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
        $plan = PlanPolicy::current($userId);
        if (empty($input['regenerate_page']) && count($input['pages']) > PlanPolicy::get($plan, 'max_pages')) {
            return response()->json(['message' => 'Paket aktif mengizinkan maksimal '.PlanPolicy::get($plan, 'max_pages').' halaman per generate.'], 422);
        }
        if (!empty($input['regenerate_page']) && (empty($input['project_id']) || !DB::table('projects')
            ->where('id', $input['project_id'])->where('user_id', $userId)->exists())) {
            return response()->json(['message' => 'Proyek untuk regenerasi tidak ditemukan.'], 404);
        }
        $requestId = (string) $request->attributes->get('ai_request_id');
        if ($requestId === '') return response()->json(['message' => 'Identitas permintaan tidak tersedia.'], 400);
        $quota = app(MockupQuota::class);
        $usage = $quota->reserve($userId, $requestId);

        if (!$usage['authorized']) {
            return response()->json(['message' => 'Sesi login tidak valid. Silakan masuk kembali.'], 401);
        }

        if (!$usage['allowed']) {
            return response()->json([
                'limit_reached' => true,
                'used' => $usage['used'],
                'limit' => $usage['limit'],
                'plan' => $usage['plan'],
                'message' => 'Kuota mockup sudah habis untuk paket aktif Anda.',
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
            $quota->finish($userId, $requestId, false);
            throw $exception;
        }

        $generationStartedAt = now();
        return response()->stream(function () use ($input, $userId, $usage, $generationStartedAt, $request, $quota, $requestId): void {
            $settled = false;
            register_shutdown_function(static function () use (&$settled, $quota, $userId, $requestId): void {
                if (!$settled) {
                    try { $quota->finish($userId, $requestId, false); }
                    catch (Throwable $e) { report($e); }
                }
            });
            @ini_set('output_buffering', 'off');
            @ini_set('zlib.output_compression', '0');
            while (ob_get_level() > 0) @ob_end_flush();
            $generatedPages = 0;
            $send = static function (array $event): void {
                echo json_encode($event, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE)."\n";
                if (ob_get_level() > 0) @ob_flush();
                flush();
            };
            $send(['type' => 'start',
                'project_id' => $input['project_id'],
                'used' => $usage['used'],
                'limit' => $usage['limit'],
                'plan' => $usage['plan'],
                'total' => !empty($input['regenerate_page']) ? 1 : count($input['pages'])]);

            try {
                $mockup = $this->generate($input, $userId, function (string $type, array $payload) use ($send, &$generatedPages): void {
                    if ($type === 'page') $generatedPages++;
                    $send(['type' => $type, ...$payload]);
                });
                $this->recordGenerationRun($userId, $input, $mockup, 'completed', true, null, $generationStartedAt);
                $finalQuota = $quota->finish($userId, $requestId, true);
                $settled = true;
                $send(['type' => 'complete',
                    'project_id' => $input['project_id'], ...$finalQuota,
                    'total' => count($mockup['pages'])]);
            } catch (ConnectionException $exception) {
                $request->attributes->set('ai_failed', true);
                $finalQuota = $quota->finish($userId, $requestId, false);
                $settled = true;
                $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
                report($exception);
                $send(['type' => 'error',
                    'message' => 'Tidak dapat menghubungi penyedia AI saat ini. Coba lagi.', ...$finalQuota]);
            } catch (JsonException|UnexpectedValueException $exception) {
                $request->attributes->set('ai_failed', true);
                $finalQuota = $quota->finish($userId, $requestId, false);
                $settled = true;
                $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
                report($exception);
                $send(['type' => 'error',
                    'message' => 'AI mengirim struktur mockup yang tidak valid. Coba lagi.', ...$finalQuota]);
            } catch (Throwable $exception) {
                $request->attributes->set('ai_failed', true);
                $finalQuota = $quota->finish($userId, $requestId, false);
                $settled = true;
                $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
                report($exception);
                $error = $exception->getMessage();
                $message = match (true) {
                    $exception instanceof \App\Support\AiBudgetException => $error,
                    str_contains($error, 'OPENAI_API_KEY is not configured') => 'Tambahkan OPENAI_API_KEY ke file .env, lalu bersihkan konfigurasi Laravel.',
                    str_contains($error, 'OpenAI returned HTTP 401') => 'Kunci API OpenAI tidak valid. Periksa OPENAI_API_KEY di file .env.',
                    str_contains($error, 'OpenAI returned HTTP 403') => 'Akses model gambar OpenAI ditolak. Periksa verifikasi organisasi dan izin model di API Platform.',
                    str_contains($error, 'OpenAI rate limit returned') => 'OpenAI sedang membatasi laju permintaan. Tunggu sebentar sebelum mencoba lagi.',
                    str_contains($error, 'OpenAI quota/billing limit returned') => 'Kuota atau batas penggunaan API OpenAI tercapai. Periksa Billing dan Limits.',
                    str_contains($error, 'OpenAI returned HTTP 429') => 'OpenAI menolak permintaan (429). Periksa API Logs dan Limits untuk mengetahui penyebabnya.',
                    str_contains($error, 'Workers AI returned HTTP 503') => 'Layanan Workers AI sedang tidak tersedia (503). Tunggu sebentar lalu coba lagi.',
                    default => 'Mockup AI belum dapat dibuat. Coba lagi sebentar.',
                };
                $send(['type' => 'error', 'message' => $message, ...$finalQuota]);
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
        $accountId = config('cloudflare.account_id');
        $apiToken = config('cloudflare.api_token');
        $model = $textProvider === 'openai'
            ? config('openai.mockup_model')
            : config('cloudflare.workers_ai_model');
        if (!in_array($textProvider, ['cloudflare', 'openai'], true) || !$model) {
            throw new RuntimeException('AI mockup text provider is not configured.');
        }
        if ($textProvider === 'openai' && !config('openai.api_key')) {
            throw new RuntimeException('OPENAI_API_KEY is not configured.');
        }
        if ($textProvider === 'cloudflare' && (!$accountId || !$apiToken)) {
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
            if ($onProgress) $onProgress('page-start', ['name' => $pageName,
                'index' => count($designPages) + 1,
                'total' => count($blueprints)]);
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
                    : (!$usesPalette ? 'CSS belum merujuk variabel palet background, text dan warna identitas.' : 'HTML, CSS, atau image_prompt terlalu singkat atau kosong.'),
                        'skeleton' => '']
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
            if (!$this->isDesignFragment($html) || !$this->isDesignFragment($sanitizedHtml)) {
                throw new UnexpectedValueException('AI mengirim halaman kosong atau halaman aplikasi yang tidak valid.');
            }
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
                $onProgress('page', ['page' => $previewPage,
                    'index' => count($designPages),
                    'total' => count($blueprints)]);
            }
        }

        $images = app(OpenverseImages::class);
        $projectImages = $this->projectImages($userId, $input['project_id'] ?? null);
        $pages = [];
        if ($onProgress) $onProgress('images-start', ['total' => count($designPages)]);
        foreach ($designPages as $index => $page) {
            $existing = empty($input['refresh_image'])
                ? (!empty($input['regenerate_page'])
                    ? ($input['existing_image_url'] ?? $projectImages[$page['name']] ?? null)
                    : ($projectImages[$page['name']] ?? null))
                : null;
            $context = [
                'category' => $input['category'], 'page' => $page['name'],
                'prompt' => $page['image_prompt'], 'app_name' => $input['app_name'],
                'image_shape' => OpenverseImages::shapeForPage($page),
            ];
            $asset = $images->resolve($context, $userId, $existing);
            $pages[] = $this->attachImage($page, $asset, OpenverseImages::wantsImage($context));
            if ($onProgress) $onProgress('image', ['page' => end($pages),
                'index' => $index + 1,
                'total' => count($designPages)]);
        }
        return ['pages' => $pages];

    }

    private function projectImages(string $user, ?string $project): array
    {
        if (!$project) return [];
        $owned = DB::table('projects')->where('id', $project)->where('user_id', $user)->exists();
        if (!$owned) return [];
        $snapshots = [];
        $version = DB::table('project_versions')->where('project_id', $project)->orderByDesc('version_number')->value('snapshot');
        $draft = DB::table('user_drafts')->where('user_id', $user)->where('project_id', $project)->value('payload');
        foreach ([$version, $draft] as $json) {
            if (!is_string($json)) continue;
            $data = json_decode($json, true);
            if (!is_array($data)) continue;
            $snapshots[] = $data['state'] ?? $data;
        }
        $result = [];
        foreach ($snapshots as $snapshot) {
            foreach (($snapshot['application']['aiMockup']['pages'] ?? []) as $page) {
                if (is_string($page['name'] ?? null) && is_string($page['image_url'] ?? null)) {
                    $result[$page['name']] = $page['image_url'];
                }
            }
            foreach (($snapshot['customPages'] ?? []) as $name => $html) {
                if (is_string($html) && preg_match('~<img\b[^>]*\bsrc=["\']([^"\']+)["\']~i', $html, $match)) {
                    $result[$name] = html_entity_decode($match[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
                }
            }
        }
        return $result;
    }

    private function attachImage(array $page, ?array $asset, bool $visual = true): array
    {
        $needsImage = $visual && OpenverseImages::needsImage($page['name']);
        $escape = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $markup = '';
        if ($asset) {
            $markup = '<img class="ai-generated-visual" src="'.$escape($asset['url']).'" alt="'.$escape($page['name']).'">';
            $meta = $asset['metadata'];
            if (($meta['license'] ?? '') === 'by') {
                $creator = $escape($meta['creator']);
                if (OpenverseImages::httpsUrl($meta['creator_url'] ?? null)) {
                    $creator = '<a href="'.$escape($meta['creator_url']).'">'.$creator.'</a>';
                }
                $markup .= '<small class="ug-image-credit"><a href="'.$escape($meta['foreign_landing_url']).'">'
                    .$escape((string) ($meta['title'] ?? 'Image')).'</a> · '.$creator
                    .' · <a href="'.$escape($meta['license_url']).'">CC BY</a></small>';
            }
        } elseif ($needsImage) {
            $markup = '<div class="ai-generated-visual ug-image-placeholder" role="img" aria-label="Ilustrasi pengganti"><svg viewBox="0 0 160 100" aria-hidden="true" focusable="false"><circle cx="116" cy="25" r="12" fill="currentColor" opacity=".55"/><path d="M12 86 54 40 83 69 103 51 148 86Z" fill="currentColor" opacity=".65"/></svg></div>';
        }
        $count = 0;
        $page['html'] = preg_replace_callback('/<img\b[^>]*>/i', static function () use (&$count, $markup): string {
            return $count++ === 0 ? $markup : '';
        }, $page['html']) ?? $page['html'];
        if ($count === 0 && $markup !== '') $page['html'] .= $markup;
        if (!$asset && $needsImage) {
            $page['css'] .= "\n.ug-image-placeholder{display:grid;place-items:center;min-height:160px;background:linear-gradient(135deg,var(--secondary),var(--background));color:var(--primary);border-radius:12px}.ug-image-placeholder svg{width:38%;max-width:180px;opacity:.7}";
        }
        $page['css'] .= "\n.ug-image-credit{display:block;font-size:11px;line-height:1.4;color:var(--text)}.ug-image-credit a{color:inherit;text-decoration:underline}";
        unset($page['image_prompt']);
        $page['image_url'] = $asset['url'] ?? null;
        $page['image_source'] = $asset ? ['type' => $asset['source'], 'metadata' => $asset['metadata']] : null;
        return $page;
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
            array_slice($previousSummaries, -6),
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
            'Setiap halaman wajib memiliki struktur DOM, grid, dan komponen berbeda sesuai perannya. Hindari pola hero + tiga kartu yang berulang.',
            'Blueprint layout WAJIB untuk halaman ini -> ID: '.$blueprint['id'].' ('.$blueprint['title'].').',
            'Pola navigasi: '.$blueprint['navigation_style'].'.',
            'Struktur grid & komposisi wajib: '.$blueprint['grid_structure'],
            'Komponen HTML wajib ada di halaman ini: '.implode('; ', $blueprint['required_components']).'.',
            'Penempatan visual bila relevan: '.$blueprint['image_placement'],
            $usedLayouts !== []
                ? 'Layout yang SUDAH dipakai halaman sebelumnya (JANGAN diulang struktur & susunan DOM-nya): '.implode(' | ', $usedLayouts).'.'
                : 'Ini halaman pertama; jadikan tampilannya khas sesuai perannya tanpa mendominasi gaya halaman transaksi/dashboard.',
            'Keluarkan JSON {"pages":[{"name":"'.$blueprint['page_name'].'","html":"fragmen HTML halaman","css":"CSS lengkap halaman ini","image_prompt":"prompt bahasa Inggris spesifik sesuai peran halaman: '.$blueprint['image_prompt_style'].'"}]}. HTML harus fragmen, jangan bungkus dengan doctype/html/head/body.',
            'Kelas opsional: ug-shell, ug-nav, ug-hero (2 kolom), ug-toolbar, ug-catalog, ug-sidebar, ug-grid-3/ug-grid-2, ug-detail, ug-cart/ug-cart-list/ug-cart-row/ug-summary, ug-dash/ug-kpi, ug-stepper/ug-form-grid, ug-badge, ug-chip, ug-price, ug-breadcrumb.',
            'Jika halaman membutuhkan foto, sertakan satu <img class="ai-generated-visual" src="{{AI_IMAGE}}" alt="...">. Untuk halaman UI seperti checkout atau dashboard, gambar tidak wajib. Gunakan div.ug-thumb-placeholder untuk gambar lain. Navigasi multi-page memakai <a href="#" data-prototype-page="NAMA HALAMAN"> sesuai all_pages; single-page memakai href ke id section.',
            'Dilarang Bootstrap, FontAwesome, placeholder generik, lorem ipsum, JavaScript, event handler, inline style, iframe, script, form action eksternal, font atau URL eksternal. Gunakan konten nyata berbahasa Indonesia sesuai nama aplikasi.',
            'Hindari position:fixed/absolute, width:100vw, height:100vh, margin negatif. Grid desktop tetap di luar media query max-width:768px.',
            'CSS mandiri tanpa @import atau url(). Gunakan --primary untuk aksi/identitas, --secondary pendukung, --accent penekanan, --background kanvas, --text teks. Pertahankan nilai palet; color-mix boleh untuk hover, border, surface, teks pendukung. Warna foto/logo/status boleh alami. Komposisi 60-30-10 fleksibel. Pastikan kontras teks, tautan, dan tombol. HTML maksimal 3600 karakter, CSS maksimal 3800.',
            'image_prompt berisi subjek visual spesifik dalam bahasa Inggris, singkat tanpa teks atau logo; gunakan "none" jika tidak membutuhkan foto.',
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
        if (strlen(implode("\n", $prompt)) > 32768) throw new UnexpectedValueException('Konteks halaman terlalu besar.');
        for ($attempt = 0; $attempt < 2; $attempt++) {
            $attemptPrompt = $prompt;
            if ($attempt === 1) $attemptPrompt[] = 'Perbaiki dan ringkas keluaran. Pastikan JSON valid dan tiap halaman memiliki name, html, css, image_prompt.';

            if ($provider === 'openai') {
                $payload = [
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
                    ];
                $response = AiUsage::capture('mockup', $provider, $model, $payload, fn () => Http::withToken(config('openai.api_key'))->acceptJson()->timeout(90)
                    ->post('https://api.openai.com/v1/responses', $payload));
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
                $payload = [
                        'messages' => [
                            ['role' => 'system',
                                'content' => 'Kamu adalah desainer produk dan frontend developer senior. Rancang setiap halaman dengan arsitektur layout dan komponen UI yang berbeda sesuai perannya, bukan satu template hero+kartu yang diulang. Keluarkan JSON saja.'],
                            ['role' => 'user', 'content' => implode("\n", $attemptPrompt)],
                        ],
                        'response_format' => ['type' => 'json_object'],
                        'chat_template_kwargs' => ['enable_thinking' => false],
                        'max_tokens' => 4096, 'temperature' => 0.9, 'top_p' => 0.95,
                    ];
                $response = AiUsage::capture('mockup', $provider, $model, $payload, fn () => Http::withToken($apiToken)->acceptJson()->timeout(90)
                    ->post("https://api.cloudflare.com/client/v4/accounts/{$accountId}/ai/run/{$model}", $payload));
                if (!$response->successful()) throw new RuntimeException('Workers AI returned HTTP '.$response->status());
                $decoded = WorkersAiResponse::decodeObject($response->json() ?? [], 'pages');
            }

            if (is_array($decoded) && isset($decoded['pages']) && is_array($decoded['pages'])) return $decoded;
        }
        throw new UnexpectedValueException(ucfirst($provider).' did not return a valid pages array.');
    }

    private function isDesignFragment(string $html): bool
    {
        // Respons login/dashboard aplikasi tidak boleh disimpan sebagai desain.
        $markers = ['generatorFlow', 'view-generator', 'mockupSection', 'UIGENESIS_USER'];
        $found = 0;
        foreach ($markers as $marker) if (str_contains($html, $marker)) $found++;
        if ($found >= 2) return false;
        $withoutScripts = preg_replace('~<(script|style)\b[^>]*>.*?</\1\s*>~is', '', $html) ?? '';
        return trim(html_entity_decode(strip_tags($withoutScripts), ENT_QUOTES | ENT_HTML5, 'UTF-8')) !== '';
    }

    // Membersihkan HTML sebelum digunakan.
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

    // Memeriksa CSS yang boleh digunakan.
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

    private function pageKey(string $value): string
    {
        return mb_strtolower(preg_replace('/[^\pL\pN]+/u', '', trim($value)) ?? trim($value));
    }

    private function text($value): string
    {
        if (is_string($value) || is_numeric($value)) return trim((string) $value);
        return '';
    }

    // Mencatat hasil proses generasi.
    private function recordGenerationRun(string $userId, array $input, ?array $response, string $status, bool $consumesQuota, ?string $error = null, $startedAt = null): void
    {
        try {
            $generationId = ReadableCode::nextId('generation_runs');
            DB::table('generation_runs')->insert([
                'id' => $generationId,
                'user_id' => $userId,
                'project_id' => $input['project_id'],
                'generation_type' => 'mockup',
                'provider' => config('ai.mockup_text_provider', 'cloudflare') === 'openai' ? 'openai' : 'cloudflare-workers-ai',
                'model' => config('ai.mockup_text_provider', 'cloudflare') === 'openai'
                    ? config('openai.mockup_model') : config('cloudflare.workers_ai_model'),
                'status' => $status,
                'consumes_quota' => $consumesQuota,
                'request_payload' => json_encode([
                    'app_name' => $input['app_name'], 'category' => $input['category'], 'style' => $input['style'],
                    'pages' => $input['pages'],
                    'features' => $input['features'] ?? [],
                    'palette' => $input['palette'],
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
