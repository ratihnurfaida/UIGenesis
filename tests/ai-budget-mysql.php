<?php

// Explicit disposable server only. No connection to the application's configured database.
require dirname(__DIR__).'/vendor/autoload.php';

use App\Http\Controllers\AiMockupController;
use App\Http\Controllers\AiPaletteController;
use App\Http\Middleware\GuardAiRequest;
use App\Support\AiBudgetException;
use App\Support\AiCostGuard;
use App\Support\AiElementProvider;
use App\Support\AiUsage;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

function budgetCheck(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}

function budgetIdentity(PDO $pdo, string $dir, int $port, ?string $database, string $account): void
{
    $row = $pdo->query('SELECT DATABASE() AS db, @@datadir AS dir, @@port AS port, CURRENT_USER() AS account')->fetch(PDO::FETCH_ASSOC);
    budgetCheck($row['db'] === $database && (int) $row['port'] === $port
        && $row['account'] === $account && realpath($row['dir']) === realpath($dir.'/data'), 'Unexpected MySQL identity.');
}

function budgetBoot(string $dir, int $port, string $password): void
{
    $app = require dirname(__DIR__).'/bootstrap/app.php';
    $app->useStoragePath($dir.'/laravel');
    foreach (['framework/cache/data', 'framework/sessions', 'framework/views', 'logs', 'app'] as $path) {
        if (!is_dir($dir.'/laravel/'.$path)) mkdir($dir.'/laravel/'.$path, 0777, true);
    }
    $app->make(Kernel::class)->bootstrap();
    $app->detectEnvironment(fn () => 'testing');
    config([
        'database.default' => 'budget_test',
        'database.connections' => ['budget_test' => [
            'driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $port, 'database' => 'uig_budget_test',
            'username' => 'uig_budget_test', 'password' => $password, 'charset' => 'utf8mb4',
            'collation' => 'utf8mb4_unicode_ci', 'prefix' => '', 'strict' => true,
        ]],
        'session.driver' => 'array', 'cache.default' => 'array',
        'ai_quota.application_budget_usd' => 1, 'ai_quota.budget_scope' => 'test',
        'ai_quota.request_cost_usd' => ['mockup' => 1, 'page_regenerate' => 1, 'element_edit' => 1, 'section_edit' => 1, 'palette' => 1],
        'ai.mockup_text_provider' => 'openai', 'ai.legacy_image_generation_enabled' => false,
        'openai.api_key' => 'fixture', 'openai.mockup_model' => config('ai_benchmark.openai_text.model'),
        'cloudflare.account_id' => 'fixture', 'cloudflare.api_token' => 'fixture',
        'cloudflare.workers_ai_model' => config('ai_benchmark.cloudflare_text.model'),
        'design_images.search_enabled' => false, 'design_images.local_assets' => [],
    ]);
    $connection = DB::connection('budget_test');
    $pdo = $connection->getPdo();
    $guard = fn (PDO $p) => budgetIdentity($p, $dir, $port, 'uig_budget_test', 'uig_budget_test@localhost');
    $guard($pdo);
    foreach ($pdo->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
        budgetCheck(str_starts_with($grant, 'GRANT USAGE ON *.* TO ')
            || str_starts_with($grant, 'GRANT ALL PRIVILEGES ON `uig_budget_test`.* TO '), 'Unexpected test privileges.');
    }
    $denied = false;
    try { $pdo->query('SELECT 1 FROM mysql.user LIMIT 0'); }
    catch (PDOException $e) { $denied = in_array((int) ($e->errorInfo[1] ?? 0), [1044, 1142], true); }
    budgetCheck($denied, 'Test account has unexpected system access.');
    $connection->beforeExecuting(function ($sql, $bindings, $connection) use ($guard) {
        budgetCheck(DB::getDefaultConnection() === 'budget_test' && $connection->getName() === 'budget_test', 'Connection changed.');
        $guard($connection->getPdo());
    });
    Http::preventStrayRequests();
    Http::fake(fn () => throw new RuntimeException('External HTTP is forbidden.'));
}

function budgetRequest(array $body): Request
{
    $request = Request::create('/ai/test', 'POST', [], [], [], [
        'CONTENT_TYPE' => 'application/json', 'HTTP_X_AI_REQUEST_ID' => (string) Str::uuid(),
    ], json_encode($body, JSON_THROW_ON_ERROR));
    $session = new Store('budget-test', new ArraySessionHandler(120));
    $session->start(); $session->put('uig_user_id', 'USR-TEST');
    $request->setLaravelSession($session);
    app()->instance('request', $request);
    return $request;
}

