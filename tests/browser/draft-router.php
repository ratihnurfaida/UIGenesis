<?php

// Local browser-test router. Never serve this file through the application web server.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$public = realpath(dirname(__DIR__, 2).'/public');
$file = realpath($public.$path);
if ($file && str_starts_with($file, $public.DIRECTORY_SEPARATOR) && is_file($file) && $path !== '/index.php') {
    return false;
}
if (!getenv('DRAFT_BROWSER_TOKEN') || !hash_equals(getenv('DRAFT_BROWSER_TOKEN'), $_SERVER['HTTP_X_DRAFT_TEST_TOKEN'] ?? '')
    || !preg_match('#^/(?:|dashboard|login|logout|user-drafts(?:/\d+)?|projects(?:/PRJ-\d+(?:/export/(?:html|react|next|laravel))?)?|palettes|activity|__draft_test/(?:login|expire))$#D', $path)) {
    http_response_code(403); exit;
}
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    $storage = getenv('DRAFT_TEST_DIR').'/browser-storage';
    app()->useStoragePath($storage);
    config([
        'app.debug' => false, 'session.driver' => 'file', 'session.files' => $storage.'/framework/sessions',
        'session.cookie' => 'uig_draft_browser_test', 'session.secure' => false,
        'view.compiled' => $storage.'/framework/views',
        'logging.default' => 'stderr', 'cache.default' => 'array',
    ]);
    Illuminate\Support\Facades\Route::middleware('web')->get('/__draft_test/login', function (Illuminate\Http\Request $request) {
        $id = getenv('DRAFT_BROWSER_USER');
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
