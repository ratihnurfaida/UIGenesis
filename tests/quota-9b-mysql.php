<?php

require dirname(__DIR__).'/vendor/autoload.php';

use App\Support\AiCostGuard;
use App\Support\AiFeatureLimits;
use App\Support\AiUsage;
use App\Support\MockupQuota;
use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use App\Http\Middleware\GuardAiRequest;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

function check9b(bool $ok, string $message): void {
    if (!$ok) throw new RuntimeException($message);
}
function identity9b(PDO $pdo, string $dir, int $port, string $db, string $account): void {
    $r = $pdo->query('SELECT DATABASE() db, @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
    check9b($r['db'] === $db && $r['account'] === $account && (int) $r['port'] === $port
        && realpath($r['dir']) === realpath($dir.'/data'), 'Database identity mismatch.');
}
function boot9b(string $dir, int $port): void {
    $db = getenv('QUOTA_TEST_DB') ?: ''; $user = getenv('QUOTA_TEST_USER') ?: '';
    $password = getenv('QUOTA_TEST_PASSWORD') ?: '';
    check9b((bool) preg_match('/^uigquota9b[a-f0-9]{12}$/D', $db)
        && (bool) preg_match('/^uq9b[a-f0-9]{12}$/D', $user) && strlen($password) >= 32, 'Invalid test credentials.');
    $app = require dirname(__DIR__).'/bootstrap/app.php';
    $app->make(Kernel::class)->bootstrap();
    $main = config('database.connections.'.config('database.default').'.database');
    check9b(is_string($main) && $main !== $db, 'Invalid database separation.');
    $app->detectEnvironment(fn () => 'testing');
    config(['database.default' => 'quota_test', 'database.connections' => ['quota_test' => [
        'driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $port, 'database' => $db,
        'username' => $user, 'password' => $password, 'charset' => 'utf8mb4', 'collation' => 'utf8mb4_unicode_ci',
        'prefix' => '', 'strict' => true,
    ]], 'session.driver' => 'array', 'cache.default' => 'array']);
    $connection = DB::connection('quota_test'); $pdo = $connection->getPdo();
    $guard = fn (PDO $p) => identity9b($p, $dir, $port, $db, $user.'@localhost');
    $guard($pdo);
    foreach ($pdo->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
        check9b(str_starts_with($grant, 'GRANT USAGE ON *.* TO ')
            || str_starts_with($grant, "GRANT ALL PRIVILEGES ON \x60$db\x60.* TO "), 'Unexpected test privileges.');
    }
    $denied = false;
    try { $pdo->query("SELECT 1 FROM \x60".str_replace("\x60", "\x60\x60", $main)."\x60.users LIMIT 0"); }
    catch (PDOException $e) { $denied = in_array((int) ($e->errorInfo[1] ?? 0), [1044, 1142], true); }
    check9b($denied, 'Main database denial not established.');
    $connection->beforeExecuting(function ($sql, $bindings, $c) use ($guard) {
        check9b(DB::getDefaultConnection() === 'quota_test' && $c->getName() === 'quota_test', 'Connection changed.');
        $guard($c->getPdo());
    });
    Http::preventStrayRequests();
    Http::fake(fn () => throw new RuntimeException('External HTTP forbidden.'));
}
function user9b(string $id, int $used): object {
    DB::table('users')->insert(['id' => $id, 'plan' => 'free', 'email_verified_at' => now(), 'mockups_used' => $used]);
    return DB::table('users')->where('id', $id)->first();
}
function uuid9b(): string { return (string) Str::uuid(); }
function quotaRequest9b(string $user): string {
    $id = uuid9b();
    DB::table('ai_requests')->insert(['id' => $id, 'user_id' => $user, 'client_key' => uuid9b(),
        'operation' => 'mockup', 'payload_hash' => str_repeat('a', 64), 'active_key' => null,
        'status' => 'running', 'expires_at' => now()->addHour(), 'created_at' => now(), 'updated_at' => now()]);
    return $id;
}
function request9b(string $user, string $key, string $body): Request {
    $request = Request::create('/ai/test', 'POST', [], [], [], [
        'CONTENT_TYPE' => 'application/json', 'HTTP_X_AI_REQUEST_ID' => $key,
    ], $body);
    $session = new Store('quota-test', new ArraySessionHandler(120));
    $session->start(); $session->put('uig_user_id', $user); $request->setLaravelSession($session);
    app()->instance('request', $request);
    return $request;
}

try {
    $dir = realpath(getenv('QUOTA_TEST_INSTANCE') ?: '');
    $base = realpath(dirname(__DIR__).'/storage/app/private');
    check9b($dir && dirname($dir) === $base && preg_match('/^draft-backend-test-[a-f0-9]{32}$/D', basename($dir)), 'Invalid instance.');
    $port = (int) (json_decode(file_get_contents($dir.'/instance.json'), true, 512, JSON_THROW_ON_ERROR)['port'] ?? 0);
    check9b($port >= 1024 && $port !== 3306, 'Invalid instance port.');
    if (($argv[1] ?? '') === 'feature-worker') {
        boot9b($dir, $port);
        config(['plans.free.daily.element_edit' => 1, 'ai_quota.request_cost_usd.element_edit' => 1]);
        $response = (new GuardAiRequest)->handle(request9b('feature-race', uuid9b(), json_encode(['key' => uuid9b()])),
            function () { usleep(250000); return response()->json(['ok' => true]); }, 'element_edit');
        echo $response->getStatusCode()."\n";
        exit(0);
    }
    if (($argv[1] ?? '') === 'worker') {
        boot9b($dir, $port);
        $q = app(MockupQuota::class);
        $result = DB::transaction(function () use ($q) {
            $r = $q->reserve('race', quotaRequest9b('race')); usleep(250000); return $r['allowed'] ?? false;
        }, 3);
        echo $result ? "allowed\n" : "denied\n";
        exit(0);
    }
    if (($argv[1] ?? '') === 'resolve') {
        boot9b($dir, $port);
        check9b((bool) preg_match('/^SIM-[A-Z0-9]{26}$/D', $argv[2] ?? ''), 'Invalid fixture order.');
        app(SimulatedPayments::class)->resolve($argv[2], 'success');
        echo "resolved\n";
        exit(0);
    }
    $root = getenv('QUOTA_TEST_ROOT') ?: '';
    check9b($root !== '', 'Explicit test server credentials required.');
    $admin = new PDO("mysql:host=127.0.0.1;port=$port;dbname=mysql;charset=utf8mb4", 'root', $root,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    identity9b($admin, $dir, $port, 'mysql', 'root@localhost');
    $suffix = bin2hex(random_bytes(6)); $db = 'uigquota9b'.$suffix; $user = 'uq9b'.$suffix;
    $password = bin2hex(random_bytes(32)); $createdDb = false; $createdUser = false;
    try {
        $admin->exec("CREATE DATABASE \x60$db\x60 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"); $createdDb = true;
        $admin->exec("CREATE USER '$user'@'localhost' IDENTIFIED BY ".$admin->quote($password)); $createdUser = true;
        $admin->exec("GRANT ALL PRIVILEGES ON \x60$db\x60.* TO '$user'@'localhost'");
        putenv("QUOTA_TEST_DB=$db"); putenv("QUOTA_TEST_USER=$user"); putenv("QUOTA_TEST_PASSWORD=$password");
        putenv('QUOTA_TEST_ROOT');
        boot9b($dir, $port);
        $ddl = [
            "CREATE TABLE users (id varchar(64) primary key, plan varchar(20), email_verified_at datetime null, mockups_used int not null default 0) ENGINE=InnoDB",
            "CREATE TABLE plans (id varchar(64) primary key, code varchar(20), price decimal(12,2), is_active boolean) ENGINE=InnoDB",
            "CREATE TABLE subscriptions (id varchar(64) primary key, user_id varchar(64), plan_id varchar(64), simulated_payment_reference varchar(64) unique null, midtrans_qris_reference varchar(64) unique null, midtrans_bank_reference varchar(64) unique null, midtrans_wallet_reference varchar(64) unique null, status varchar(20), starts_at datetime, ends_at datetime, created_at datetime, updated_at datetime) ENGINE=InnoDB",
            "CREATE TABLE id_sequences (prefix varchar(8) primary key, next_value int) ENGINE=InnoDB",
            "CREATE TABLE generation_runs (id varchar(64) primary key, user_id varchar(64), generation_type varchar(20), consumes_quota boolean, status varchar(20), started_at datetime null, created_at datetime) ENGINE=InnoDB",
            "CREATE TABLE simulated_payment_orders (reference varchar(64) primary key, user_id varchar(64), request_id varchar(64) unique, plan_code varchar(20), amount int, duration_days int, billing_name varchar(100), billing_email varchar(100), method varchar(30), provider varchar(30) null, status varchar(20), expires_at datetime, resolved_at datetime null, created_at datetime, updated_at datetime) ENGINE=InnoDB",
        ];
        foreach ($ddl as $sql) DB::statement($sql);
        foreach (['midtrans_qris_orders', 'midtrans_bank_orders', 'midtrans_wallet_orders'] as $table) {
            DB::statement("CREATE TABLE $table (reference varchar(64) primary key, user_id varchar(64), amount int, currency char(3), status varchar(20), expires_at datetime) ENGINE=InnoDB");
        }
        foreach (['2026_12_23_000000_create_ai_request_usage_tables', '2026_12_23_000001_add_measurement_fields_to_ai_usage_events'] as $migration) {
            (require dirname(__DIR__).'/database/migrations/'.$migration.'.php')->up();
        }
        DB::table('plans')->insert(['id' => 'PLN-000001', 'code' => 'pro', 'price' => 49000, 'is_active' => true]);
        DB::table('id_sequences')->insert(['prefix' => 'SUB', 'next_value' => 0]);
        $historic = user9b('historic', 3);
        DB::table('subscriptions')->insert(['id' => 'historical', 'user_id' => 'historic', 'plan_id' => 'PLN-000001',
            'simulated_payment_reference' => 'old-order', 'status' => 'expired', 'starts_at' => now()->subDays(40),
            'ends_at' => now()->subDays(10), 'created_at' => now()->subDays(40), 'updated_at' => now()->subDays(10)]);
        DB::table('generation_runs')->insert(['id' => 'old-run', 'user_id' => 'historic', 'generation_type' => 'mockup',
            'consumes_quota' => true, 'status' => 'completed', 'started_at' => now()->subDays(20), 'created_at' => now()->subDays(20)]);
        (require dirname(__DIR__).'/database/migrations/2026_12_23_000002_create_mockup_quota_reservations.php')->up();
        $q = app(MockupQuota::class);
        check9b($q->snapshot($historic)['remaining'] === 3
            && (int) DB::table('users')->where('id', 'historic')->value('mockups_used') === 3
            && DB::table('generation_runs')->where('id', 'old-run')->exists(), 'Legacy usage backfill.');
        $fresh = user9b('fresh', 0); $legacy = user9b('legacy', 3);
        check9b($q->snapshot($fresh)['remaining'] === 5 && $q->snapshot($legacy)['remaining'] === 2, 'Free/legacy balance.');
        $r = quotaRequest9b('legacy'); check9b($q->reserve('legacy', $r)['allowed'], 'Reserve free.');
        check9b($q->finish('legacy', $r, false)['remaining'] === 2, 'Failed request charged.');
        $r = quotaRequest9b('legacy'); $q->reserve('legacy', $r); $q->finish('legacy', $r, true); $q->finish('legacy', $r, true);
        check9b($q->snapshot(DB::table('users')->where('id', 'legacy')->first())['remaining'] === 1, 'Duplicate free charge.');
        $payments = app(SimulatedPayments::class);
        $order = $payments->create('legacy', ['request_id' => uuid9b(), 'payment_method' => 'qris',
            'billing_name' => 'Test', 'billing_email' => 'test@example.invalid']);
        $payments->resolve($order->reference, 'success'); $payments->resolve($order->reference, 'success');
        $legacy = DB::table('users')->where('id', 'legacy')->first();
        check9b($q->snapshot($legacy)['remaining'] === 15 && DB::table('subscriptions')->where('user_id', 'legacy')->count() === 1, 'Upgrade/idempotency.');
        for ($i = 0; $i < 15; $i++) {
            $r = quotaRequest9b('legacy'); check9b($q->reserve('legacy', $r)['allowed'], 'Pro reserve.'); $q->finish('legacy', $r, true);
        }
        check9b(!$q->reserve('legacy', quotaRequest9b('legacy'))['allowed'], 'Pro exhaustion.');
        DB::table('subscriptions')->where('user_id', 'legacy')->update(['ends_at' => now()->subSecond()]);
        check9b($q->snapshot($legacy)['remaining'] === 1 && (int) $legacy->mockups_used === 4, 'Expiry changed free balance.');
        $order = $payments->create('legacy', ['request_id' => uuid9b(), 'payment_method' => 'qris',
            'billing_name' => 'Test', 'billing_email' => 'test@example.invalid']);
        $payments->resolve($order->reference, 'success');
        check9b($q->snapshot($legacy)['remaining'] === 15 && DB::table('subscriptions')->where('user_id', 'legacy')->count() === 2, 'Repurchase balance.');
        user9b('payrace', 0);
        $order = $payments->create('payrace', ['request_id' => uuid9b(), 'payment_method' => 'qris',
            'billing_name' => 'Test', 'billing_email' => 'test@example.invalid']);
        $processes = [];
        for ($i = 0; $i < 2; $i++) {
            $pipes = []; $proc = proc_open([PHP_BINARY, __FILE__, 'resolve', $order->reference],
                [1 => ['pipe','w'], 2 => ['pipe','w']], $pipes);
            check9b(is_resource($proc), 'Payment worker could not start.'); $processes[] = [$proc, $pipes];
        }
        foreach ($processes as [$proc, $pipes]) {
            $out = trim(stream_get_contents($pipes[1])); $err = stream_get_contents($pipes[2]);
            fclose($pipes[1]); fclose($pipes[2]); check9b(proc_close($proc) === 0 && $out === 'resolved' && $err === '', 'Payment worker failed.');
        }
        check9b(DB::table('subscriptions')->where('user_id', 'payrace')->count() === 1, 'Concurrent activation duplicated.');
        config(['midtrans.is_production' => false, 'midtrans.core_api_base_url' => 'https://api.sandbox.midtrans.com']);
        foreach (['qris', 'bank', 'wallet'] as $method) {
            $uid = 'sandbox-'.$method; $ref = 'fixture-'.$method; user9b($uid, 2);
            $table = 'midtrans_'.$method.'_orders'; $column = 'midtrans_'.$method.'_reference';
            $order = (object) ['reference' => $ref, 'user_id' => $uid];
            DB::table($table)->insert(['reference' => $ref, 'user_id' => $uid, 'amount' => 49000,
                'currency' => 'IDR', 'status' => 'pending', 'expires_at' => now()->addHour()]);
            DB::transaction(fn () => app(SimulatedSubscriptions::class)->activateSandboxOrder($order, $column));
            $blocked = false;
            try { DB::transaction(fn () => app(SimulatedSubscriptions::class)->activateSandboxOrder($order, $column)); }
            catch (RuntimeException $e) { $blocked = true; }
            check9b($blocked && $q->snapshot(DB::table('users')->where('id', $uid)->first())['remaining'] === 15
                && DB::table('subscriptions')->where($column, $ref)->count() === 1, 'Sandbox activation duplicated.');
        }
        user9b('race', 4); $processes = [];
        for ($i = 0; $i < 2; $i++) {
            $pipes = []; $proc = proc_open([PHP_BINARY, __FILE__, 'worker'], [1 => ['pipe','w'], 2 => ['pipe','w']], $pipes);
            check9b(is_resource($proc), 'Worker could not start.'); $processes[] = [$proc, $pipes];
        }
        $results = [];
        foreach ($processes as [$proc, $pipes]) {
            $results[] = trim(stream_get_contents($pipes[1])); $err = stream_get_contents($pipes[2]);
            fclose($pipes[1]); fclose($pipes[2]); check9b(proc_close($proc) === 0 && $err === '', 'Worker failed.');
        }
        sort($results); check9b($results === ['allowed', 'denied'], 'Concurrent reservation exceeded quota.');
        user9b('abandoned', 4);
        $old = quotaRequest9b('abandoned'); $q->reserve('abandoned', $old);
        DB::table('ai_requests')->where('id', $old)->update(['expires_at' => now()->subSecond()]);
        check9b($q->reserve('abandoned', quotaRequest9b('abandoned'))['allowed'], 'Expired reservation not released.');
        $blocked = false;
        try { $q->finish('abandoned', $old, true); } catch (RuntimeException $e) { $blocked = true; }
        check9b($blocked, 'Expired reservation consumed.');
        config(['plans.free.daily.element_edit' => 10, 'ai_quota.request_cost_usd.element_edit' => null]);
        check9b(!AiFeatureLimits::reached('fresh', 'element_edit') && AiCostGuard::cap('element_edit') === null, 'Default feature policy.');
        config(['plans.free.daily.element_edit' => 1, 'ai_quota.request_cost_usd.element_edit' => 1]);
        $id = uuid9b();
        DB::table('ai_requests')->insert(['id' => $id, 'user_id' => 'fresh', 'client_key' => uuid9b(),
            'operation' => 'element_edit', 'payload_hash' => str_repeat('a', 64), 'active_key' => null,
            'status' => 'running', 'expires_at' => now()->addHour(), 'created_at' => now(), 'updated_at' => now()]);
        check9b(AiFeatureLimits::reached('fresh', 'element_edit'), 'Feature limit not enforced.');
        request()->attributes->set('ai_request_id', $id); request()->attributes->set('ai_operation', 'element_edit');
        $event = AiUsage::begin('element_edit', 'openai', config('ai_benchmark.openai_text.model'));
        AiUsage::finish($event, null);
        check9b((int) DB::table('users')->where('id', 'fresh')->value('mockups_used') === 0, 'Editing charged mockups.');
        config(['ai_quota.request_cost_usd.element_edit' => 0.000001]);
        $blocked = false;
        try { AiUsage::begin('element_edit', 'openai', config('ai_benchmark.openai_text.model')); }
        catch (RuntimeException $e) { $blocked = true; }
        check9b($blocked, 'Cost cap not enforced.');
        $guard = new GuardAiRequest;
        config(['ai_quota.request_cost_usd.mockup' => 1, 'ai_quota.request_cost_usd.element_edit' => 1]);
        $limited = $guard->handle(request9b('fresh', uuid9b(), '{"edit":1}'),
            fn () => throw new RuntimeException('Limited action executed.'), 'element_edit');
        check9b($limited->getStatusCode() === 429, 'Daily limit admission.');
        $key = uuid9b();
        $failure = $guard->handle(request9b('fresh', $key, '{"mockup":1}'), function () use ($q) {
            $id = request()->attributes->get('ai_request_id');
            check9b($q->reserve('fresh', $id)['allowed'], 'Guard reservation.');
            $q->finish('fresh', $id, false);
            return response()->json(['message' => 'Fixture failure'], 500);
        }, 'mockup');
        check9b($failure->getStatusCode() === 500
            && $q->snapshot(DB::table('users')->where('id', 'fresh')->first())['remaining'] === 5, 'Failed action charged.');
        $retry = $guard->handle(request9b('fresh', $key, '{"mockup":1}'),
            fn () => throw new RuntimeException('Duplicate executed.'), 'mockup');
        check9b($retry->getStatusCode() === 409, 'Duplicate action admitted.');
        config(['plans.free.daily.element_edit' => 10]);
        $calls = 0;
        Http::swap(new Illuminate\Http\Client\Factory());
        Http::preventStrayRequests();
        Http::fake(function ($request) use (&$calls) {
            check9b($request->url() === 'https://fixture.invalid', 'Unexpected HTTP destination.');
            $calls++;
            return Http::response(['usage' => ['input_tokens' => 100, 'output_tokens' => 20, 'total_tokens' => 120]], 200);
        });
        $result = $guard->handle(request9b('fresh', uuid9b(), '{"edit":2}'), function () {
            AiUsage::capture('element_edit', 'openai', config('ai_benchmark.openai_text.model'),
                fn () => Http::post('https://fixture.invalid'));
            return response()->json(['ok' => true]);
        }, 'element_edit');
        check9b($result->getStatusCode() === 200 && $calls === 1
            && (int) DB::table('users')->where('id', 'fresh')->value('mockups_used') === 0, 'Mock editing charged quota.');
        (static function () use ($q): void { require __DIR__.'/plan-9b5-cases.php'; })();
        echo "PASS: free, legacy, failure, idempotency, upgrade, expiry, repurchase, concurrency, feature limits and cost guard.\n";
    } finally {
        identity9b($admin, $dir, $port, 'mysql', 'root@localhost');
        if ($createdDb) $admin->exec("DROP DATABASE \x60$db\x60");
        if ($createdUser) $admin->exec("DROP USER '$user'@'localhost'");
    }
} catch (Throwable $e) {
    fwrite(STDERR, 'Quota test failed: '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine().' — '.$e->getMessage()."\n");
    exit(1);
}
