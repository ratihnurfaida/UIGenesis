<?php

// Exercise the authenticated HTTP pipeline in memory with a read-only database.
// The session is synthetic and is never persisted to the application's session store.
try {
    require dirname(__DIR__).'/vendor/autoload.php';
    $app = require dirname(__DIR__).'/bootstrap/app.php';
    $kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
    $kernel->bootstrap();
    config(['app.debug' => false, 'session.driver' => 'array', 'cache.default' => 'array']);
    $pdo = Illuminate\Support\Facades\DB::connection()->getPdo();
    $pdo->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
    $pdo->exec('START TRANSACTION READ ONLY');
    $id = $pdo->query('SELECT id FROM users WHERE email_verified_at IS NOT NULL ORDER BY id LIMIT 1')->fetchColumn();
    if (!$id) throw new RuntimeException('No verified account for dashboard smoke test');
    $session = $app['session']->driver('array');
    $session->start();
    $session->put('uig_user_id', $id);
    $session->put('uig_user', ['name' => 'Release smoke test', 'email' => 'smoke@example.invalid', 'plan' => 'free']);
    $session->save();
    $cookieName = config('session.cookie');
    $encrypter = $app['encrypter'];
    $cookie = $encrypter->encrypt(Illuminate\Cookie\CookieValuePrefix::create($cookieName, $encrypter->getKey()).$session->getId(), false);
    $request = Illuminate\Http\Request::create('http://127.0.0.1/dashboard', 'GET', [], [$cookieName => $cookie]);
    $response = $kernel->handle($request);
    $ok = $response->getStatusCode() === 200 && str_contains($response->getContent(), 'Proyek Saya')
        && str_contains($response->getContent(), 'id="sidebar"');
    $pdo->rollBack();
    echo json_encode(['authenticated_dashboard' => $ok, 'status' => $response->getStatusCode()]);
    exit($ok ? 0 : 1);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    echo json_encode(['authenticated_dashboard' => false, 'failed' => true]);
    exit(1);
}
