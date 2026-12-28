<?php

// Offline fixture only. The caller supplies a disposable directory outside the project.
use App\Http\Controllers\AiMockupController;
use App\Services\OpenverseClient;
use App\Services\OpenverseImages;
use App\Services\SafeImageDownloader;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;

$scratch = realpath(getenv('OPENVERSE_QUALITY_SCRATCH') ?: '');
if (!$scratch || !preg_match('/^uig-ov-quality-[a-f0-9]{32}$/D', basename($scratch))
    || !in_array(dirname($scratch), [realpath(sys_get_temp_dir()), realpath(dirname(__DIR__).'/storage/app/private')], true)) {
    throw new RuntimeException('A disposable scratch directory is required.');
}
require dirname(__DIR__).'/vendor/autoload.php';
$app = require dirname(__DIR__).'/bootstrap/app.php';
$app->useStoragePath($scratch.'/storage');
$app->usePublicPath($scratch.'/public');
$app->make(Kernel::class)->bootstrap();
config(['database.default' => 'disabled', 'database.connections' => [], 'cache.default' => 'array',
    'design_images.cache_store' => 'array', 'design_images.client_id' => null,
    'design_images.client_secret' => null, 'app.url' => 'http://localhost']);
File::ensureDirectoryExists(public_path());
File::copyDirectory(base_path('public/assets/licensed-images'), public_path('assets/licensed-images'));

function checkOv(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}
class QualityDownloader extends SafeImageDownloader
{
    public int $calls = 0;
    public function download(string $url): ?array
    {
        $this->calls++;
        $image = imagecreatetruecolor(1200, 800);
        ob_start(); imagejpeg($image); $bytes = ob_get_clean(); imagedestroy($image);
        return self::inspect($bytes);
    }
}
$downloader = new QualityDownloader();
$app->instance(SafeImageDownloader::class, $downloader);
$mode = 'ok'; $requests = 0; $auth = 0;
Http::preventStrayRequests();
Http::fake(function ($request) use (&$mode, &$requests, &$auth) {
    if ($request->url() === 'https://api.openverse.org/v1/auth_tokens/token/') {
        $auth++;
        checkOv(($request['grant_type'] ?? '') === 'client_credentials'
            && ($request['client_id'] ?? '') === 'fixture-id'
            && ($request['client_secret'] ?? '') === 'fixture-secret', 'OAuth form is invalid.');
        return Http::response(['access_token' => 'fixture-token', 'expires_in' => 3600]);
    }
    if (!str_starts_with($request->url(), 'https://api.openverse.org/v1/images/')) {
        throw new RuntimeException('Unexpected network request.');
    }
    $requests++;
    if ($mode === '429') return Http::response([], 429, ['Retry-After' => '120']);
    if ($mode === 'empty') return Http::response(['results' => []]);
    parse_str((string) parse_url($request->url(), PHP_URL_QUERY), $q);
    $license = $q['license'];
    $item = ['id' => hash('sha256', $q['q'].$license), 'title' => $q['q'],
        'url' => 'https://example.org/photo.jpg', 'foreign_landing_url' => 'https://example.org/work',
        'creator' => 'Fixture', 'license' => $license, 'mature' => false,
        'license_url' => $license === 'cc0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : 'https://creativecommons.org/licenses/by/4.0/',
        'width' => 1200, 'height' => 800];
    $items = [$item];
    if ($mode === 'multi') $items[] = [...$item, 'id' => $item['id'].'-alternate'];
    return Http::response(['results' => $items], 200, $mode === 'zero' ? [
        'X-RateLimit-Remaining-Standard_Burst' => '0', 'X-RateLimit-Reset-Standard_Burst' => '60',
        'Authorization' => 'fixture-must-not-be-reported',
    ] : []);
});
$client = new OpenverseClient();
$images = new OpenverseImages($client);
$context = ['app_name' => 'Coffee cafe', 'category' => 'food', 'page' => 'Home'];
$first = $images->resolve($context, 'synthetic');
checkOv($first && $first['source'] === 'openverse', 'Search did not resolve.');
$second = $images->resolve($context, 'synthetic');
checkOv($second && $second['url'] === $first['url'] && $requests === 1 && $downloader->calls === 1, 'Cache or asset reuse failed.');
Cache::store('array')->forget('openverse:stored:'.substr(hash('sha256', 'synthetic'), 0, 16).':'.hash('sha256', hash('sha256', 'coffee cafecc0')));
checkOv($images->resolve($context, 'synthetic')['url'] === $first['url'] && $downloader->calls === 1, 'Disk reuse failed.');
for ($i = 0; $i < 3; $i++) $client->search('coffee cafe', 'wide', 'cc0');
$sample = $client->metrics();
$cacheSample = ['lookups' => $sample['hits'] + $sample['misses'],
    'provider_requests' => $sample['requests'], 'cache_hits' => $sample['hits']];
