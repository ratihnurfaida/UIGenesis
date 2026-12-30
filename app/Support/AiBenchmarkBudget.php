<?php
// Memeriksa anggaran untuk pengujian biaya AI.

namespace App\Support;

use Psr\Http\Message\RequestInterface;
use RuntimeException;

final class AiBenchmarkBudget
{
    private float $reserved = 0;
    private int $images = 0;
    private int $calls = 0;

    // Menyiapkan dependensi yang diperlukan.
    public function __construct(private float $limit) {}

    public function reserved(): float { return $this->reserved; }

    public function guard(RequestInterface $request): RequestInterface
    {
        $url = (string) $request->getUri();
        $raw = (string) $request->getBody();
        $body = json_decode($raw, true, 32, JSON_THROW_ON_ERROR);
        if ($request->getMethod() !== 'POST' || !is_array($body) || strlen($raw) > 120000 || ++$this->calls > 9) {
            throw new RuntimeException('Benchmark request limit exceeded.');
        }
        $text = config('ai_benchmark.openai_text');
        $image = config('ai_benchmark.openai_image');
        $cf = config('ai_benchmark.cloudflare_text');
        $cfUrl = 'https://api.cloudflare.com/client/v4/accounts/'.config('cloudflare.account_id').'/ai/run/'.$cf['model'];
        if ($url === 'https://api.openai.com/v1/responses' && ($body['model'] ?? null) === $text['model']) {
            $max = $body['max_output_tokens'] ?? null;
            if (!is_int($max) || $max < 1 || $max > 4096) throw new RuntimeException('Invalid text output limit.');
            // Conservative byte-based input allowance plus protocol overhead, at uncached rates.
            $cost = ((strlen($raw) + 4096) * $text['input'] + $max * $text['output']) / 1000000;
        } elseif ($url === $cfUrl && ($body['max_tokens'] ?? null) === 1024) {
            $cost = ((strlen($raw) + 4096) * $cf['input'] + 1024 * $cf['output']) / 1000000;
        } elseif ($url === 'https://api.openai.com/v1/images/generations' && ($body['model'] ?? null) === $image['model']
            && ($body['size'] ?? null) === '1024x1024' && ($body['quality'] ?? null) === 'low'
            && ($body['n'] ?? null) === 1 && ++$this->images <= 2) {
            // Reservation is a planning allowance, not a provider-enforced image price ceiling.
            $cost = 1.0;
        } else {
            throw new RuntimeException('Unexpected benchmark endpoint or model.');
        }
        if ($this->reserved + $cost > $this->limit) throw new RuntimeException('Benchmark budget reservation exceeded.');
        $this->reserved += $cost;
        return $request;
    }
}
