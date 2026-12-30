<?php
// Menghitung estimasi biaya pengujian AI.

namespace App\Support;

final class AiBenchmarkCost
{
    // Menghitung batas biaya dari ukuran permintaan.
    public static function estimate(string $provider, string $model, ?int $input, ?int $output, array $details): ?float
    {
        if ($input === null || $output === null) return null;
        $text = config('ai_benchmark.openai_text');
        $image = config('ai_benchmark.openai_image');
        $cf = config('ai_benchmark.cloudflare_text');
        if ($provider === 'openai' && $model === $text['model']) {
            $cached = $details['input_tokens_details']['cached_tokens'] ?? 0;
            if (!is_int($cached) || $cached < 0 || $cached > $input) return null;
            return (($input - $cached) * $text['input'] + $cached * $text['cached_input'] + $output * $text['output']) / 1000000;
        }
        if ($provider === 'cloudflare' && $model === $cf['model']) {
            return ($input * $cf['input'] + $output * $cf['output']) / 1000000;
        }
        if ($provider === 'openai' && $model === $image['model']) {
            // This benchmark sends text-only image prompts. Do not price unknown image inputs.
            $inputDetails = $details['input_tokens_details'] ?? [];
            if (($inputDetails['image_tokens'] ?? 0) !== 0) return null;
            if (isset($inputDetails['text_tokens']) && $inputDetails['text_tokens'] !== $input) return null;
            return ($input * $image['text_input'] + $output * $image['image_output']) / 1000000;
        }
        return null;
    }
}
