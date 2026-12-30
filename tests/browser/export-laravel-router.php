<?php
// Menyediakan rute khusus pengujian terisolasi.

// Test-only Laravel host for an extracted synthetic export. No database or HTTP access.
$instance = realpath(getenv('DRAFT_TEST_DIR') ?: '');
$export = realpath(getenv('UIG_LARAVEL_EXPORT_DIR') ?: '');
if (!$instance || !$export || dirname($export) !== $instance
    || !preg_match('/^final-export-\d+$/D', basename($export))) {
    http_response_code(403);
    exit;
}
$public = realpath($export.'/laravel/public');
if (!$public) { http_response_code(404);
exit; }
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$file = realpath($public.$path);
if ($file && str_starts_with($file, $public.DIRECTORY_SEPARATOR) && is_file($file)) return false;
if ($path !== '/uigenesis') { http_response_code(404);
exit; }

require dirname(__DIR__, 2).'/vendor/autoload.php';
$app = require dirname(__DIR__, 2).'/bootstrap/app.php';
$app->useStoragePath($instance.'/browser-storage');
$app->usePublicPath($public);
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config([
    'app.debug' => false, 'database.default' => 'disabled', 'database.connections' => [],
    'session.driver' => 'array', 'cache.default' => 'array', 'logging.default' => 'stderr',
    'view.paths' => [$export.'/laravel/resources/views'],
    'view.compiled' => $instance.'/browser-storage/framework/views',
]);
Illuminate\Support\Facades\Http::preventStrayRequests();
require $export.'/laravel/routes/web.php';
$app->handleRequest(Illuminate\Http\Request::capture());
