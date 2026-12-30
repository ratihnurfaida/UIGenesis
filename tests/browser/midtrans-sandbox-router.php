<?php
// Menyediakan rute khusus pengujian terisolasi.

// Loopback-only test application. This router must never be used as a public server.
if (getenv('MIDTRANS_LIVE_SANDBOX_TEST') !== '1'
    || ($_SERVER['REMOTE_ADDR'] ?? '') !== '127.0.0.1') {
    http_response_code(403);
    exit;
}
header('Referrer-Policy: no-referrer');
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$public = realpath(dirname(__DIR__, 2).'/public');
$asset = realpath($public.$path);
if (str_starts_with($path, '/assets/') && $asset && str_starts_with($asset, $public.DIRECTORY_SEPARATOR)
    && is_file($asset) && preg_match('/\.(?:css|js|svg|png|jpg|jpeg|webp|woff2?)$/iD', $asset)) {
    return false;
}
$login = '/__midtrans_test/'.(getenv('MIDTRANS_TEST_LOGIN_TOKEN') ?: '');
$method = $_SERVER['REQUEST_METHOD'];
$allowed = ($method === 'GET' && ($path === $login || $path === '/subscription/checkout/pro'
    || $path === '/dashboard' || preg_match('~^/subscription/midtrans/MID-[A-Z0-9]{26}(?:/status)?$~D', $path)))
    || ($method === 'POST' && (($path === '/subscription/payments' && ($_POST['payment_method'] ?? '') === 'midtrans_qris')
        || preg_match('~^/subscription/midtrans/MID-[A-Z0-9]{26}/cancel$~D', $path)));
if (!$allowed) { http_response_code(403);
exit; }

require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';
require_once dirname(__DIR__).'/Support/LiveMidtransSandbox.php';
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    Tests\Support\LiveMidtransSandbox::enable();
    $storage = getenv('DRAFT_TEST_DIR').'/browser-storage';
    app()->useStoragePath($storage);
    config(['app.debug' => false, 'app.url' => getenv('MIDTRANS_TEST_URL'),
        'session.driver' => 'file', 'session.files' => $storage.'/framework/sessions',
        'session.cookie' => 'uig_midtrans_test', 'session.secure' => false,
        'view.compiled' => $storage.'/framework/views', 'logging.default' => 'stderr']);
    Illuminate\Support\Facades\Route::middleware('web')->get($login, function (Illuminate\Http\Request $request) {
        $fixture = json_decode(file_get_contents(getenv('DRAFT_TEST_DIR').'/midtrans-live-fixture.json'), true, 512, JSON_THROW_ON_ERROR);
        $user = Illuminate\Support\Facades\DB::table('users')->where('id', $fixture['user'])
            ->where('email', $fixture['user'].'@example.invalid')->first();
        abort_unless($user, 404);
        $request->session()->regenerate();
        $request->session()->put('uig_user_id', $user->id);
        $request->session()->put('uig_user', ['name' => $user->username,
            'email' => $user->email,
            'plan' => 'Free']);
        return redirect()->route('subscription.midtrans.show', ['reference' => $fixture['reference']]);
    });
    app()->handleRequest(Illuminate\Http\Request::capture());
} catch (Throwable) {
    http_response_code(500);
    echo 'Pengujian Sandbox belum tersedia.';
}
