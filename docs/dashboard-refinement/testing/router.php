<?php
// Local-only test server. Never use this router for a deployed application.
$root = dirname(__DIR__, 3);
$fixture = getenv('UIGENESIS_FIXTURE_DIR');
if (!$fixture || !is_file($fixture.'/fixture.sqlite')) {
    http_response_code(500);
    exit('Fixture database required.');
}
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$file = realpath($root.'/public'.$path);
if ($file && str_starts_with($file, realpath($root.'/public').DIRECTORY_SEPARATOR) && is_file($file)) {
    return false;
}
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->useStoragePath($fixture.'/storage');
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
$kernel->bootstrap();
config([
    'app.key' => 'base64:'.base64_encode(str_repeat('t', 32)),
    'database.default' => 'sqlite',
    'database.connections.sqlite.database' => $fixture.'/fixture.sqlite',
    'session.driver' => 'file',
    'session.files' => $fixture.'/storage/framework/sessions',
    'cache.default' => 'array',
    'view.compiled' => $fixture.'/storage/framework/views',
    'mail.default' => 'array',
    'logging.default' => 'stderr',
]);
Illuminate\Support\Facades\Route::middleware('web')->get('/__fixture/login/{account}', function ($account) {
    $user = Illuminate\Support\Facades\DB::table('users')->where('id', $account)->first();
    abort_unless($user, 404);
    session(['uig_user_id' => $user->id, 'uig_user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'plan' => $user->plan]]);
    return redirect('/dashboard');
});
$response = $kernel->handle($request = Illuminate\Http\Request::capture());
$response->send();
$kernel->terminate($request, $response);
