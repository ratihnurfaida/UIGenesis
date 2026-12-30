<?php
// Menyediakan rute khusus pengujian terisolasi.

// Dedicated loopback-only router; never use with the main application server.
if (getenv('PAYMENT_BROWSER_TEST') !== '1' || ($_SERVER['REMOTE_ADDR'] ?? '') !== '127.0.0.1') {
    http_response_code(403);
    exit;
}
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$public = realpath(dirname(__DIR__, 2).'/public');
$asset = realpath($public.$path);
if (str_starts_with($path, '/assets/') && $asset && str_starts_with($asset, $public.DIRECTORY_SEPARATOR)
    && is_file($asset) && preg_match('/\.(?:css|js|svg|png|jpg|webp|woff2?)$/iD', $asset)) return false;
$token = getenv('PAYMENT_BROWSER_TOKEN') ?: '';
$login = $token !== '' && preg_match('~^/__payment_test/'.preg_quote($token, '~').'/([a-z]+)$~D', $path, $match);
$method = $_SERVER['REQUEST_METHOD'];
$allowed = ($method === 'GET' && ($login || $path === '/subscription/checkout/pro'
    || preg_match('~^/subscription/midtrans(?:-bank|-wallet)?/(?:MID|MVA|MEW)-[A-Z0-9]{26}(?:/status)?$~D', $path)))
    || ($method === 'POST' && ($path === '/subscription/payments'
        || preg_match('~^/subscription/midtrans(?:-bank|-wallet)?/(?:MID|MVA|MEW)-[A-Z0-9]{26}/cancel$~D', $path)));
if (!$allowed) { http_response_code(403);
exit; }
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    if (!app()->environment('testing')) throw new RuntimeException();
    $storage = getenv('DRAFT_TEST_DIR').'/browser-storage';
    app()->useStoragePath($storage);
    config(['app.debug' => false, 'app.url' => getenv('PAYMENT_BROWSER_URL'),
        'session.driver' => 'file', 'session.files' => $storage.'/framework/sessions',
        'session.cookie' => 'uig_payment_test', 'session.secure' => false,
        'view.compiled' => $storage.'/framework/views', 'logging.default' => 'stderr',
        'midtrans.qris_enabled' => true, 'midtrans.bank_enabled' => true, 'midtrans.wallet_enabled' => true]);
    if (getenv('PAYMENT_BROWSER_LIVE') === '1') {
        require_once dirname(__DIR__).'/Support/LiveMidtransSandbox.php';
        Tests\Support\LiveMidtransSandbox::enable();
    }
    if ($login) {
        $fixture = json_decode(file_get_contents(getenv('DRAFT_TEST_DIR').'/payment-test-accounts.json'), true, 512, JSON_THROW_ON_ERROR);
        $id = $fixture[$match[1]] ?? null;
        if (!$id || !preg_match('/^USR-PAYTEST-[a-f0-9]{12}$/D', $id)) { http_response_code(404);
        exit; }
        Illuminate\Support\Facades\Route::middleware('web')->get($path, function (Illuminate\Http\Request $request) use ($id) {
            $user = Illuminate\Support\Facades\DB::table('users')->where('id', $id)->where('email', $id.'@example.invalid')->first();
            abort_unless($user, 404);
            $request->session()->regenerate();
            $request->session()->put('uig_user_id', $id);
            $request->session()->put('uig_user', ['name' => $user->username,
                'email' => $user->email,
                'plan' => 'Free']);
            return redirect()->route('subscription.checkout.pro');
        });
    }
    app()->handleRequest(Illuminate\Http\Request::capture());
} catch (Throwable) {
    http_response_code(500);
    echo 'Pengujian pembayaran terisolasi belum tersedia.';
}
