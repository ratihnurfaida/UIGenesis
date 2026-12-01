<?php

namespace App\Http\Controllers;

use Illuminate\Http\Client\ConnectionException;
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

        $userId = (int) $request->session()->get('uig_user_id');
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
            $mockup = $this->generate($input);
            $this->recordGenerationRun($userId, $input, $mockup, 'completed', true, null, $generationStartedAt);

            return response()->json([
                'mockup' => $mockup,
                'used' => $usage['used'],
                'limit' => $usage['limit'],
            ]);
        } catch (ConnectionException $exception) {
            $this->refundUsage($userId);
            $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
            report($exception);

            return response()->json(['message' => 'Tidak dapat menghubungi Workers AI saat ini. Coba lagi.'], 502);
        } catch (JsonException|UnexpectedValueException $exception) {
            $this->refundUsage($userId);
            $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
            report($exception);

            return response()->json(['message' => 'Workers AI mengirim struktur mockup yang tidak valid. Coba lagi.'], 502);
        } catch (Throwable $exception) {
            $this->refundUsage($userId);
            $this->recordGenerationRun($userId, $input, null, 'failed', false, $exception->getMessage(), $generationStartedAt);
            report($exception);

            return response()->json(['message' => 'Mockup AI belum dapat dibuat. Coba lagi sebentar.'], 502);
        }
    }

    private function generate(array $input): array
    {
        $accountId = config('cloudflare.account_id');
        $apiToken = config('cloudflare.api_token');
        $model = config('cloudflare.workers_ai_model');

        if (!$accountId || !$apiToken || !$model) {
            throw new RuntimeException('Cloudflare Workers AI is not configured.');
        }

        $prompt = [
            'Buat konten mockup aplikasi dalam bahasa Indonesia, spesifik sesuai kategori dan fitur.',
            'Untuk setiap halaman yang diminta, buat satu objek dengan name (sama persis), title, description, section_title, dan cards.',
            'cards harus berupa array berisi tepat 2 judul kartu yang singkat. Maksimal 80 karakter per nilai.',
            'Balas hanya dengan JSON valid, tanpa Markdown atau teks lain. Contoh: {"pages":[{"name":"Home","title":"Temukan produk pilihan","description":"Belanja kebutuhan harian dengan mudah.","section_title":"Pilihan untuk Anda","cards":["Produk unggulan","Promo hari ini"]}]}',
            'Jangan gunakan placeholder/lorem ipsum, HTML, CSS, JavaScript, atau data statistik yang dibuat-buat.',
            'Konteks aplikasi: '.json_encode([
                'name' => $input['app_name'],
                'category' => $input['category'],
                'style' => $input['style'],
                'pages' => array_values($input['pages']),
                'features' => array_slice(array_values($input['features'] ?? []), 0, 6),
            ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ];

        $response = Http::withToken($apiToken)
            ->acceptJson()
            ->timeout(60)
            ->post("https://api.cloudflare.com/client/v4/accounts/{$accountId}/ai/run/{$model}", [
                'messages' => [
                    ['role' => 'system', 'content' => 'Kamu adalah UX writer. Hasilkan hanya JSON ringkas sesuai format yang diminta.'],
                    ['role' => 'user', 'content' => implode("\n", $prompt)],
                ],
                'response_format' => ['type' => 'json_object'],
                'max_tokens' => 2048,
            ]);

        if (!$response->successful()) {
            throw new RuntimeException('Workers AI returned HTTP '.$response->status());
        }

        $content = $response->json('result.response');
        if (is_string($content)) {
            $content = trim($content);
            $content = preg_replace('/^```(?:json)?\s*|\s*```$/i', '', $content) ?? $content;
            $firstBrace = strpos($content, '{');
            $lastBrace = strrpos($content, '}');
            if ($firstBrace !== false && $lastBrace !== false && $lastBrace >= $firstBrace) {
                $content = substr($content, $firstBrace, $lastBrace - $firstBrace + 1);
            }
            $content = json_decode($content, true, 512, JSON_THROW_ON_ERROR);
        }

        if (!is_array($content) || !is_array($content['pages'] ?? null)) {
            throw new UnexpectedValueException('Workers AI response did not contain a pages array.');
        }

        $byName = [];
        foreach ($content['pages'] as $page) {
            if (!is_array($page) || !is_string($page['name'] ?? null)) {
                throw new UnexpectedValueException('Workers AI returned an invalid page.');
            }
            $byName[$page['name']] = $page;
        }

        $pages = [];
        foreach ($input['pages'] as $pageName) {
            $page = $byName[$pageName] ?? null;
            if (!$page || !is_string($page['title'] ?? null) || !is_string($page['description'] ?? null)
                || !is_string($page['section_title'] ?? null) || !is_array($page['cards'] ?? null)
                || count($page['cards']) !== 2) {
                throw new UnexpectedValueException('Workers AI omitted a requested page or returned an invalid compact structure.');
            }

            foreach (['title', 'description', 'section_title'] as $field) {
                if (trim($page[$field]) === '') {
                    throw new UnexpectedValueException('Workers AI returned incomplete page text.');
                }
            }

            $normalized = [
                'name' => $pageName,
                'eyebrow' => mb_substr(trim(strip_tags($pageName)), 0, 80),
                'title' => mb_substr(trim(strip_tags($page['title'])), 0, 160),
                'description' => mb_substr(trim(strip_tags($page['description'])), 0, 220),
                'cta_label' => 'Jelajahi sekarang',
                'sections' => [[
                    'title' => mb_substr(trim(strip_tags($page['section_title'])), 0, 100),
                    'description' => '',
                    'items' => [],
                ]],
            ];

            foreach ($page['cards'] as $card) {
                if (!is_string($card) || trim($card) === '') {
                    throw new UnexpectedValueException('Workers AI returned an invalid card title.');
                }
                $normalized['sections'][0]['items'][] = [
                    'title' => mb_substr(trim(strip_tags($card)), 0, 100),
                    'description' => '',
                ];
            }

            $pages[] = $normalized;
        }

        return ['pages' => $pages];
    }

    private function refundUsage(int $userId): void
    {
        DB::table('users')->where('id', $userId)->where('mockups_used', '>', 0)->decrement('mockups_used');
    }

    private function recordGenerationRun(int $userId, array $input, ?array $response, string $status, bool $consumesQuota, ?string $error = null, $startedAt = null): void
    {
        try {
            DB::table('generation_runs')->insert([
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
