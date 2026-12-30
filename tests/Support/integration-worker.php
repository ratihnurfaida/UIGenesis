<?php

// Worker hanya menerima identitas server sementara dari proses PHPUnit induk.
use App\Support\AiBudgetException;
use App\Support\AiUsage;
use App\Support\MockupQuota;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Bootstrap\LoadConfiguration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

try {
    $input = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
    $s = $input['server']; $dir = realpath($s['directory']);
    if (!$dir || dirname($dir) !== realpath(sys_get_temp_dir()) || !preg_match('/^uig11b-[a-f0-9]{24}$/D', basename($dir))
        || !preg_match('/^uig11b_[a-f0-9]{24}$/D', $s['database'])
        || !preg_match('/^uig11b_[a-f0-9]{12}$/D', $s['username']) || $s['port'] === 3306 || $s['port'] < 1024
        || !preg_match('/^race_[a-f0-9]{12}$/D', $input['scope'])
        || !preg_match('/^[a-f0-9-]{36}$/D', $input['request']) || !in_array($input['mode'], ['quota', 'cost'], true)) {
        throw new RuntimeException('Identitas worker tidak valid.');
    }
    $root = dirname(__DIR__, 2);
    require $root.'/vendor/autoload.php';
    $app = require $root.'/bootstrap/app.php';
    $app->useStoragePath($dir.'/laravel');
    $app->afterBootstrapping(LoadConfiguration::class, static function ($app) use ($s) {
        $app['config']->set('database', ['default' => 'integration_test', 'connections' => ['integration_test' => [
            'driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $s['port'], 'database' => $s['database'],
            'username' => $s['username'], 'password' => $s['password'], 'charset' => 'utf8mb4',
            'collation' => 'utf8mb4_unicode_ci', 'prefix' => '', 'strict' => true,
        ]]]);
        $app['config']->set(['session.driver' => 'array', 'cache.default' => 'array', 'logging.default' => 'errorlog']);
    });
    putenv('APP_ENV=testing'); $_ENV['APP_ENV'] = $_SERVER['APP_ENV'] = 'testing';
    $app->make(Kernel::class)->bootstrap();
    $connection = DB::connection('integration_test');
    $guard = static function (PDO $pdo) use ($s, $dir) {
        $r = $pdo->query('SELECT DATABASE() db, @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
        if ($r['db'] !== $s['database'] || $r['account'] !== $s['username'].'@localhost'
            || (int) $r['port'] !== $s['port'] || realpath($r['dir']) !== realpath($dir.'/data')) {
            throw new RuntimeException('Koneksi worker tidak cocok.');
        }
    };
    $guard($connection->getPdo());
    foreach ($connection->getPdo()->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
        if (!str_starts_with($grant, 'GRANT USAGE ON *.* TO ')
            && !str_starts_with($grant, "GRANT ALL PRIVILEGES ON `{$s['database']}`.* TO ")) throw new RuntimeException('Hak worker terlalu luas.');
    }
    $connection->beforeExecuting(static function ($sql, $bindings, $c) use ($guard) {
        if (DB::getDefaultConnection() !== 'integration_test' || $c->getName() !== 'integration_test') throw new RuntimeException('Koneksi berubah.');
        $guard($c->getPdo());
    });
    Http::preventStrayRequests();
    Http::fake(fn () => throw new RuntimeException('HTTP eksternal dilarang.'));
    config(['ai_benchmark.openai_text' => ['model' => 'fixture-model', 'input' => 1, 'guard_input' => 1.25, 'output' => 5],
        'ai_quota.application_budget_usd' => 0.004, 'ai_quota.budget_scope' => $input['scope'],
        'ai_quota.request_cost_usd.element_edit' => 1]);
    $request = Request::create('/fixture', 'POST');
    $request->attributes->set('ai_request_id', $input['request']);
    $request->attributes->set('ai_operation', 'element_edit');
    app()->instance('request', $request);
    // Kedua worker menunggu sampai siap agar transaksi mulai berdekatan.
    $barrier = $dir.'/barrier_'.$input['scope'].'_'.$input['mode'].'_';
    if (file_put_contents($barrier.$input['request'], 'ready') === false) throw new RuntimeException('Barrier gagal.');
    $deadline = microtime(true) + 15;
    while (count(glob($barrier.'*') ?: []) < 2) {
        if (microtime(true) > $deadline) throw new RuntimeException('Worker pasangan tidak siap.');
        usleep(10000);
    }
    try {
        $allowed = DB::transaction(function () use ($input) {
            if ($input['mode'] === 'quota') $ok = (new MockupQuota())->reserve($input['user'], $input['request'])['allowed'];
            else { AiUsage::begin('element_edit', 'openai', 'fixture-model', ['max_output_tokens' => 10]); $ok = true; }
            usleep(250000);
            return $ok;
        }, 3);
        echo $allowed ? 'allowed' : 'denied';
    } catch (AiBudgetException) { echo 'denied'; }
} catch (Throwable) {
    // Jangan cetak kredensial atau payload worker ke output pengujian.
    fwrite(STDERR, 'Worker integrasi gagal.');
    exit(1);
}
