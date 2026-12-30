<?php
// Menyediakan rute khusus pengujian terisolasi.

if (getenv('MANAGEMENT_BROWSER_TEST') !== '1' || ($_SERVER['REMOTE_ADDR'] ?? '') !== '127.0.0.1') {
    http_response_code(403);
    exit;
}
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$public = realpath(dirname(__DIR__, 2).'/public');
$asset = realpath($public.$path);
if (str_starts_with($path, '/assets/') && $asset && str_starts_with($asset, $public.DIRECTORY_SEPARATOR)
    && is_file($asset) && preg_match('/\.(?:css|js|svg|png|jpg|woff2?)$/iD', $asset)) return false;
$token = getenv('MANAGEMENT_BROWSER_TOKEN') ?: '';
$login = $token !== '' && preg_match('~^/__management_test/'.preg_quote($token, '~').'/(free|active|expired|oneday|boundary)$~D', $path, $match);
if ($_SERVER['REQUEST_METHOD'] !== 'GET' || !($login || in_array($path, ['/subscription', '/dashboard'], true)
    || preg_match('~^/subscription/(?:payments/SIM|midtrans/MID|midtrans-bank/MVA|midtrans-wallet/MEW)-[A-Z0-9]{26}$~D', $path)
    || preg_match('~^/subscription/local-status/(?:local|qris|bank|wallet)/[A-Z0-9-]{1,40}$~D', $path)
    || preg_match('~^/subscription/history/(?:local|qris|bank|wallet)/[A-Z0-9-]{1,40}$~D', $path))) {
    http_response_code(403);
    exit;
}
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    if (!app()->environment('testing')) throw new RuntimeException();
    $storage = getenv('DRAFT_TEST_DIR').'/browser-storage';
    app()->useStoragePath($storage);
    config(['app.debug' => false, 'app.url' => getenv('MANAGEMENT_BROWSER_URL'), 'session.driver' => 'file',
        'session.files' => $storage.'/framework/sessions',
        'session.cookie' => 'uig_management_test',
        'session.secure' => false,
        'view.compiled' => $storage.'/framework/views', 'logging.default' => 'stderr',
        'midtrans.server_key' => 'fake-server-key', 'midtrans.signature_secret_key' => 'fake-signature-key',
        'midtrans.is_production' => false,
        'midtrans.qris_enabled' => true,
        'midtrans.bank_enabled' => true,
        'midtrans.wallet_enabled' => true]);
    if ($login) {
        $fixtures = json_decode(file_get_contents(getenv('DRAFT_TEST_DIR').'/subscription-management-fixtures.json'), true, 512, JSON_THROW_ON_ERROR);
        $id = $fixtures[$match[1]] ?? '';
        if (!preg_match('/^USR-MGMT-[a-f0-9]{12}$/D', $id)) throw new RuntimeException();
        Illuminate\Support\Facades\Route::middleware('web')->get($path, function (Illuminate\Http\Request $request) use ($id) {
            $user = Illuminate\Support\Facades\DB::table('users')->where('id', $id)->where('email', $id.'@example.invalid')->first();
            abort_unless($user, 404);
            $request->session()->regenerate(); $request->session()->put('uig_user_id', $id);
            $request->session()->put('uig_user', ['name' => $user->username,
                'email' => $user->email,
                'plan' => 'Free']);
            return redirect()->route('subscription.manage');
        });
    }
    app()->handleRequest(Illuminate\Http\Request::capture());
} catch (Throwable) { http_response_code(500);
echo 'Pengujian terisolasi belum tersedia.'; }
