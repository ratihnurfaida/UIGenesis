<?php

// Run only with the explicit isolated instance and credentials required by the guard.
require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

use App\Http\Middleware\GuardAiRequest;
use App\Http\Controllers\AiMockupController;
use App\Http\Controllers\AiPaletteController;
use App\Support\AiElementProvider;
use App\Support\AiUsage;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Tests\Support\IsolatedDraftDatabase;

function checkAi(bool $condition, string $label): void
{
    if (!$condition) throw new RuntimeException($label);
    echo "PASS $label\n";
}

function aiRequest(string $body, string $key): Request
{
    $request = Request::create('/ai/mockup', 'POST', [], [], [], [
        'CONTENT_TYPE' => 'application/json', 'HTTP_X_AI_REQUEST_ID' => $key,
    ], $body);
    $session = new Store('ai-test', new ArraySessionHandler(120));
    $session->start(); $session->put('uig_user_id', 'USR-AI-TEST');
    $request->setLaravelSession($session);
    app()->instance('request', $request);
    return $request;
}

try {
    IsolatedDraftDatabase::boot();
    $migration = require dirname(__DIR__).'/database/migrations/2026_12_23_000000_create_ai_request_usage_tables.php';
    if (!Schema::hasTable('ai_requests') && !Schema::hasTable('ai_usage_events')) $migration->up();
    checkAi(Schema::hasTable('ai_requests') && Schema::hasTable('ai_usage_events'), 'isolated usage schema');
    if (!Schema::hasColumn('ai_usage_events', 'duration_ms') && !Schema::hasColumn('ai_usage_events', 'usage_details')) {
        $measurement = require dirname(__DIR__).'/database/migrations/2026_12_23_000001_add_measurement_fields_to_ai_usage_events.php';
        $measurement->up();
    }
    checkAi(Schema::hasColumns('ai_usage_events', ['duration_ms', 'usage_details']), 'isolated measurement schema');
    checkAi(Schema::hasColumn('ai_usage_events', 'reserved_cost_usd'), 'isolated quota schema');
    if (!Schema::hasTable('ai_budget_accounts')) {
        (require dirname(__DIR__).'/database/migrations/2026_12_28_000000_create_ai_budget_accounts.php')->up();
    }
    Http::swap(new Factory());
    $calls = 0;
    Http::fake(function ($request) use (&$calls) {
        if ($request->url() !== 'https://api.openai.com/v1/responses') throw new RuntimeException('Unexpected HTTP destination');
        $calls++;
        $payload = json_decode($request->data()['input'], true);
        $result = isset($payload['section'])
            ? ['operations' => [['type' => 'text', 'target' => 'n1', 'property' => '', 'value' => 'Baru']]]
            : ['text' => 'Baru', 'styles' => []];
        return Http::response(['output_text' => json_encode($result),
            'usage' => ['input_tokens' => 100, 'output_tokens' => 20, 'total_tokens' => 120]], 200);
    });
    config(['ai.mockup_text_provider' => 'openai', 'openai.api_key' => 'fixture', 'openai.mockup_model' => 'fixture-model',
        'ai_benchmark.openai_text.model' => 'fixture-model', 'ai_benchmark.cloudflare_text.model' => 'fixture',
        'ai_quota.application_budget_usd' => 10, 'ai_quota.budget_scope' => 'usage-test',
        'ai_quota.request_cost_usd' => ['mockup' => 2, 'page_regenerate' => 2, 'element_edit' => 1, 'section_edit' => 1, 'palette' => 1],
        'ai.tariffs' => ['openai' => ['fixture-model' => ['input_per_million' => 2, 'output_per_million' => 4]]]]);
    $assetRoot = public_path('generated-ai/'.substr(hash('sha256', 'USR-AI-TEST'), 0, 16));
    checkAi(!file_exists($assetRoot), 'synthetic asset directory is unused');
    DB::beginTransaction();
    try {
        $guard = new GuardAiRequest();
        $key = (string) Str::uuid();
        $body = '{"app_name":"Fixture"}';
        $req = aiRequest($body, $key);
        $response = $guard->handle($req, function () use ($guard, $body) {
            $duplicate = aiRequest($body, (string) Str::uuid());
            checkAi($guard->handle($duplicate, fn () => throw new RuntimeException('Duplicate executed'), 'mockup')->getStatusCode() === 409, 'concurrent identical action rejected');
            return response()->json(['ok' => true]);
        }, 'mockup');
        checkAi($response->getStatusCode() === 200, 'first action accepted');
        $retry = aiRequest($body, $key);
        checkAi($guard->handle($retry, fn () => throw new RuntimeException('Retry executed'), 'mockup')->getStatusCode() === 409, 'completed key not executed twice');
        $reuse = aiRequest('{"app_name":"Different"}', $key);
        checkAi($guard->handle($reuse, fn () => throw new RuntimeException('Key reuse executed'), 'mockup')->getStatusCode() === 409, 'key reuse with different payload rejected');

        $req = aiRequest('{"edit":1}', (string) Str::uuid());
        $result = $guard->handle($req, function () {
            $provider = new AiElementProvider();
            return response()->json($provider->propose(['tag' => 'h1', 'text' => 'Lama', 'textEditable' => true], 'Ubah teks'));
        }, 'element_edit');
        checkAi($result->getData(true)['text'] === 'Baru' && $calls === 1, 'element edit uses one mocked call');
        $event = DB::table('ai_usage_events')->where('ai_request_id', $req->attributes->get('ai_request_id'))->first();
        checkAi($event && (int) $event->input_tokens === 100 && (int) $event->output_tokens === 20
            && abs((float) $event->estimated_cost_usd - 0.00028) < 0.00000001, 'actual tokens and configured tariff recorded');

        $req = aiRequest('{"edit":2}', (string) Str::uuid());
        $result = $guard->handle($req, fn () => response()->json((new AiElementProvider())->proposeSection([
            'kind' => 'hero', 'canMove' => true, 'nodes' => [
                ['id' => 'long-root-id', 'tag' => 'section', 'parent' => null],
                ['id' => 'long-title-id', 'tag' => 'h1', 'parent' => 'long-root-id', 'text' => 'Lama'],
            ],
        ], 'Ubah judul')), 'section_edit');
        checkAi($result->getData(true)['operations'][0]['target'] === 'long-title-id' && $calls === 2, 'section aliases restored to original IDs');

        $req = aiRequest('{"stream":1}', (string) Str::uuid());
        $stream = $guard->handle($req, fn () => new StreamedResponse(function () { echo 'fixture'; }), 'mockup');
        $id = $req->attributes->get('ai_request_id');
        checkAi(DB::table('ai_requests')->where('id', $id)->value('status') === 'running', 'stream remains guarded while running');
        ob_start(); $stream->sendContent(); $body = ob_get_clean();
        checkAi($body === 'fixture' && DB::table('ai_requests')->where('id', $id)->value('status') === 'completed', 'stream completes without buffering');

        $req = aiRequest('{"timeout":1}', (string) Str::uuid());
        try {
            $guard->handle($req, fn () => AiUsage::capture('palette', 'cloudflare', 'fixture', ['max_tokens' => 1024], fn () => throw new RuntimeException('timeout')), 'palette');
        } catch (RuntimeException $e) { if ($e->getMessage() !== 'timeout') throw $e; }
        $event = DB::table('ai_usage_events')->where('ai_request_id', $req->attributes->get('ai_request_id'))->first();
        checkAi($event && $event->status === 'unknown' && $event->input_tokens === null && $event->estimated_cost_usd === null, 'timeout is unknown without invented usage');
        checkAi($calls === 2, 'timeout is not retried');

        // Exercise the real palette and mockup controllers with synthetic data and fake providers.
        checkAi(!DB::table('users')->where('id', 'USR-AI-TEST')->exists(), 'synthetic account is unused');
        DB::table('users')->insert(['id' => 'USR-AI-TEST', 'username' => 'AI test', 'email' => 'ai-test@example.invalid',
            'password' => 'fixture-only', 'email_verified_at' => now(), 'mockups_used' => 0, 'created_at' => now(), 'updated_at' => now()]);
        Http::swap(new Factory());
        $providerCalls = [];
        Http::fake(function ($request) use (&$providerCalls) {
            $url = $request->url();
            if ($url === 'https://api.openai.com/v1/responses') {
                $providerCalls[] = 'text';
                $page = ['name' => 'Home', 'html' => '<main><section><h1>Toko</h1><p>Koleksi pilihan untuk pelanggan.</p>'
                    .'<img class="ai-generated-visual" src="{{AI_IMAGE}}" alt="Koleksi"></section>'
                    .'<section><aside>Filter</aside><form><input></form><details><summary>Info</summary></details>'
                    .'<article>Produk</article><article>Produk</article><article>Produk</article><table><tr><td>Data</td></tr></table></section></main>',
                    'css' => 'main{background:var(--background);color:var(--text)}h1{color:var(--primary)}',
                    'image_prompt' => 'Product photo'];
                return Http::response(['output_text' => json_encode(['pages' => [$page]]),
                    'usage' => ['input_tokens' => 200, 'output_tokens' => 150]], 200);
            }
            if ($url === 'https://api.openai.com/v1/images/generations') {
                $providerCalls[] = 'image';
                return Http::response(['data' => [['b64_json' => base64_encode('fixture-image')]]], 200);
            }
            if (str_starts_with($url, 'https://api.cloudflare.com/client/v4/accounts/fixture/ai/run/')) {
                $providerCalls[] = 'palette';
                $palettes = [];
                foreach (['#112233', '#AA2200', '#00AA55'] as $index => $color) {
                    $palettes[] = ['name' => 'Palet '.$index, 'colors' => ['primary' => $color, 'secondary' => $color,
                        'accent' => $color, 'background' => '#FFFFFF', 'text' => '#111111']];
                }
                return Http::response(['result' => ['response' => json_encode(['palettes' => $palettes])]], 200);
            }
            throw new RuntimeException('Unexpected HTTP destination');
        });
        config(['ai.mockup_image_provider' => 'openai', 'openai.image_model' => 'fixture-image',
            'cloudflare.account_id' => 'fixture', 'cloudflare.api_token' => 'fixture', 'cloudflare.workers_ai_model' => 'fixture']);
        $req = aiRequest(json_encode(['style' => 'modern', 'category' => 'commerce', 'app_name' => 'Fixture']), (string) Str::uuid());
        $palette = $guard->handle($req, fn ($r) => (new AiPaletteController())($r), 'palette');
        checkAi($palette->getStatusCode() === 200 && count($palette->getData(true)['palettes']) === 3, 'palette controller uses mock provider');
        checkAi((int) DB::table('users')->where('id', 'USR-AI-TEST')->value('mockups_used') === 0, 'palette does not deduct mockup quota');

        $body = ['app_name' => 'Fixture', 'category' => 'commerce', 'style' => 'modern', 'pages' => ['Home'],
            'palette' => ['name' => 'Fixture', 'colors' => ['primary' => '#112233', 'secondary' => '#223344',
                'accent' => '#334455', 'background' => '#FFFFFF', 'text' => '#111111']]];
        $mockupKey = (string) Str::uuid();
        $req = aiRequest(json_encode($body), $mockupKey);
        $stream = $guard->handle($req, fn ($r) => (new AiMockupController())($r), 'mockup');
        checkAi($stream instanceof StreamedResponse, 'mockup returns stream');
        $stream->sendContent();
        checkAi(DB::table('ai_requests')->where('id', $req->attributes->get('ai_request_id'))->value('status') === 'completed', 'mockup stream completes');
        checkAi((int) DB::table('users')->where('id', 'USR-AI-TEST')->value('mockups_used') === 1, 'mockup charges existing quota once');
        $events = DB::table('ai_usage_events')->where('ai_request_id', $req->attributes->get('ai_request_id'))->pluck('operation')->all();
        checkAi(in_array('mockup', $events, true) && !in_array('mockup_image', $events, true)
            && !in_array('image', $providerCalls, true), 'text recorded without paid image generation');
        $retry = aiRequest(json_encode($body), $mockupKey);
        $duplicate = $guard->handle($retry, fn ($r) => (new AiMockupController())($r), 'mockup');
        checkAi($duplicate->getStatusCode() === 409 && (int) DB::table('users')->where('id', 'USR-AI-TEST')->value('mockups_used') === 1,
            'repeated mockup does not charge quota again');
        $body['regenerate_page'] = 'Home';
        $req = aiRequest(json_encode($body), (string) Str::uuid());
        $stream = $guard->handle($req, fn ($r) => (new AiMockupController())($r), 'mockup');
        $stream->sendContent();
        checkAi(DB::table('ai_requests')->where('id', $req->attributes->get('ai_request_id'))->value('operation') === 'page_regenerate', 'page regeneration classified separately');
        checkAi(DB::table('ai_requests')->where('id', $req->attributes->get('ai_request_id'))->value('status') === 'completed', 'page regeneration completes');
        checkAi(!DB::table('ai_usage_events')->where('ai_request_id', $req->attributes->get('ai_request_id'))
            ->where('operation', 'page_regenerate_image')->exists(), 'regeneration avoids paid image generation');

        Http::swap(new Factory());
        $attempts = 0;
        Http::fake(function ($request) use (&$attempts) {
            if ($request->url() !== 'https://api.openai.com/v1/responses') throw new RuntimeException('Unexpected HTTP destination');
            $attempts++;
            return Http::response(['output_text' => $attempts === 1 ? 'invalid' : json_encode(['pages' => [['name' => 'Home']]] )], 200);
        });
        $req = aiRequest('{"retry":1}', (string) Str::uuid());
        $method = new ReflectionMethod(AiMockupController::class, 'requestJson');
        $result = $guard->handle($req, fn () => response()->json($method->invoke(new AiMockupController(), 'openai', 'fixture-model', ['Fixture'])), 'mockup');
        checkAi($result->getStatusCode() === 200 && $attempts === 2, 'invalid JSON retried once');
        checkAi(DB::table('ai_usage_events')->where('ai_request_id', $req->attributes->get('ai_request_id'))->count() === 2,
            'each actual provider attempt recorded once');

        $throttle = app(ThrottleRequests::class);
        $req = aiRequest('{"limit":1}', (string) Str::uuid());
        for ($i = 0; $i < 12; $i++) {
            $result = $throttle->handle($req, fn () => response()->json(['ok' => true]), 'ai-actions');
            checkAi($result->getStatusCode() === 200, 'rate limit allows request '.($i + 1));
        }
        try {
            $throttle->handle($req, fn () => throw new RuntimeException('Rate limit bypassed'), 'ai-actions');
            throw new RuntimeException('Rate limit not enforced');
        } catch (\Illuminate\Http\Exceptions\ThrottleRequestsException $e) {
            checkAi($e->getStatusCode() === 429, 'rate limit rejects excess request');
        } catch (\Illuminate\Http\Exceptions\HttpResponseException $e) {
            checkAi($e->getResponse()->getStatusCode() === 429, 'rate limit rejects excess request');
        }
    } finally {
        DB::rollBack();
        // Remove only files created beneath the previously absent synthetic asset directory.
        foreach (glob($assetRoot.'/*/page-*.jpg') ?: [] as $file) {
            if (str_starts_with(realpath($file), realpath($assetRoot).DIRECTORY_SEPARATOR)) unlink($file);
        }
        foreach (glob($assetRoot.'/*', GLOB_ONLYDIR) ?: [] as $dir) rmdir($dir);
        if (is_dir($assetRoot)) rmdir($assetRoot);
    }
    echo "All isolated AI usage checks passed.\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'FAIL '.get_class($e).': '.$e->getMessage()."\n");
    exit(1);
}
