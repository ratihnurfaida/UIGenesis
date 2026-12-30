<?php
// Mengendalikan reservasi dan pencatatan biaya AI.

namespace App\Support;

use Illuminate\Support\Facades\DB;
use RuntimeException;

final class AiCostGuard
{
    public const MAX_PAYLOAD_BYTES = 49152;
    public const INPUT_OVERHEAD = 2048;

    // Mengambil batas biaya untuk satu operasi AI.
    public static function cap(string $operation): ?float
    {
        $value = config('ai_quota.request_cost_usd.'.$operation);
        return is_numeric($value) && is_finite((float) $value) && (float) $value > 0 ? (float) $value : null;
    }

    // Membaca batas anggaran kumulatif aplikasi.
    public static function budgetLimit(): ?int
    {
        $value = config('ai_quota.application_budget_usd');
        $scope = config('ai_quota.budget_scope');
        if (!is_numeric($value) || !is_finite((float) $value) || (float) $value <= 0 || (float) $value > 1000000
            || !is_string($scope) || !preg_match('/^[a-zA-Z0-9_-]{1,64}$/D', $scope)) return null;
        $micro = (int) floor((float) $value * 1000000 + 0.000001);
        return $micro > 0 ? $micro : null;
    }

    // Micro-USD = tokens * USD per million tokens. Round up per provider call.
    public static function estimate(array $payload, string $operation, array $rate): array
    {
        $bytes = strlen(json_encode($payload, JSON_THROW_ON_ERROR));
        $output = $payload['max_output_tokens'] ?? $payload['max_tokens'] ?? null;
        $maxOutput = match ($operation) {
            'element_edit', 'palette' => 1024,
            'section_edit' => 2048,
            'mockup', 'page_regenerate' => 4096,
            default => 0,
        };
        if ($bytes > self::MAX_PAYLOAD_BYTES || !is_int($output) || $output < 1 || $output > $maxOutput) {
            throw new AiBudgetException('Batas konteks atau keluaran AI terlampaui.');
        }
        $inputRate = (float) ($rate['guard_input'] ?? $rate['input']);
        $outputRate = (float) $rate['output'];
        $input = $bytes + self::INPUT_OVERHEAD;
        $micro = (int) ceil($input * $inputRate + $output * $outputRate - 0.00000001);
        if ($inputRate <= 0 || $outputRate <= 0 || $micro <= 0) throw new AiBudgetException('Tarif AI tidak valid.');
        return ['micro' => $micro, 'input_bound' => $input, 'output_bound' => $output,
            'input_rate' => $inputRate, 'output_rate' => $outputRate];
    }

    // Called inside the same transaction that inserts the usage event.
    public static function reserve(string $requestId, string $provider, string $model, bool $image, array $payload): array
    {
        if ($image) throw new AiBudgetException('Generasi gambar AI berbayar dinonaktifkan.');
        $request = DB::table('ai_requests')->where('id', $requestId)->lockForUpdate()->first();
        if (!$request || $request->status !== 'running' || !($cap = self::cap($request->operation))
            || !($limit = self::budgetLimit())) throw new AiBudgetException('Batas biaya AI belum disetujui.');
        $rate = match ($provider) {
            'openai' => config('ai_benchmark.openai_text'),
            'cloudflare' => config('ai_benchmark.cloudflare_text'),
            default => null,
        };
        if (!$rate || $model !== $rate['model']) throw new AiBudgetException('Tarif model AI belum tersedia.');
        $estimate = self::estimate($payload, $request->operation, $rate);
        if (DB::table('ai_usage_events')->where('ai_request_id', $requestId)->count() >= (int) $request->max_provider_calls) {
            throw new AiBudgetException('Batas percobaan AI tercapai.');
        }
        $prior = (int) DB::table('ai_usage_events')->where('ai_request_id', $requestId)
            ->selectRaw('COALESCE(SUM(COALESCE(budget_charged_microusd, budget_reserved_microusd, 0)), 0) AS total')
            ->value('total');
        if ($prior + $estimate['micro'] > (int) floor($cap * 1000000 + 0.000001)) {
            throw new AiBudgetException('Batas biaya proses AI tercapai.');
        }
        $scope = config('ai_quota.budget_scope');
        DB::table('ai_budget_accounts')->insertOrIgnore([
            'scope' => $scope,
            'committed_microusd' => 0,
            'breached' => false,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        // Kunci anggaran agar permintaan bersamaan tidak melampaui batas.
        $account = DB::table('ai_budget_accounts')->where('scope', $scope)->lockForUpdate()->first();
        if (!$account || $account->breached || (int) $account->committed_microusd + $estimate['micro'] > $limit) {
            throw new AiBudgetException('Anggaran AI aplikasi tidak mencukupi.');
        }
        DB::table('ai_budget_accounts')->where('scope', $scope)
            ->increment('committed_microusd', $estimate['micro'], ['updated_at' => now()]);
        return ['scope' => $scope, ...$estimate];
    }

    // Unknown or failed responses retain the full reservation. Repeated settlement is harmless.
    public static function settle(string $eventId, ?int $input, ?int $output, bool $successful): void
    {
        $event = DB::table('ai_usage_events')->where('id', $eventId)->first();
        if (!$event || !$event->budget_scope) return;
        DB::transaction(function () use ($eventId, $event, $input, $output, $successful) {
            // Periksa pencatatan sebelumnya sebelum menghitung biaya akhir.
            $account = DB::table('ai_budget_accounts')->where('scope', $event->budget_scope)->lockForUpdate()->first();
            $locked = DB::table('ai_usage_events')->where('id', $eventId)->lockForUpdate()->first();
            if (!$account || !$locked || $locked->budget_charged_microusd !== null) return;
            $meta = json_decode($locked->budget_metadata ?? '', true) ?: [];
            $reserved = (int) $locked->budget_reserved_microusd;
            $charged = $reserved;
            $breached = false;
            if ($successful && $input !== null && $output !== null && $input >= 0 && $output >= 0
                && isset($meta['input_rate'], $meta['output_rate'], $meta['input_bound'], $meta['output_bound'])) {
                $charged = (int) ceil($input * $meta['input_rate'] + $output * $meta['output_rate'] - 0.00000001);
                $breached = $input > $meta['input_bound'] || $output > $meta['output_bound'] || $charged > $reserved;
            }
            $delta = $charged - $reserved;
            if ($delta > 0) DB::table('ai_budget_accounts')->where('scope', $event->budget_scope)->increment('committed_microusd', $delta);
            if ($delta < 0) DB::table('ai_budget_accounts')->where('scope', $event->budget_scope)->decrement('committed_microusd', -$delta);
            if ($breached) DB::table('ai_budget_accounts')->where('scope', $event->budget_scope)->update(['breached' => true]);
            DB::table('ai_usage_events')->where('id', $eventId)->update(['budget_charged_microusd' => $charged]);
        }, 5);
    }
}
