<?php

// Explicit, bounded anonymous smoke test. Never connects to a database.
use App\Services\OpenverseImages;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\File;

$scratch = realpath(getenv('OPENVERSE_LIVE_SCRATCH') ?: '');
if (!in_array('--allow-network', $argv, true) || !$scratch
    || !preg_match('/^uig-ov-quality-[a-f0-9]{32}$/D', basename($scratch))
    || !in_array(dirname($scratch), [realpath(sys_get_temp_dir()), realpath(dirname(__DIR__).'/storage/app/private')], true)) {
    fwrite(STDERR, "Explicit network flag and disposable scratch directory required.\n"); exit(1);
}
require dirname(__DIR__).'/vendor/autoload.php';
$app = require dirname(__DIR__).'/bootstrap/app.php';
$app->usePublicPath($scratch.'/public'); $app->useStoragePath($scratch.'/storage');
$app->make(Kernel::class)->bootstrap();
config(['database.default' => 'disabled', 'database.connections' => [],
    'design_images.client_id' => null, 'design_images.client_secret' => null,
    'design_images.cache_store' => 'file', 'design_images.requests_per_minute' => 2,
    'cache.stores.file.path' => $scratch.'/cache', 'cache.stores.file.lock_path' => $scratch.'/cache']);
File::ensureDirectoryExists(public_path());
File::ensureDirectoryExists(storage_path('app/private'));
File::copyDirectory(base_path('public/assets/licensed-images'), public_path('assets/licensed-images'));
$service = new OpenverseImages();
$cases = [['Coffee shop', 'food'], ['Fashion boutique', 'commerce'], ['Pendidikan', 'education'],
    ['Travel wisata', 'content'], ['Restoran', 'food'], ['E-commerce', 'commerce'],
    ['Portofolio', 'portfolio'], ['Dashboard', 'productivity']];
foreach ($cases as [$name, $category]) {
    $before = $service->searchMetrics();
    $asset = $service->resolve(['app_name' => $name, 'category' => $category, 'page' => 'Home'], 'synthetic-live');
    $after = $service->searchMetrics();
    echo json_encode(['category' => $name, 'source' => $asset['source'] ?? 'ui-only',
        'new_search_requests' => $after['requests'] - $before['requests'],
        'status' => $after['last_status'], 'retry_seconds' => $after['retry_seconds'],
        'license' => $asset['metadata']['license'] ?? null], JSON_UNESCAPED_UNICODE).PHP_EOL;
    if ($after['errors'] > $before['errors'] || $after['blocked'] > $before['blocked']) break;
    if ($after['requests'] >= 2) break;
}
echo json_encode(['search' => $service->searchMetrics(), 'assets' => $service->metrics()]).PHP_EOL;
