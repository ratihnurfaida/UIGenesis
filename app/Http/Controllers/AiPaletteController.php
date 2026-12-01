<?php

namespace App\Http\Controllers;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use JsonException;
use Throwable;

class AiPaletteController
{
    public function __invoke(Request $request)
    {
        $input = $request->validate([
            'style' => ['required', 'string', 'max:40'],
            'category' => ['required', 'string', 'max:40'],
            'app_name' => ['nullable', 'string', 'max:120'],
        ]);

        $accountId = config('cloudflare.account_id');
        $apiToken = config('cloudflare.api_token');
        $model = config('cloudflare.workers_ai_model');

        if (!$accountId || !$apiToken || !$model) {
            return response()->json([
                'message' => 'Konfigurasi Workers AI belum lengkap. Periksa variabel Cloudflare di .env.',
            ], 503);
        }

        $schema = '{"palettes":[{"name":"Nama palet","colors":{"primary":"#112233","secondary":"#223344","accent":"#334455","background":"#F5F5F5","text":"#222222"}}]}';
        $prompt = sprintf(
            'Buat tepat 3 rekomendasi palet warna untuk aplikasi bernama "%s". Kategori aplikasi: "%s". Gaya desain: "%s". Balas hanya JSON valid dengan format persis %s. Warna harus hex 6 digit. Pastikan teks kontras dan palet berbeda satu sama lain.',
            $input['app_name'] ?? 'Aplikasi Baru',
            $input['category'],
            $input['style'],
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
                ]);

            if (!$response->successful()) {
                report(new \RuntimeException('Workers AI returned HTTP '.$response->status()));

                return response()->json([
                    'message' => 'Workers AI belum dapat membuat palet. Coba lagi sebentar.',
                ], 502);
            }

            $content = $response->json('result.response');
            if (is_array($content)) {
                $decoded = $content;
            } elseif (is_string($content)) {
                $decoded = json_decode($content, true, 512, JSON_THROW_ON_ERROR);
            } else {
                return response()->json(['message' => 'Respons Workers AI tidak sesuai format.'], 502);
            }

            $palettes = $decoded['palettes'] ?? null;
            if (!is_array($palettes) || count($palettes) !== 3) {
                return response()->json(['message' => 'AI belum menghasilkan tiga palet yang valid. Coba lagi.'], 502);
            }

            $roles = ['primary', 'secondary', 'accent', 'background', 'text'];
            foreach ($palettes as $palette) {
                if (!is_array($palette) || !is_string($palette['name'] ?? null) || !is_array($palette['colors'] ?? null)) {
                    return response()->json(['message' => 'Respons palet AI tidak valid. Coba lagi.'], 502);
                }

                foreach ($roles as $role) {
                    if (!is_string($palette['colors'][$role] ?? null) || !preg_match('/^#[0-9A-Fa-f]{6}$/', $palette['colors'][$role])) {
                        return response()->json(['message' => 'AI menghasilkan kode warna yang tidak valid. Coba lagi.'], 502);
                    }
                }
            }

            $styleNames = [
                'modern' => 'Modern', 'playful' => 'Ceria & ekspresif', 'elegant' => 'Elegan',
                'natural' => 'Natural', 'minimal' => 'Minimalis',
            ];
            $now = now();
            $styleCode = in_array($input['style'], array_keys($styleNames), true) ? $input['style'] : 'modern';
            DB::table('design_styles')->insertOrIgnore([
                'code' => $styleCode, 'name' => $styleNames[$styleCode],
                'description' => 'Gaya palet yang diminta pengguna.', 'is_active' => true,
                'created_at' => $now, 'updated_at' => $now,
            ]);
            $styleId = DB::table('design_styles')->where('code', $styleCode)->value('id');
            $userId = (int) $request->session()->get('uig_user_id');
            $palettes = DB::transaction(function () use ($palettes, $roles, $styleId, $userId, $now): array {
                foreach ($palettes as &$palette) {
                    $palette['id'] = DB::table('palettes')->insertGetId([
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
                return $palettes;
            });

            DB::table('generation_runs')->insert([
                'user_id' => $userId,
                'project_id' => null,
                'generation_type' => 'palette',
                'provider' => 'cloudflare-workers-ai',
                'model' => $model,
                'status' => 'completed',
                'consumes_quota' => false,
                'request_payload' => json_encode(['app_name' => $input['app_name'] ?? 'Aplikasi Baru', 'category' => $input['category'], 'style' => $input['style']], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'response_payload' => json_encode($palettes, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'started_at' => $startedAt,
                'finished_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json(['palettes' => $palettes]);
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
}
