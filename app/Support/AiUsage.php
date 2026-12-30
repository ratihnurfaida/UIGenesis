<?php
// Mencatat permintaan dan penggunaan layanan AI.

namespace App\Support;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

final class AiUsage
{
    private static array $started = [];

    public static function begin(string $operation, string $provider, string $model, array $payload = []): string
    {
        $id = (string) Str::uuid();
        $action = request()->attributes->get('ai_operation', $operation);
        $eventOperation = $operation === 'mockup_image'
            ? ($action === 'page_regenerate' ? 'page_regenerate_image' : 'mockup_image') : $action;
        $requestId = request()->attributes->get('ai_request_id');
        if (!$requestId) throw new \RuntimeException('Identitas permintaan AI tidak tersedia.');
        DB::transaction(function () use ($id, $requestId, $eventOperation, $provider, $model, $operation, $payload) {
            $reservation = AiCostGuard::reserve($requestId, $provider, $model, $operation === 'mockup_image', $payload);
            DB::table('ai_usage_events')->insert([
                'id' => $id, 'ai_request_id' => $requestId, 'operation' => $eventOperation,
                'provider' => $provider, 'model' => $model, 'status' => 'started',
                'reserved_cost_usd' => $reservation['micro'] / 1000000,
                'budget_scope' => $reservation['scope'], 'budget_reserved_microusd' => $reservation['micro'],
                'budget_metadata' => json_encode($reservation, JSON_THROW_ON_ERROR),
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }, 5);
        self::$started[$id] = hrtime(true);
        return $id;
    }

    public static function finish(string $id, ?Response $response): void
    {
        $usage = $response?->json('usage') ?? $response?->json('result.usage') ?? [];
        $usage = is_array($usage) ? $usage : [];
        $number = static fn ($value) => is_int($value) && $value >= 0 ? $value : null;
        $input = $number($usage['input_tokens'] ?? $usage['prompt_tokens'] ?? null);
        $output = $number($usage['output_tokens'] ?? $usage['completion_tokens'] ?? null);
        $total = $number($usage['total_tokens'] ?? null);
        AiCostGuard::settle($id, $input, $output, $response?->successful() ?? false);
        $details = [];
        foreach (['input_tokens_details', 'output_tokens_details', 'prompt_tokens_details', 'completion_tokens_details'] as $group) {
            foreach (['cached_tokens', 'reasoning_tokens', 'text_tokens', 'image_tokens', 'audio_tokens'] as $field) {
                $value = $number($usage[$group][$field] ?? null);
                if ($value !== null) $details[$group][$field] = $value;
            }
        }
        $duration = isset(self::$started[$id]) ? min(4294967295, (int) round((hrtime(true) - self::$started[$id]) / 1000000)) : null;
        unset(self::$started[$id]);
        $event = DB::table('ai_usage_events')->where('id', $id)->first();
        $rate = $event ? (config('ai.tariffs', [])[$event->provider][$event->model] ?? null) : null;
        $cost = null;
        if ($input !== null && $output !== null && is_array($rate)
            && isset($rate['input_per_million'], $rate['output_per_million'])
            && is_numeric($rate['input_per_million']) && is_numeric($rate['output_per_million'])
            && $rate['input_per_million'] >= 0 && $rate['output_per_million'] >= 0) {
            $cost = round(($input * $rate['input_per_million'] + $output * $rate['output_per_million']) / 1000000, 8);
        }
        DB::table('ai_usage_events')->where('id', $id)->where('status', 'started')->update([
            'status' => $response ? ($response->successful() ? 'provider_ok' : 'provider_error') : 'unknown',
            'http_status' => $response?->status(), 'input_tokens' => $input, 'output_tokens' => $output,
            'total_tokens' => $total, 'estimated_cost_usd' => $cost, 'finished_at' => now(), 'updated_at' => now(),
            'duration_ms' => $duration,
            'usage_details' => $details ? json_encode($details, JSON_THROW_ON_ERROR) : null,
        ]);
    }

    public static function capture(string $operation, string $provider, string $model, array $payload, callable $send): Response
    {
        $id = self::begin($operation, $provider, $model, $payload);
        try {
            $response = $send();
        } catch (Throwable $e) {
            // A timeout may have reached the provider. Do not retry it automatically.
            self::finish($id, null);
            throw $e;
        }
        self::finish($id, $response);
        return $response;
    }
}