$mode = 'multi';
$fashion = ['app_name' => 'Fashion boutique', 'category' => 'commerce', 'page' => 'Home'];
$one = $images->resolve($fashion, 'synthetic');
$two = $images->resolve($fashion, 'synthetic');
checkOv($one && $two && $one['url'] !== $two['url'], 'Distinct candidates were not preferred.');
checkOv(!OpenverseImages::relevant('coffee cafe product', ['title' => 'Product display'])
    && OpenverseImages::shapeForPage(['name' => 'Home', 'html' => '<div class="aspect-portrait"><img src="x"></div>']) === 'tall'
    && OpenverseImages::shapeForPage(['name' => 'Home', 'html' => '<div class="aspect-square"><img src="x"></div>']) === 'square',
    'Relevance or layout detection failed.');
$mode = '429';
checkOv($client->search('unique test', 'wide', 'cc0') === null, '429 not handled.');
$before = $requests;
checkOv($client->search('another test', 'wide', 'cc0') === null && $requests === $before, 'Cooldown bypassed.');
checkOv(OpenverseClient::retrySeconds('120') === 120
    && OpenverseClient::retrySeconds('Thu, 01 Jan 1970 00:02:00 GMT', 60) === 60, 'Retry-After parsing failed.');
Cache::store('array')->flush();
$mode = 'zero';
checkOv(is_array($client->search('zero bucket', 'wide', 'cc0')), 'Final allowed response lost.');
$before = $requests;
checkOv($client->search('after zero bucket', 'wide', 'cc0') === null && $requests === $before
    && $client->metrics()['rate_headers']['x-ratelimit-remaining-standard_burst'] === 0
    && !isset($client->metrics()['rate_headers']['authorization']), 'Exhausted bucket or header filtering failed.');
Cache::store('array')->flush();
$mode = 'ok';
config(['design_images.client_id' => 'fixture-id', 'design_images.client_secret' => 'fixture-secret']);
$client->search('fashion clothing', 'wide', 'cc0');
$client->search('classroom learning', 'wide', 'cc0');
checkOv($auth === 1, 'OAuth token not reused.');
Cache::store('array')->flush();
config(['design_images.client_id' => null, 'design_images.client_secret' => null, 'design_images.search_enabled' => false]);

$cases = [
    ['Coffee shop', 'food'], ['Fashion boutique', 'commerce'], ['Pendidikan', 'education'],
    ['Travel wisata', 'content'], ['Restoran', 'food'], ['E-commerce', 'commerce'],
    ['Portofolio', 'portfolio'], ['Dashboard', 'productivity'],
];
$fixture = new OpenverseImages();
$attach = new ReflectionMethod(AiMockupController::class, 'attachImage');
$cards = ''; $visuals = [];
foreach ($cases as [$name, $category]) {
    $ctx = ['app_name' => $name, 'category' => $category, 'page' => 'Home'];
    $asset = $fixture->resolve($ctx, 'synthetic');
    checkOv($name === 'Dashboard' ? $asset === null : ($asset['source'] ?? '') === 'local', 'Fallback category failed.');
    $page = $attach->invoke(new AiMockupController(), ['name' => 'Home', 'html' => '<section><img src="{{AI_IMAGE}}"></section>', 'css' => ''], $asset, OpenverseImages::wantsImage($ctx));
    $image = $asset ? preg_replace('~https?://[^/]+/~', '', $page['html']) : '<div class="chart"><i></i><i></i><i></i><i></i><i></i><i></i></div>';
    $safe = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
    $cards .= '<article><header><span>'.$safe.'</span><small>Pratinjau fixture</small></header><div class="visual">'.$image.'</div><footer><b>'.$safe.'</b><span>Halaman utama</span></footer></article>';
    $visuals[] = ['category' => $name, 'source' => $asset['source'] ?? 'ui-only',
        'asset' => isset($asset['metadata']['path']) ? basename($asset['metadata']['path']) : null];
}
$html = <<<'HTML'
<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}body{margin:0;background:#eef2f7;color:#172338;font:16px system-ui,sans-serif}
main{max-width:1300px;margin:auto;padding:24px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
article{min-width:0;background:white;border:1px solid #cbd5e1;border-radius:16px;overflow:hidden}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 18px}
header{background:#f8fafc;border-bottom:1px solid #e2e8f0;font-weight:650}small,footer span{color:#526079;font-size:13px}
.visual{aspect-ratio:1.6;background:#e2e8f0;overflow:hidden}.visual section,.visual img{width:100%;height:100%;display:block;object-fit:cover}
.chart{height:100%;display:flex;align-items:end;gap:5%;padding:9%;background:repeating-linear-gradient(#fff 0 24%,#e2e8f0 24% 25%)}
.chart i{width:11%;background:#6366f1;border-radius:6px 6px 0 0;height:45%}.chart i:nth-child(2n){height:70%}.chart i:nth-child(3n){height:90%}
@media(max-width:600px){main{grid-template-columns:1fr;padding:12px;gap:12px}header,footer{padding:10px 12px}}
</style><main>
HTML;
File::put(public_path('index.html'), $html.$cards.'</main></html>');
echo json_encode(['fixture' => $visuals, 'cache_sample' => $cacheSample, 'search' => $client->metrics(), 'fallback' => $fixture->metrics(),
    'fake_search_requests' => $requests, 'fake_auth_requests' => $auth, 'fake_downloads' => $downloader->calls], JSON_UNESCAPED_UNICODE).PHP_EOL;
