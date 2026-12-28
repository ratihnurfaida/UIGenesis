<?php

// Pure local checks. No database or HTTP client is used.
require dirname(__DIR__).'/vendor/autoload.php';

use App\Support\AiBenchmarkBudget;
use App\Support\AiBenchmarkCost;
use GuzzleHttp\Psr7\Request;
use Illuminate\Config\Repository;
use Illuminate\Container\Container;

$container = new Container();
Container::setInstance($container);
$container->instance('config', new Repository(['ai_benchmark' => require dirname(__DIR__).'/config/ai_benchmark.php',
    'cloudflare' => ['account_id' => 'fixture']]));

function checkBench(bool $condition, string $name): void
{
    if (!$condition) throw new RuntimeException($name);
    echo "PASS $name\n";
}
function denied(callable $call): bool
{
    try { $call(); } catch (RuntimeException $e) { return true; }
    return false;
}
function outbound(string $url, array $body): Request
{
    return new Request('POST', $url, ['Content-Type' => 'application/json'], json_encode($body, JSON_THROW_ON_ERROR));
}

$budget = new AiBenchmarkBudget(3);
$text = outbound('https://api.openai.com/v1/responses', ['model' => 'gpt-6.1-terra', 'max_output_tokens' => 4096]);
checkBench($budget->guard($text) === $text && $budget->reserved() > 0, 'text reservation');
$image = outbound('https://api.openai.com/v1/images/generations', ['model' => 'gpt-image-2.6-flare',
    'size' => '1024x1024', 'quality' => 'low', 'n' => 1]);
$budget->guard($image); $budget->guard($image);
checkBench(denied(fn () => $budget->guard($image)), 'third image denied');
checkBench(denied(fn () => (new AiBenchmarkBudget(0.01))->guard($image)), 'insufficient budget denied');
checkBench(denied(fn () => (new AiBenchmarkBudget(3))->guard(outbound('https://example.com', []))), 'unknown endpoint denied');
checkBench(denied(fn () => (new AiBenchmarkBudget(3))->guard(outbound('https://api.openai.com/v1/responses',
    ['model' => 'other', 'max_output_tokens' => 4096]))), 'other model denied');
$cf = outbound('https://api.cloudflare.com/client/v4/accounts/fixture/ai/run/@cf/google/gemma-4-26b-a4b-it', ['max_tokens' => 1024]);
checkBench((new AiBenchmarkBudget(3))->guard($cf) === $cf, 'configured palette endpoint allowed');
checkBench(abs(AiBenchmarkCost::estimate('openai', 'gpt-6.1-terra', 1000000, 1000000, []) - 6) < 0.000001, 'text tariff');
checkBench(abs(AiBenchmarkCost::estimate('openai', 'gpt-image-2.6-flare', 1000000, 1000000, []) - 35) < 0.000001, 'image tariff');
checkBench(AiBenchmarkCost::estimate('cloudflare', '@cf/google/gemma-4-26b-a4b-it', null, 100, []) === null, 'missing usage remains unknown');
