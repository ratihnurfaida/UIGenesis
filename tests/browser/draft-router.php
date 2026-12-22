<?php

// Local browser-test router. Never serve this file through the application web server.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$colorTest = getenv('COLOR_TEST_SIMULATION') === '1';
$imageTest = getenv('IMAGE_TEST_INTEGRATION') === '1';
if ($imageTest && preg_match('#^/__draft_test/images/(portrait|landscape|square)\.(png|jpg|webp)$#D', $path, $match)) {
    if (!getenv('DRAFT_BROWSER_TOKEN') || !hash_equals(getenv('DRAFT_BROWSER_TOKEN'), $_SERVER['HTTP_X_DRAFT_TEST_TOKEN'] ?? '')) {
        http_response_code(403); exit;
    }
    $asset = getenv('DRAFT_TEST_DIR').'/image-fixtures/'.$match[1].'.'.$match[2];
    if (!is_file($asset)) { http_response_code(404); exit; }
    header('Content-Type: '.(['png'=>'image/png','jpg'=>'image/jpeg','webp'=>'image/webp'][$match[2]]));
    readfile($asset); exit;
}
if ($imageTest && preg_match('#^/uploads/uigenesis/(USR-BROWSER-[a-f0-9]{12})/([a-f0-9-]+\.(?:png|jpe?g|webp))$#D', $path, $match)) {
    if ($match[1] !== getenv('DRAFT_BROWSER_USER')) { http_response_code(403); exit; }
    $asset = getenv('DRAFT_TEST_DIR').'/browser-storage/public/uploads/uigenesis/'.$match[1].'/'.$match[2];
    if (!is_file($asset)) { http_response_code(404); exit; }
    header('Content-Type: '.(['png'=>'image/png','jpg'=>'image/jpeg','jpeg'=>'image/jpeg','webp'=>'image/webp'][pathinfo($asset, PATHINFO_EXTENSION)]));
    readfile($asset); exit;
}
if ($imageTest && str_starts_with($path, '/uploads/')) { http_response_code(404); exit; }
if ($colorTest && str_starts_with($path, '/generated-ai/')) {
    $base = realpath(getenv('DRAFT_TEST_DIR').'/browser-storage/public');
    $asset = $base ? realpath($base.$path) : false;
    if (!$asset || !str_starts_with($asset, $base.DIRECTORY_SEPARATOR) || !is_file($asset)) {
        http_response_code(404); exit;
    }
    header('Content-Type: image/jpeg'); readfile($asset); exit;
}
$public = realpath(dirname(__DIR__, 2).'/public');
$file = realpath($public.$path);
if ($file && str_starts_with($file, $public.DIRECTORY_SEPARATOR) && is_file($file) && $path !== '/index.php') {
    return false;
}
if (!getenv('DRAFT_BROWSER_TOKEN') || !hash_equals(getenv('DRAFT_BROWSER_TOKEN'), $_SERVER['HTTP_X_DRAFT_TEST_TOKEN'] ?? '')
    || !(getenv('PAYMENT_TEST_SIMULATION') === '1' && preg_match('#^/subscription/payments(?:/SIM-[A-Z0-9]{26}(?:/(?:cancel|status))?)?$#D', $path)) && !($imageTest && $path === '/user-assets/images') && !($colorTest && $path === '/mockup-usage') && !preg_match($colorTest
        ? '#^/(?:|dashboard|login|logout|user-drafts(?:/\d+)?|projects(?:/PRJ-\d+(?:/export/(?:html|react|next|laravel))?)?|palettes|activity|ai/(?:palette|mockup)|__draft_test/(?:login|expire))$#D'
        : '#^/(?:|dashboard|subscription/checkout/pro|login|logout|user-drafts(?:/\d+)?|projects(?:/PRJ-\d+(?:/export/(?:html|react|next|laravel))?)?|palettes|activity|__draft_test/(?:login|expire))$#D', $path)) {
    http_response_code(403); exit;
}
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    $storage = getenv('DRAFT_TEST_DIR').'/browser-storage';
    app()->useStoragePath($storage);
    if ($colorTest) {
        app()->usePublicPath($storage.'/public');
        require __DIR__.'/color-provider-fake.php';
    }
    config([
        'app.debug' => false, 'session.driver' => 'file', 'session.files' => $storage.'/framework/sessions',
        'session.cookie' => 'uig_draft_browser_test', 'session.secure' => false,
        'view.compiled' => $storage.'/framework/views',
        'logging.default' => 'stderr', 'cache.default' => 'array',
    ]);
    Illuminate\Support\Facades\Route::middleware('web')->get('/__draft_test/login', function (Illuminate\Http\Request $request) {
        $id = getenv('SUBSCRIPTION_UI_TEST') === '1' && $request->query('account') === 'pro'
            ? getenv('DRAFT_BROWSER_PRO_USER') : getenv('DRAFT_BROWSER_USER');
        if (!is_string($id) || !preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)) {
            abort(403);
        }
        $user = Illuminate\Support\Facades\DB::table('users')->where('id', $id)->where('email', $id.'@example.invalid')->first();
        if (!$user) abort(403);
        $request->session()->regenerate();
        $request->session()->put('uig_user_id', $id);
        $request->session()->put('uig_user', ['name' => $user->username, 'email' => $user->email, 'plan' => 'Free']);
        return redirect('/dashboard#generator');
    });
    Illuminate\Support\Facades\Route::middleware('web')->post('/__draft_test/expire', function (Illuminate\Http\Request $request) {
        $request->session()->forget(['uig_user_id', 'uig_user']);
        return response()->json(['ok' => true]);
    });
    app()->handleRequest(Illuminate\Http\Request::capture());
} catch (Throwable $e) {
    http_response_code(500);
    echo 'Isolated browser test failed.';
}