try {
    $dir = realpath(getenv('AI_BUDGET_TEST_DIR') ?: '');
    $port = (int) getenv('AI_BUDGET_TEST_PORT');
    // Codex may allocate a different sandbox Temp for each shell invocation.
    $tempParent = $dir ? str_replace('\\', '/', dirname($dir)) : '';
    $sandboxTemp = preg_match('~/Packages/openai\\.codex_[^/]+/AC/#!sandbox\\.[^/]+/Temp$~iD', $tempParent);
    budgetCheck($dir && (dirname($dir) === realpath(sys_get_temp_dir()) || $sandboxTemp)
        && preg_match('/^uig-ai-budget-[a-f0-9]{32}$/D', basename($dir))
        && $port >= 1024 && $port !== 3306, 'Explicit disposable server required.');
    $worker = ($argv[1] ?? '') === 'worker';
    if (!$worker) {
        $admin = new PDO("mysql:host=127.0.0.1;port=$port;charset=utf8mb4", 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        budgetIdentity($admin, $dir, $port, null, 'root@localhost');
        budgetCheck(!$admin->query("SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = 'uig_budget_test'")->fetchColumn(), 'Test database already exists.');
        $password = bin2hex(random_bytes(24));
        $admin->exec('CREATE DATABASE uig_budget_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
        $admin->exec("CREATE USER 'uig_budget_test'@'localhost' IDENTIFIED BY ".$admin->quote($password));
        $admin->exec("GRANT ALL PRIVILEGES ON uig_budget_test.* TO 'uig_budget_test'@'localhost'");
        putenv('AI_BUDGET_TEST_PASSWORD='.$password);
    } else {
        $password = getenv('AI_BUDGET_TEST_PASSWORD') ?: '';
        budgetCheck(strlen($password) === 48, 'Missing test credentials.');
    }
    budgetBoot($dir, $port, $password);
    if ($worker) {
        config(['ai_quota.budget_scope' => 'race', 'ai_quota.application_budget_usd' => 0.016]);
        $request = budgetRequest(['worker' => $argv[2] ?? '']);
        $request->attributes->set('ai_request_id', $argv[2]);
        $request->attributes->set('ai_operation', 'element_edit');
        try {
            AiUsage::begin('element_edit', 'openai', config('openai.mockup_model'), ['input' => 'race', 'max_output_tokens' => 1024]);
            echo "accepted\n";
        } catch (AiBudgetException $e) { echo "denied\n"; }
        exit(0);
    }
    foreach ([
        "CREATE TABLE users (id varchar(64) primary key, email_verified_at datetime, mockups_used int not null default 0) ENGINE=InnoDB",
        "CREATE TABLE plans (id varchar(64) primary key, code varchar(20), price decimal(12,2), is_active boolean) ENGINE=InnoDB",
        "CREATE TABLE subscriptions (id varchar(64) primary key, user_id varchar(64), plan_id varchar(64), simulated_payment_reference varchar(64), midtrans_qris_reference varchar(64), midtrans_bank_reference varchar(64), midtrans_wallet_reference varchar(64), status varchar(20), starts_at datetime, ends_at datetime) ENGINE=InnoDB",
        "CREATE TABLE projects (id varchar(64) primary key, user_id varchar(64), flow_status varchar(20)) ENGINE=InnoDB",
        "CREATE TABLE project_versions (project_id varchar(64), version_number int, snapshot json) ENGINE=InnoDB",
        "CREATE TABLE user_drafts (user_id varchar(64), project_id varchar(64), payload json) ENGINE=InnoDB",
        "CREATE TABLE id_sequences (prefix varchar(8) primary key, next_value int) ENGINE=InnoDB",
        "CREATE TABLE generation_runs (id varchar(64) primary key, user_id varchar(64), project_id varchar(64), generation_type varchar(20), provider varchar(40), model varchar(160), status varchar(20), consumes_quota boolean, request_payload json, response_payload json, error_message text, started_at datetime, finished_at datetime, created_at datetime, updated_at datetime) ENGINE=InnoDB",
        "CREATE TABLE design_styles (id varchar(64) primary key, code varchar(40)) ENGINE=InnoDB",
        "CREATE TABLE palettes (id varchar(64) primary key, user_id varchar(64), design_style_id varchar(64), name varchar(80), source varchar(20), created_at datetime, updated_at datetime) ENGINE=InnoDB",
        "CREATE TABLE palette_colors (palette_id varchar(64), role varchar(20), hex_value varchar(7), created_at datetime, updated_at datetime) ENGINE=InnoDB",
    ] as $sql) DB::statement($sql);
    foreach (['2026_12_23_000000_create_ai_request_usage_tables', '2026_12_23_000001_add_measurement_fields_to_ai_usage_events',
        '2026_12_23_000002_create_mockup_quota_reservations', '2026_12_28_000000_create_ai_budget_accounts'] as $migration) {
        (require dirname(__DIR__).'/database/migrations/'.$migration.'.php')->up();
    }
    DB::table('users')->insert(['id' => 'USR-TEST', 'email_verified_at' => now(), 'mockups_used' => 0]);
    DB::table('projects')->insert(['id' => 'PRJ-000001', 'user_id' => 'USR-TEST', 'flow_status' => 'completed']);
    DB::table('design_styles')->insert(['id' => 'DST-000001', 'code' => 'modern']);
    DB::table('id_sequences')->insert([['prefix' => 'GEN', 'next_value' => 0], ['prefix' => 'PAL', 'next_value' => 0]]);
    $calls = 0; $retryFirst = false;
    Http::swap(new Factory());
    Http::fake(function ($http) use (&$calls, &$retryFirst) {
        $calls++;
        if ($http->url() === 'https://api.openai.com/v1/responses') {
            $data = $http->data();
            if (str_contains($data['input'], '"target_page":')) {
                preg_match('/"target_page":"([^"]+)"/', $data['input'], $match);
                $name = $match[1] ?? 'Home';
                if ($retryFirst) { $retryFirst = false; return Http::response(['output_text' => 'invalid'], 200); }
                $page = ['name' => $name, 'html' => '<main><section><h1>'.$name.'</h1><p>Koleksi pilihan pelanggan.</p><img class="ai-generated-visual" src="{{AI_IMAGE}}" alt="Koleksi"></section><section><aside>Filter</aside><form><input></form><details><summary>Info</summary></details><article>Produk</article><article>Produk</article><article>Produk</article><table><tr><td>Data</td></tr></table></section></main>',
                    'css' => 'main{background:var(--background);color:var(--text)}h1{color:var(--primary)}', 'image_prompt' => 'none'];
                $result = ['pages' => [$page]];
            } else {
                $input = json_decode($data['input'], true);
                $result = isset($input['section']) ? ['operations' => [['type' => 'text', 'target' => 'n1', 'property' => '', 'value' => 'Baru']]]
                    : ['text' => 'Baru', 'styles' => []];
            }
            return Http::response(['output_text' => json_encode($result), 'usage' => ['input_tokens' => 200, 'output_tokens' => 150, 'total_tokens' => 350]], 200);
        }
        if (str_starts_with($http->url(), 'https://api.cloudflare.com/client/v4/accounts/fixture/ai/run/')) {
            $palettes = [];
            foreach (['#112233', '#AA2200', '#00AA55'] as $i => $color) {
                $palettes[] = ['name' => 'Palet '.$i, 'colors' => ['primary' => $color, 'secondary' => $color,
                    'accent' => $color, 'background' => '#FFFFFF', 'text' => '#111111']];
            }
            return Http::response(['result' => ['response' => json_encode(['palettes' => $palettes]),
                'usage' => ['input_tokens' => 100, 'output_tokens' => 50]]], 200);
        }
        throw new RuntimeException('Unexpected HTTP destination.');
    });
    $guard = new GuardAiRequest();
    $base = ['app_name' => 'Fixture', 'category' => 'commerce', 'style' => 'modern', 'project_id' => 'PRJ-000001',
        'palette' => ['name' => 'Fixture', 'colors' => ['primary' => '#112233', 'secondary' => '#223344',
            'accent' => '#334455', 'background' => '#FFFFFF', 'text' => '#111111']]];
    foreach ([1, 3, 5] as $pages) {
        // Five pages require an active Pro subscription.
        if ($pages === 5) {
            DB::table('plans')->insert(['id' => 'PLN-000001', 'code' => 'pro', 'price' => 49000, 'is_active' => true]);
            DB::table('subscriptions')->insert(['id' => 'SUB-000001', 'user_id' => 'USR-TEST', 'plan_id' => 'PLN-000001',
                'midtrans_qris_reference' => 'fixture', 'status' => 'active', 'starts_at' => now()->subDay(), 'ends_at' => now()->addDays(29)]);
        }
        $body = $base + ['pages' => array_map(fn ($i) => 'Page'.$i, range(1, $pages))];
        $request = budgetRequest($body); $before = $calls; $retryFirst = $pages === 1;
        $stream = $guard->handle($request, fn ($r) => (new AiMockupController())($r), 'mockup');
        // The controller closes output buffers when streaming. Inspect persisted outcomes instead.
        $stream->sendContent();
        $id = $request->attributes->get('ai_request_id');
        budgetCheck(DB::table('ai_requests')->where('id', $id)->value('status') === 'completed', "$pages page generation failed.");
        $count = DB::table('ai_usage_events')->where('ai_request_id', $id)->count();
        budgetCheck($count === $calls - $before && $count >= $pages && $count <= 4 * $pages, 'Provider call bound mismatch.');
        if ($pages === 1) budgetCheck($count >= 2, 'Retry not exercised.');
        fwrite(STDERR, "PASS mockup $pages pages, $count mocked calls\n");
    }
    foreach (['element_edit', 'section_edit'] as $operation) {
        $request = budgetRequest(['operation' => $operation]);
        $response = $guard->handle($request, fn () => response()->json($operation === 'element_edit'
            ? (new AiElementProvider())->propose(['tag' => 'h1', 'text' => 'Lama', 'textEditable' => true], 'Ubah teks')
            : (new AiElementProvider())->proposeSection(['kind' => 'hero', 'nodes' => [
                ['id' => 'root', 'tag' => 'section', 'parent' => null],
                ['id' => 'title', 'tag' => 'h1', 'parent' => 'root', 'text' => 'Lama'],
            ]], 'Ubah judul')), $operation);
        budgetCheck($response->getStatusCode() === 200, 'Edit failed.');
        fwrite(STDERR, "PASS $operation\n");
    }
    $request = budgetRequest(['style' => 'modern', 'category' => 'commerce', 'project_id' => 'PRJ-000001']);
    $response = $guard->handle($request, fn ($r) => (new AiPaletteController())($r), 'palette');
    budgetCheck($response->getStatusCode() === 200 && count($response->getData(true)['palettes']) === 3, 'Palette failed.');
    fwrite(STDERR, "PASS palette\n");
    $before = $calls; $used = DB::table('users')->where('id', 'USR-TEST')->value('mockups_used');
    config(['ai_quota.budget_scope' => 'denied', 'ai_quota.application_budget_usd' => 0.000001]);
    $request = budgetRequest($base + ['pages' => ['Home']]);
    $stream = $guard->handle($request, fn ($r) => (new AiMockupController())($r), 'mockup');
    $stream->sendContent();
    budgetCheck(DB::table('ai_requests')->where('id', $request->attributes->get('ai_request_id'))->value('status') === 'failed' && $calls === $before
        && DB::table('users')->where('id', 'USR-TEST')->value('mockups_used') === $used
        && DB::table('mockup_quota_reservations')->where('ai_request_id', $request->attributes->get('ai_request_id'))->value('status') === 'released', 'Rejected request consumed quota.');
    fwrite(STDERR, "PASS budget rejection before provider, quota released\n");
    config(['ai_quota.budget_scope' => 'settlement', 'ai_quota.application_budget_usd' => 1]);
    $request = budgetRequest(['settlement' => 1]);
    $guard->handle($request, function () {
        $event = AiUsage::begin('element_edit', 'openai', config('openai.mockup_model'),
            ['input' => 'fixture', 'max_output_tokens' => 1024]);
        $response = new \Illuminate\Http\Client\Response(new \GuzzleHttp\Psr7\Response(200, [],
            json_encode(['usage' => ['input_tokens' => 100, 'output_tokens' => 20, 'total_tokens' => 120]])));
        AiUsage::finish($event, $response);
        $first = DB::table('ai_budget_accounts')->where('scope', 'settlement')->value('committed_microusd');
        AiUsage::finish($event, $response);
        budgetCheck(DB::table('ai_budget_accounts')->where('scope', 'settlement')->value('committed_microusd') === $first,
            'Repeated settlement changed the budget.');
        $blocked = false;
        try {
            AiUsage::begin('element_edit', 'openai', config('openai.mockup_model'),
                ['input' => 'retry', 'max_output_tokens' => 1024]);
        } catch (AiBudgetException $e) { $blocked = true; }
        budgetCheck($blocked, 'Unexpected edit retry was admitted.');
        return response()->json(['ok' => true]);
    }, 'element_edit');
    $request = budgetRequest(['timeout' => 1]);
    try {
        $guard->handle($request, fn () => AiUsage::capture('palette', 'cloudflare',
            config('cloudflare.workers_ai_model'), ['max_tokens' => 1024],
            fn () => throw new RuntimeException('fixture timeout')), 'palette');
    } catch (RuntimeException $e) { if ($e->getMessage() !== 'fixture timeout') throw $e; }
    $event = DB::table('ai_usage_events')->where('ai_request_id', $request->attributes->get('ai_request_id'))->first();
    budgetCheck($event && $event->status === 'unknown'
        && $event->budget_charged_microusd === $event->budget_reserved_microusd, 'Unknown response released budget.');
    fwrite(STDERR, "PASS settlement idempotency, retry cap, unknown response retention\n");
    config(['ai_quota.budget_scope' => 'breach-test']);
    $request = budgetRequest(['breach' => 1]);
    $guard->handle($request, function () {
        $event = AiUsage::begin('element_edit', 'openai', config('openai.mockup_model'),
            ['input' => 'fixture', 'max_output_tokens' => 1024]);
        $response = new \Illuminate\Http\Client\Response(new \GuzzleHttp\Psr7\Response(200, [],
            json_encode(['usage' => ['input_tokens' => 100000, 'output_tokens' => 20]])));
        AiUsage::finish($event, $response);
        budgetCheck((bool) DB::table('ai_budget_accounts')->where('scope', 'breach-test')->value('breached'), 'Overrun not flagged.');
        return response()->json(['ok' => true]);
    }, 'element_edit');
    $request = budgetRequest(['breach' => 2]);
    $guard->handle($request, function () {
        $blocked = false;
        try {
            AiUsage::begin('element_edit', 'openai', config('openai.mockup_model'),
                ['input' => 'fixture', 'max_output_tokens' => 1024]);
        } catch (AiBudgetException $e) { $blocked = true; }
        budgetCheck($blocked, 'Breached budget was not blocked.');
        return response()->json(['ok' => true]);
    }, 'element_edit');
    config(['ai_quota.budget_scope' => 'process-limit', 'ai_quota.request_cost_usd.element_edit' => 0.000001]);
    $request = budgetRequest(['process-limit' => 1]); $before = $calls;
    $guard->handle($request, function () use (&$calls) {
        $blocked = false;
        try {
            AiUsage::capture('element_edit', 'openai', config('openai.mockup_model'),
                ['input' => 'fixture', 'max_output_tokens' => 1024],
                function () use (&$calls) { $calls++; throw new RuntimeException('Unexpected provider call.'); });
        } catch (AiBudgetException $e) { $blocked = true; }
        budgetCheck($blocked, 'Per-process budget was not enforced.');
        return response()->json(['ok' => true]);
    }, 'element_edit');
    budgetCheck($calls === $before, 'Rejected request called provider.');
    fwrite(STDERR, "PASS overrun lockout and per-process rejection\n");
    $ids = [];
    for ($i = 0; $i < 8; $i++) {
        $id = (string) Str::uuid(); $ids[] = $id;
        DB::table('ai_requests')->insert(['id' => $id, 'user_id' => 'USR-TEST', 'client_key' => (string) Str::uuid(),
            'operation' => 'element_edit', 'payload_hash' => str_repeat('a', 64), 'status' => 'running',
            'max_provider_calls' => 1, 'expires_at' => now()->addHour(), 'created_at' => now(), 'updated_at' => now()]);
    }
    $processes = [];
    foreach ($ids as $id) {
        $proc = proc_open([PHP_BINARY, __FILE__, 'worker', $id], [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
        budgetCheck(is_resource($proc), 'Worker failed to start.'); $processes[] = [$proc, $pipes];
    }
    $results = [];
    foreach ($processes as [$proc, $pipes]) {
        $results[] = trim(stream_get_contents($pipes[1])); $err = stream_get_contents($pipes[2]);
        fclose($pipes[1]); fclose($pipes[2]); budgetCheck(proc_close($proc) === 0 && $err === '', 'Worker failed.');
    }
    $committed = (int) DB::table('ai_budget_accounts')->where('scope', 'race')->value('committed_microusd');
    budgetCheck(count(array_filter($results, fn ($r) => $r === 'accepted')) === 2
        && count(array_filter($results, fn ($r) => $r === 'denied')) === 6 && $committed <= 16000, 'Concurrent budget exceeded.');
    fwrite(STDERR, "PASS concurrent reservations: 2 accepted, 6 denied, $committed micro-USD committed\n");
} catch (Throwable $e) {
    // Do not print connection strings, credentials, SQL bindings, or provider payloads.
    fwrite(STDERR, 'FAIL '.get_class($e).' at line '.$e->getLine().': '.($e instanceof PDOException ? 'MySQL error' : $e->getMessage())."\n");
    exit(1);
}
