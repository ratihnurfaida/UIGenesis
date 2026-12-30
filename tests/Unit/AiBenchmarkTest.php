<?php
// Menguji perhitungan biaya pengujian AI.

namespace Tests\Unit;

use App\Support\AiBenchmarkBudget;
use App\Support\AiBenchmarkCost;
use GuzzleHttp\Psr7\Request;
use JsonException;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\Support\IsolatedConfigTestCase;

require_once __DIR__.'/../Support/IsolatedConfigTestCase.php';

final class AiBenchmarkTest extends IsolatedConfigTestCase
{
    // Tarif sintetis membuat perhitungan independen dari perubahan harga provider.
    protected function setUp(): void
    {
        parent::setUp();
        config(['ai_benchmark' => [
            'openai_text' => ['model' => 'text-fixture', 'input' => 2, 'cached_input' => 1, 'output' => 4],
            'openai_image' => ['model' => 'image-fixture', 'text_input' => 5, 'image_output' => 8],
            'cloudflare_text' => ['model' => 'cf-fixture', 'input' => 3, 'output' => 6],
        ]]);
    }

    public function test_estimates_known_models_and_cached_tokens(): void
    {
        self::assertEquals(0.00043, AiBenchmarkCost::estimate('openai', 'text-fixture', 100, 60,
            ['input_tokens_details' => ['cached_tokens' => 10]]));
        self::assertEquals(0.00066, AiBenchmarkCost::estimate('cloudflare', 'cf-fixture', 100, 60, []));
        self::assertEquals(0.00098, AiBenchmarkCost::estimate('openai', 'image-fixture', 100, 60,
            ['input_tokens_details' => ['text_tokens' => 100, 'image_tokens' => 0]]));
    }

    #[DataProvider('unpriceableUsage')]
    public function test_unknown_usage_is_not_priced(string $provider, string $model, ?int $input, ?int $output, array $details): void
    {
        self::assertNull(AiBenchmarkCost::estimate($provider, $model, $input, $output, $details));
    }

    public static function unpriceableUsage(): array
    {
        return [
            ['openai', 'text-fixture', null, 2, []], ['openai', 'text-fixture', 2, null, []],
            ['unknown', 'text-fixture', 2, 2, []], ['openai', 'unknown', 2, 2, []],
            ['openai', 'text-fixture', 2, 2, ['input_tokens_details' => ['cached_tokens' => 3]]],
            ['openai', 'text-fixture', 2, 2, ['input_tokens_details' => ['cached_tokens' => '1']]],
            ['openai', 'image-fixture', 2, 2, ['input_tokens_details' => ['image_tokens' => 1]]],
            ['openai', 'image-fixture', 2, 2, ['input_tokens_details' => ['text_tokens' => 1]]],
        ];
    }

    public function test_guard_reserves_text_cost_and_rejects_over_budget(): void
    {
        $body = json_encode(['model' => 'text-fixture', 'max_output_tokens' => 10], JSON_THROW_ON_ERROR);
        $request = new Request('POST', 'https://api.openai.com/v1/responses', [], $body);
        $expected = ((strlen($body) + 4096) * 2 + 10 * 4) / 1000000;
        $budget = new AiBenchmarkBudget($expected);
        self::assertSame($request, $budget->guard($request));
        self::assertEquals($expected, $budget->reserved());
        $this->expectException(RuntimeException::class);
        $budget->guard($request);
    }

    public function test_guard_accepts_only_expected_cloudflare_endpoint(): void
    {
        $body = '{"max_tokens":1024}';
        $request = new Request('POST', 'https://api.cloudflare.com/client/v4/accounts/fixture-account/ai/run/cf-fixture', [], $body);
        $budget = new AiBenchmarkBudget(1);
        self::assertSame($request, $budget->guard($request));
        self::assertEquals(((strlen($body) + 4096) * 3 + 1024 * 6) / 1000000, $budget->reserved());
    }

    public function test_image_reservation_has_separate_limit(): void
    {
        $body = '{"model":"image-fixture","size":"1024x1024","quality":"low","n":1}';
        $request = new Request('POST', 'https://api.openai.com/v1/images/generations', [], $body);
        $budget = new AiBenchmarkBudget(5);
        $budget->guard($request);
        $budget->guard($request);
        self::assertSame(2.0, $budget->reserved());
        $this->expectException(RuntimeException::class);
        $budget->guard($request);
    }

    #[DataProvider('invalidRequests')]
    public function test_guard_rejects_unexpected_requests(string $method, string $url, string $body): void
    {
        $this->expectException(RuntimeException::class);
        (new AiBenchmarkBudget(1))->guard(new Request($method, $url, [], $body));
    }

    public static function invalidRequests(): array
    {
        $url = 'https://api.openai.com/v1/responses';
        return [
            ['GET', $url, '{"model":"text-fixture","max_output_tokens":1}'],
            ['POST', $url, '{"model":"text-fixture","max_output_tokens":4097}'],
            ['POST', $url, '{"model":"other","max_output_tokens":1}'],
            ['POST', 'https://example.com', '{"model":"text-fixture","max_output_tokens":1}'],
            ['POST', $url, str_repeat(' ', 120001).'{}'],
        ];
    }

    public function test_invalid_json_is_rejected(): void
    {
        $this->expectException(JsonException::class);
        (new AiBenchmarkBudget(1))->guard(new Request('POST', 'https://api.openai.com/v1/responses', [], '{'));
    }
}
