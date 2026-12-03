<?php

namespace App\Http\Controllers;

use App\Support\ReadableCode;
use App\Support\WorkersAiResponse;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Pool;
use Illuminate\Support\Facades\File;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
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
            'category' => ['required', 'in:commerce,productivity,education,food,portfolio,content'],
            'style' => ['required', 'in:modern,playful,elegant,natural,minimal'],
            'pages' => ['required', 'array', 'min:1', 'max:12'],
            'pages.*' => ['required', 'string', 'max:80'],
            'features' => ['nullable', 'array', 'max:16'],
            'features.*' => ['string', 'max:80'],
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

        $generationStartedAt = now();
        try {
            $mockup = $this->generate($input, $userId);
            $this->recordGenerationRun($userId, $input, $mockup, 'completed', true, null, $generationStartedAt);

            return response()->json([
                'mockup' => $mockup,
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
        $designPages = [];
        // Meminta satu halaman per panggilan mengurangi risiko model memotong
        // JSON atau menghilangkan CSS/image_prompt pada respons yang panjang.
        foreach (array_chunk(array_values($input['pages']), 1) as $pageBatch) {
            $prompt = [
                'Rancang satu halaman website yang terlihat seperti desain produk siap dipresentasikan. Tulis HTML dan CSS orisinal khusus untuk nama aplikasi, kategori, halaman, fitur, dan gaya ini; jangan gunakan template siap pakai atau konten placeholder.',
                'Keluarkan JSON {"pages":[{"name":"nama persis","html":"fragmen HTML halaman dari header sampai footer","css":"CSS lengkap halaman ini","image_prompt":"prompt bahasa Inggris untuk gambar hero unik"}]}. HTML harus berupa fragmen, jangan bungkus dengan doctype/html/head/body.',
                'Setiap HTML wajib memuat <img class="ai-generated-visual" src="{{AI_IMAGE}}" alt="..."> tepat satu kali. Navigasi antarhalaman gunakan <a href="#" data-prototype-page="NAMA HALAMAN"> dengan nama persis dari all_pages. Jangan gunakan JavaScript, event handler, iframe, script, form action, font eksternal, gambar lain, URL eksternal, lorem ipsum, atau data klaim yang tidak diberikan.',
                'Tampilkan satu header navigasi ringkas, satu judul utama, deskripsi singkat, satu tombol aksi yang relevan, konten utama yang spesifik untuk fungsi halaman, dan footer sederhana. Gunakan semantic header, nav, main, section, article, dan footer; bungkus konten dengan .page-shell. Jangan menumpuk seluruh teks di atas gambar atau menaruh teks tanpa container.',
                'Gambar AI adalah satu visual pendukung, bukan latar layar penuh: tempatkan di hero atau kartu dengan container yang jelas, rasio landscape, dan ukuran tidak lebih dari sekitar 45 persen area konten desktop. Atur tata letak desktop dua kolom jika sesuai, lalu ubah menjadi satu kolom di layar sempit.',
                'Buat layout dan komponen berbeda sesuai fungsi halaman, kategori, fitur, gaya dan seed. Variasikan grid, hierarki, komposisi, navigasi, dan jenis konten; hindari susunan hero + kartu yang sama di setiap halaman.',
                'Gunakan CSS mandiri, responsif, tanpa @import dan tanpa url(). Definisikan warna menggunakan --primary, --secondary, --accent, --background, --text. Atur lebar konten, jarak, ukuran heading, warna teks, kontras, tombol, card, dan gambar secara eksplisit; jangan mengandalkan style browser default. Tulis HTML ringkas, maksimal 2200 karakter dan CSS maksimal 3000 karakter per halaman.',
                'Konten utama berbahasa Indonesia, visual prompt bahasa Inggris, jangan minta teks/logo terbaca di dalam gambar. Jangan mengulang layout dari aplikasi lain.',
                'Konteks: '.json_encode([
                    'app_name' => $input['app_name'], 'category' => $input['category'], 'style' => $input['style'],
                    'features' => array_values($input['features'] ?? []), 'palette' => $input['palette'],
                    'all_pages' => array_values($input['pages']), 'generate_pages' => $pageBatch, 'variation_seed' => $variationSeed,
                ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            ];
            $content = $this->requestJson($accountId, $model, $prompt);
            if (!is_array($content['pages'] ?? null)) {
                throw new UnexpectedValueException('Workers AI did not return generated HTML pages.');
            }
            $byName = [];
            foreach ($content['pages'] as $generatedPage) {
                if (!is_array($generatedPage)) continue;
                $name = $this->text($generatedPage['name'] ?? '');
                if ($name !== '') $byName[$this->pageKey($name)] = $generatedPage;
            }
            foreach ($pageBatch as $index => $pageName) {
                $page = $byName[$this->pageKey($pageName)] ?? $content['pages'][$index] ?? null;
                if (!is_array($page)) throw new UnexpectedValueException('Workers AI omitted generated code for '.$pageName.'.');
                $html = $this->text($page['html'] ?? '');
                $css = $this->text($page['css'] ?? '');
                $imagePrompt = $this->text($page['image_prompt'] ?? '');
                if (mb_strlen($html) < 80 || $css === '' || $imagePrompt === '') {
                    $repairPrompt = $prompt;
                    $repairPrompt[] = 'Respons sebelumnya kehilangan bagian wajib. Buat ulang satu halaman ini saja. Keluarkan tepat satu objek pada pages dan isi name, html minimal 500 karakter, css minimal 500 karakter, serta image_prompt yang spesifik. Jangan menghilangkan field mana pun.';
                    $repaired = $this->requestJson($accountId, $model, $repairPrompt);
                    $repairedPages = $repaired['pages'] ?? [];
                    $repairedByName = [];
                    foreach ($repairedPages as $repairedPage) {
                        if (is_array($repairedPage) && $this->text($repairedPage['name'] ?? '') !== '') {
                            $repairedByName[$this->pageKey($this->text($repairedPage['name']))] = $repairedPage;
                        }
                    }
                    $page = $repairedByName[$this->pageKey($pageName)] ?? $repairedPages[0] ?? null;
                    if (!is_array($page)) throw new UnexpectedValueException('Workers AI omitted generated code for '.$pageName.'.');
                    $html = $this->text($page['html'] ?? '');
                    $css = $this->text($page['css'] ?? '');
                    $imagePrompt = $this->text($page['image_prompt'] ?? '');
                }
                if (mb_strlen($html) < 80 || $css === '' || $imagePrompt === '') {
                    $missing = [];
                    if (mb_strlen($html) < 80) $missing[] = 'HTML';
                    if ($css === '') $missing[] = 'CSS';
                    if ($imagePrompt === '') $missing[] = 'image_prompt';
                    throw new UnexpectedValueException('Workers AI still returned incomplete '.implode(', ', $missing).' for '.$pageName.' after a repair attempt.');
                }
                $designPages[] = [
                    'name' => $pageName,
                    'html' => $this->sanitizeHtml($html),
                    'css' => $this->sanitizeCss($css),
                    'image_prompt' => mb_substr($imagePrompt, 0, 1800),
                ];
            }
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
            if (str_contains($page['html'], '{{AI_IMAGE}}')) {
                $page['html'] = str_replace('{{AI_IMAGE}}', $safeAssetUrl, $page['html']);
            } else {
                $page['html'] = preg_replace('/<img\b[^>]*>/i', $imageMarkup, $page['html'], 1) ?? $page['html'];
                if (!str_contains($page['html'], $safeAssetUrl)) $page['html'] = $imageMarkup.$page['html'];
            }
            unset($page['image_prompt']);
            $page['image_url'] = $assetUrl;
            $pages[] = $page;
        }

        $this->generatedAssetFiles = [];
        return ['pages' => $pages];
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
                        ['role' => 'system', 'content' => 'Kamu adalah desainer produk dan frontend developer. Tulis kode HTML/CSS orisinal, aman, responsif, dan keluarkan JSON saja.'],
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
        $html = preg_replace('/\s+(href|src|action|formaction)\s*=\s*(["\'])\s*(?:javascript:|data:text\/html|https?:\/\/|\/\/)[^"\']*\2/i', ' $1="#"', $html) ?? $html;
        return trim($html);
    }

    private function sanitizeCss(string $css): string
    {
        $css = mb_substr($css, 0, 40000);
        $css = preg_replace('/@import\b[^;]*;?/i', '', $css) ?? $css;
        $css = preg_replace('/url\s*\([^)]*\)/i', 'none', $css) ?? $css;
        $css = preg_replace('/expression\s*\([^)]*\)/i', 'none', $css) ?? $css;
        $css = preg_replace('/(?:-moz-binding|behavior)\s*:[^;}]+;?/i', '', $css) ?? $css;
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
                'project_id' => null,
                'generation_type' => 'mockup',
                'provider' => 'cloudflare-workers-ai',
                'model' => config('cloudflare.workers_ai_model'),
                'status' => $status,
                'consumes_quota' => $consumesQuota,
                'request_payload' => json_encode([
                    'app_name' => $input['app_name'], 'category' => $input['category'], 'style' => $input['style'],
                    'pages' => $input['pages'], 'features' => $input['features'] ?? [], 'palette' => $input['palette'],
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
