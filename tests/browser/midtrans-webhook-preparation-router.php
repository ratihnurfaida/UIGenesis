<?php
// Menyediakan rute khusus pengujian terisolasi.

// This router is for the loopback-only, isolated test server.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$port = (int) getenv('WEBHOOK_PREP_PORT');
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (getenv('WEBHOOK_PREP_SERVER') !== '1' || ($_SERVER['REMOTE_ADDR'] ?? '') !== '127.0.0.1' || $port < 1024) {
    http_response_code(403);
    exit;
}
$webhook = $method === 'POST' && $path === '/midtrans/sandbox/notification';
$localHost = ($_SERVER['HTTP_HOST'] ?? '') === '127.0.0.1:'.$port;
if (!$webhook && !$localHost) { http_response_code(403);
exit; }
$public = realpath(dirname(__DIR__, 2).'/public');
$asset = realpath($public.$path);
if ($method === 'GET' && str_starts_with($path, '/assets/') && $asset
    && str_starts_with($asset, $public.DIRECTORY_SEPARATOR) && is_file($asset)
    && preg_match('/\.(css|js|svg|png|jpg|jpeg|webp|woff2?)$/iD', $asset)) return false;
$token = getenv('WEBHOOK_PREP_TOKEN') ?: '';
$testPath = $token !== '' && preg_match('~^/__webhook_test/'.preg_quote($token, '~').'(?:/(qris|bca|bni|bri|gopay|shopeepay))?$~D', $path, $match);
$allowed = $webhook || ($method === 'GET' && ($testPath || $path === '/subscription/checkout/pro'
    || preg_match('~^/subscription/(?:midtrans/MID|midtrans-bank/MVA|midtrans-wallet/MEW)-[A-Z0-9]{26}(?:/status)?$~D', $path)
    || preg_match('~^/subscription/local-status/(?:qris|bank|wallet)/(?:MID|MVA|MEW)-[A-Z0-9]{26}$~D', $path)))
    || ($method === 'POST' && ($path === '/subscription/payments'
        || preg_match('~^/subscription/(?:midtrans/MID|midtrans-bank/MVA|midtrans-wallet/MEW)-[A-Z0-9]{26}/cancel$~D', $path)));
if (!$allowed || ($testPath && $method !== 'GET')) { http_response_code(403);
exit; }

require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';
require_once dirname(__DIR__).'/Support/WebhookTestNotificationUrl.php';
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    if (!app()->environment('testing')) throw new RuntimeException();
    $storage = getenv('DRAFT_TEST_DIR').'/webhook-prep-storage';
    app()->useStoragePath($storage);
    config(['app.debug' => false, 'app.url' => 'http://127.0.0.1:'.$port,
        'session.driver' => 'file', 'session.files' => $storage.'/framework/sessions',
        'session.cookie' => 'uig_webhook_test', 'session.secure' => false,
        'view.compiled' => $storage.'/framework/views', 'logging.default' => 'stderr',
        'midtrans.qris_enabled' => true, 'midtrans.bank_enabled' => true, 'midtrans.wallet_enabled' => true]);
    if (getenv('WEBHOOK_ALLOW_SANDBOX') === '1') {
        App\Support\MidtransSandboxConfig::coreApiBaseUrl(config('midtrans'));
        $notificationUrl = Tests\Support\WebhookTestNotificationUrl::validate(getenv('WEBHOOK_TEST_NOTIFICATION_URL') ?: null);
        Illuminate\Support\Facades\Http::swap(new Illuminate\Http\Client\Factory());
        Illuminate\Support\Facades\Http::globalRequestMiddleware(function ($request) use ($notificationUrl) {
            $uri = $request->getUri();
            $validPath = ($request->getMethod() === 'POST' && $uri->getPath() === '/v2/charge')
                || ($request->getMethod() === 'GET' && preg_match('~^/v2/(?:MID|MVA|MEW)-[A-Z0-9]{26}/status$~D', $uri->getPath()))
                || ($request->getMethod() === 'POST' && preg_match('~^/v2/(?:MID|MVA|MEW)-[A-Z0-9]{26}/cancel$~D', $uri->getPath()));
            if ($uri->getScheme() !== 'https' || $uri->getHost() !== 'api.sandbox.midtrans.com'
                || $uri->getPort() !== null || !$validPath) throw new RuntimeException('Outbound request blocked.');
            if ($request->getMethod() === 'POST' && $uri->getPath() === '/v2/charge') {
                return $request->withHeader('X-Override-Notification', $notificationUrl);
            }
            return $request;
        });
    }
    if ($testPath) {
        $accounts = json_decode(file_get_contents(getenv('DRAFT_TEST_DIR').'/webhook-test-accounts.json'), true, 512, JSON_THROW_ON_ERROR);
        $selected = $match[1] ?? null;
        Illuminate\Support\Facades\Route::middleware('web')->get($path, function (Illuminate\Http\Request $request) use ($accounts, $selected, $token) {
            if (!$selected) {
                $links = '';
                foreach (array_keys($accounts) as $name) {
                    $links .= '<li><a href="/__webhook_test/'.rawurlencode($token).'/'.rawurlencode($name).'">'.htmlspecialchars(strtoupper($name)).'</a></li>';
                }
                return response('<!doctype html><html lang="id"><meta charset="utf-8"><title>Uji webhook</title><h1>Akun pengujian webhook</h1><p>Pilih metode untuk membuka checkout akun uji.</p><ul>'.$links.'</ul></html>')
                    ->header('Cache-Control', 'private, no-store');
            }
            $user = Illuminate\Support\Facades\DB::table('users')->where('id', $accounts[$selected] ?? '')
                ->where('plan', 'free')->whereNotNull('email_verified_at')->first();
            abort_unless($user && preg_match('/^USR-WHP-[a-f0-9]{16}$/D', $user->id)
                && str_ends_with($user->email, '@example.invalid'), 404);
            $request->session()->regenerate();
            $request->session()->put(['uig_user_id' => $user->id,
                'uig_user' => ['name' => $user->username, 'email' => $user->email, 'plan' => 'Free']]);
            return redirect()->route('subscription.checkout.pro');
        });
    }
    $request = Illuminate\Http\Request::capture();
    $kernel = app(Illuminate\Contracts\Http\Kernel::class);
    $response = $kernel->handle($request);
    if ($webhook) {
        $reference = $request->input('order_id');
        $receipt = ['time' => now()->toIso8601String(), 'http_status' => $response->getStatusCode(),
            'reference_hash' => is_string($reference) && preg_match('/^(MID|MVA|MEW)-[A-Z0-9]{26}$/D', $reference)
                ? hash('sha256', $reference) : null];
        file_put_contents($storage.'/webhook-receipts.jsonl', json_encode($receipt).PHP_EOL, FILE_APPEND | LOCK_EX);
    }
    $response->send();
    $kernel->terminate($request, $response);
} catch (Throwable) {
    http_response_code(503);
    echo 'Lingkungan pengujian belum siap.';
}
