<?php

namespace App\Http\Controllers;

use App\Support\ReadableCode;
use App\Support\DraftProjectManager;
use App\Support\WorkersAiResponse;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use JsonException;
use Throwable;

class AiPaletteController
{
    private const FREE_MOCKUP_LIMIT = 5;

    public function __invoke(Request $request)
    {
        $input = $request->validate([
            'style' => ['required', 'string', 'max:40'],
            'category' => ['required', 'string', 'max:40'],
            'app_name' => ['nullable', 'string', 'max:120'],
            'template_name' => ['nullable', 'string', 'max:80'],
            'project_id' => ['nullable', 'string', 'regex:/^PRJ-[0-9]{6,}$/'],
        ]);

        $userId = (string) $request->session()->get('uig_user_id', '');
        $user = DB::table('users')->where('id', $userId)->first();
        if (!$user || !$user->email_verified_at) {
            return response()->json(['message' => 'Sesi login tidak valid. Silakan masuk kembali.'], 401);
        }
        if ($user->plan === 'free' && (int) $user->mockups_used >= self::FREE_MOCKUP_LIMIT) {
            return response()->json([
                'limit_reached' => true,
                'used' => (int) $user->mockups_used,
                'limit' => self::FREE_MOCKUP_LIMIT,
                'message' => 'Kuota gratis 5 mockup sudah habis. Upgrade akun untuk melanjutkan.',
            ], 429);
        }

        $accountId = config('cloudflare.account_id');
        $apiToken = config('cloudflare.api_token');
        $model = config('cloudflare.workers_ai_model');

        if (!$accountId || !$apiToken || !$model) {
            return response()->json([
                'message' => 'Konfigurasi Workers AI belum lengkap. Periksa variabel Cloudflare di .env.',
            ], 503);
        }

        $schema = '{"palettes":[{"name":"Nama palet","colors":{"primary":"#112233","secondary":"#223344","accent":"#334455","background":"#F5F5F5","text":"#222222"}}]}';
        $templateContext = !empty($input['template_name'])
            ? ' Template acuan: "'.$input['template_name'].'". Buat warna yang sesuai dengan karakter template ini.'
            : '';
        $prompt = sprintf(
            'Buat tepat 3 rekomendasi palet warna untuk aplikasi bernama "%s". Kategori aplikasi: "%s". Gaya desain: "%s".%s Balas hanya JSON valid dengan format persis %s. Gunakan kode HEX enam digit untuk peran primary, secondary, accent, background, text. Beri nama singkat yang informatif. Pilih keluarga warna dan latar yang berbeda secara visual sesuai kategori dan gaya. Jaga harmoni tiap palet dan keterbacaan teks pada latar dengan rasio minimal 4.5:1. Hindari palet identik atau hampir identik.',
            $input['app_name'] ?? 'Aplikasi Baru',
            $input['category'],
            $input['style'],
            $templateContext,
            $schema,
        );
        $startedAt = now();

        try {
            $response = Http::withToken($apiToken)
                ->acceptJson()
                ->timeout(45)
                ->post("https://api.cloudflare.com/client/v4/accounts/{$accountId}/ai/run/{$model}", [
                    'messages' => [
                        ['role' => 'system', 'content' => 'Kamu adalah desainer UI/UX. Ikuti instruksi dan keluarkan JSON saja.'],
                        ['role' => 'user', 'content' => $prompt],
                    ],
                    'response_format' => ['type' => 'json_object'],
                    'chat_template_kwargs' => ['enable_thinking' => false],
                ]);

            if (!$response->successful()) {
                report(new \RuntimeException('Workers AI returned HTTP '.$response->status()));

                return response()->json([
                    'message' => 'Workers AI belum dapat membuat palet. Coba lagi sebentar.',
                ], 502);
            }

            $decoded = WorkersAiResponse::decodeObject($response->json() ?? [], 'palettes');
            if (!is_array($decoded)) {
                return response()->json(['message' => 'Respons Workers AI tidak sesuai format.'], 502);
            }

            $palettes = $decoded['palettes'] ?? null;
            if (!is_array($palettes) || count($palettes) !== 3) {
                return response()->json(['message' => 'AI belum menghasilkan tiga palet yang valid. Coba lagi.'], 502);
            }

            $roles = ['primary', 'secondary', 'accent', 'background', 'text'];
            $acceptedColors = [];
            foreach ($palettes as $palette) {
                if (!is_array($palette) || !is_string($palette['name'] ?? null) || trim($palette['name']) === '' || !is_array($palette['colors'] ?? null)) {
                    return response()->json(['message' => 'Respons palet AI tidak valid. Coba lagi.'], 502);
                }

                foreach ($roles as $role) {
                    if (!is_string($palette['colors'][$role] ?? null) || !preg_match('/^#[0-9A-Fa-f]{6}$/', $palette['colors'][$role])) {
                        return response()->json(['message' => 'AI menghasilkan kode warna yang tidak valid. Coba lagi.'], 502);
                    }
                }
                foreach ($acceptedColors as $previous) {
                    if ($this->paletteDistance($previous, $palette['colors'], $roles) < 12) {
                        return response()->json(['message' => 'AI menghasilkan palet yang terlalu mirip. Coba lagi.'], 502);
                    }
                }
                $acceptedColors[] = $palette['colors'];
            }

            $result = DB::transaction(function () use ($input, $palettes, $roles, $userId, $model, $startedAt): array {
                $projectId = DraftProjectManager::ensure(
                    $userId,
                    $input['app_name'] ?? 'Aplikasi Baru',
                    $input['category'],
                    $input['style'],
                    $input['project_id'] ?? null,
                );
                $styleNames = [
                    'modern' => 'Modern', 'playful' => 'Ceria & ekspresif', 'elegant' => 'Elegan',
                    'natural' => 'Natural', 'minimal' => 'Minimalis',
                ];
                $styleCode = $input['style'];
                $styleId = DB::table('design_styles')->where('code', $styleCode)->value('id');
                if (!$styleId) {
                    $styleId = ReadableCode::nextId('design_styles');
                    DB::table('design_styles')->insert([
                        'id' => $styleId, 'code' => $styleCode, 'name' => $styleNames[$styleCode],
                        'description' => 'Gaya palet yang diminta pengguna.', 'is_active' => true,
                        'created_at' => now(), 'updated_at' => now(),
                    ]);
                }
                $now = now();
                foreach ($palettes as &$palette) {
                    $palette['id'] = ReadableCode::nextId('palettes');
                    DB::table('palettes')->insert([
                        'id' => $palette['id'],
                        'user_id' => $userId, 'design_style_id' => $styleId,
                        'name' => mb_substr(trim($palette['name']), 0, 80), 'source' => 'ai',
                        'created_at' => $now, 'updated_at' => $now,
                    ]);
                    $rows = [];
                    foreach ($roles as $role) $rows[] = [
                        'palette_id' => $palette['id'], 'role' => $role,
                        'hex_value' => strtoupper($palette['colors'][$role]), 'created_at' => $now, 'updated_at' => $now,
                    ];
                    DB::table('palette_colors')->insert($rows);
                }
                unset($palette);
                $generationId = ReadableCode::nextId('generation_runs');
                DB::table('generation_runs')->insert([
                    'id' => $generationId,
                    'user_id' => $userId,
                    'project_id' => $projectId,
                    'generation_type' => 'palette',
                    'provider' => 'cloudflare-workers-ai',
                    'model' => $model,
                    'status' => 'completed',
                    'consumes_quota' => false,
                    'request_payload' => json_encode(['app_name' => $input['app_name'] ?? 'Aplikasi Baru', 'category' => $input['category'], 'style' => $input['style'], 'template_name' => $input['template_name'] ?? null], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    'response_payload' => json_encode($palettes, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    'started_at' => $startedAt,
                    'finished_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                return ['palettes' => $palettes, 'project_id' => $projectId];
            });

            return response()->json($result);
        } catch (ConnectionException $exception) {
            report($exception);

            return response()->json(['message' => 'Tidak dapat menghubungi Workers AI saat ini. Coba lagi.'], 502);
        } catch (JsonException $exception) {
            report($exception);

            return response()->json(['message' => 'Workers AI mengirim respons yang bukan JSON valid. Coba generate lagi.'], 502);
        } catch (Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'Terjadi kesalahan saat membuat palet AI.'], 500);
        }
    }

    private function paletteDistance(array $a, array $b, array $roles): float
    {
        $sum = 0.0;
        foreach ($roles as $role) {
            $x = sscanf(substr($a[$role], 1), '%2x%2x%2x');
            $y = sscanf(substr($b[$role], 1), '%2x%2x%2x');
            $sum += sqrt((($x[0] - $y[0]) ** 2 + ($x[1] - $y[1]) ** 2 + ($x[2] - $y[2]) ** 2) / 3);
        }

        return $sum / count($roles);
    }
}
