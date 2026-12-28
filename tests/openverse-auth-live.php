<?php

// Explicitly bounded live probe. Credentials and tokens are never printed.
ini_set('display_errors', '0');
ini_set('log_errors', '0');
use App\Services\OpenverseClient;
use App\Services\OpenverseImages;
use App\Services\SafeImageDownloader;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

$scratch = realpath(getenv('OPENVERSE_LIVE_SCRATCH') ?: '');
if (!in_array('--allow-authenticated-network', $argv, true) || !$scratch
    || dirname($scratch) !== realpath(dirname(__DIR__).'/storage/app/private')
    || !preg_match('/^uig-ov-auth-[a-f0-9]{32}$/D', basename($scratch))) {
    fwrite(STDERR, "Disposable directory and explicit network flag required.\n"); exit(1);
}

try {
    require dirname(__DIR__).'/vendor/autoload.php';
    $app = require dirname(__DIR__).'/bootstrap/app.php';
    $app->usePublicPath($scratch.'/public'); $app->useStoragePath($scratch.'/storage');
    $app->make(Kernel::class)->bootstrap();
    if (!config('design_images.search_enabled') || !config('design_images.client_id') || !config('design_images.client_secret')) {
        echo json_encode(['configured' => false, 'network' => false]).PHP_EOL; exit(1);
    }
    config(['database.default' => 'disabled', 'database.connections' => [],
        'design_images.cache_store' => 'file', 'design_images.requests_per_minute' => 7,
        'design_images.requests_per_day' => 7, 'cache.stores.file.path' => $scratch.'/cache',
        'cache.stores.file.lock_path' => $scratch.'/cache']);
    if (in_array('--portfolio-only', $argv, true)) {
        // One remaining category, with at most one additional search in this run.
        $cache = Cache::store('file');
        $tokenKey = 'openverse:token:'.hash('sha256', config('design_images.client_id').'|'.config('design_images.client_secret'));
        if ((int) $cache->get('openverse:day:'.gmdate('Ymd'), 0) !== 7 || !is_string($cache->get($tokenKey))) {
            echo json_encode(['portfolio_check' => 'skipped_missing_prior_session']).PHP_EOL; exit(1);
        }
        config(['design_images.requests_per_day' => 8]);
        $client = new OpenverseClient();
        $service = new OpenverseImages($client);
        $asset = $service->resolve(['app_name' => 'Portofolio', 'category' => 'portfolio', 'page' => 'Home'], 'synthetic-auth-test');
        $meta = $asset['metadata'] ?? [];
        $relative = $asset ? ltrim((string) parse_url($asset['url'], PHP_URL_PATH), '/') : '';
        $dimensions = $relative && is_file(public_path($relative)) ? @getimagesize(public_path($relative)) : false;
        echo json_encode(['category' => 'Portofolio', 'source' => $asset['source'] ?? 'unresolved',
            'license' => $meta['license'] ?? null, 'width' => $dimensions[0] ?? null, 'height' => $dimensions[1] ?? null,
            'download_verified' => (bool) $dimensions, 'search' => $client->metrics()]).PHP_EOL;
        if (($asset['source'] ?? '') === 'openverse' && is_file($scratch.'/public/index.html')) {
            $html = file_get_contents($scratch.'/public/index.html');
            $html = str_replace('assets/licensed-images/portfolio.svg', htmlspecialchars($relative, ENT_QUOTES, 'UTF-8'), $html);
            file_put_contents($scratch.'/public/index.html', $html);
        }
        exit;
    }
    if (in_array('--inspect-cache', $argv, true)) {
        $cache = Cache::store('file'); $summary = [];
        foreach ([['Coffee shop', 'food'], ['Fashion', 'commerce'], ['Pendidikan', 'education'],
            ['Travel', 'content'], ['Restoran', 'food'], ['E-commerce', 'commerce'], ['Portofolio', 'portfolio']] as [$name, $category]) {
            $query = OpenverseImages::query(['app_name' => $name, 'category' => $category, 'page' => 'Home']);
            foreach (['cc0', 'by'] as $license) {
                $key = 'openverse:search:v2:'.hash('sha256', strtolower(trim(preg_replace('/\s+/', ' ', $query))).'|wide|'.$license);
                $raw = $cache->get($key);
                if (!is_array($raw)) continue;
                $valid = 0; $relevant = 0; $wide = 0; $semantic = [];
                foreach ($raw as $item) {
                    if (!is_array($item) || !OpenverseImages::validLicense($item, $license)) continue;
                    $valid++;
                    if (OpenverseImages::relevant($query, $item)) $relevant++;
                    $tags = array_map(static fn ($t) => is_array($t) ? ($t['name'] ?? '') : (is_string($t) ? $t : ''), $item['tags'] ?? []);
                    $description = strtolower(($item['title'] ?? '').' '.implode(' ', $tags));
                    foreach (['design', 'art', 'artist', 'artwork', 'photography', 'illustration', 'drawing', 'graphic',
                        'studio', 'workspace', 'product', 'packaging', 'merchandise', 'retail', 'shop'] as $word) {
                        if (preg_match('/\b'.preg_quote($word, '/').'s?\b/i', $description)) $semantic[$word] = ($semantic[$word] ?? 0) + 1;
                    }
                    $w = (int) ($item['width'] ?? 0); $h = (int) ($item['height'] ?? 0);
                    if ($w >= 800 && $h >= 480 && $w / max(1, $h) >= 1.15 && $w * $h <= 80000000) $wide++;
                }
                $summary[] = ['category' => $name, 'license' => $license, 'results' => count($raw),
                    'valid_license' => $valid, 'relevant' => $relevant, 'wide_resolution' => $wide, 'semantic' => $semantic];
            }
        }
        echo json_encode(['cached_searches' => $summary], JSON_UNESCAPED_UNICODE).PHP_EOL; exit;
    }
    if (in_array('--rate-limit-only', $argv, true)) {
        $cache = Cache::store('file');
        $key = 'openverse:token:'.hash('sha256', config('design_images.client_id').'|'.config('design_images.client_secret'));
        $token = $cache->get($key);
        if (!is_string($token) || $token === '' || $cache->has('openverse:cooldown')) {
            echo json_encode(['rate_limit_check' => 'skipped_no_token_or_cooldown']).PHP_EOL; exit(1);
        }
        $response = Http::acceptJson()->withToken($token)->connectTimeout(3)->timeout(7)
            ->withoutRedirecting()->get('https://api.openverse.org/v1/rate_limit/');
        $model = $response->json('rate_limit_model');
        $count = static fn ($v) => is_numeric($v) && (float) $v >= 0 ? (int) $v : null;
        echo json_encode(['rate_limit_status' => $response->status(),
            'rate_limit_model' => in_array($model, ['standard', 'enhanced', 'exempt', 'anonymous'], true) ? $model : null,
            'requests_this_minute' => $count($response->json('requests_this_minute')),
            'requests_today' => $count($response->json('requests_today')),
            'rate_headers' => OpenverseClient::rateHeaders($response),
            'retry_seconds' => $response->status() === 429 ? OpenverseClient::retrySeconds($response->header('Retry-After')) : null,
        ]).PHP_EOL; exit;
    }
    File::ensureDirectoryExists(public_path());
    File::ensureDirectoryExists(storage_path('app/private'));
    File::copyDirectory(base_path('public/assets/licensed-images'), public_path('assets/licensed-images'));
    $downloader = new class extends SafeImageDownloader {
        public int $attempts = 0;
        public function download(string $url): ?array {
            if ($this->attempts >= 7) return null;
            $this->attempts++;
            return parent::download($url);
        }
    };
    $app->instance(SafeImageDownloader::class, $downloader);
    $client = new OpenverseClient();
    $client->search('coffee cafe', 'wide', 'cc0');
    $probe = $client->metrics();
    $headers = $probe['rate_headers'];
    $headerNames = implode(' ', array_keys($headers));
    $anon = str_contains($headerNames, 'anon') && !preg_match('/oauth|credential|standard/', $headerNames);
    $remaining = array_filter($headers, static fn ($v, $k) => str_starts_with($k, 'x-ratelimit-remaining'), ARRAY_FILTER_USE_BOTH);
    $ready = $probe['auth_status'] >= 200 && $probe['auth_status'] < 300
        && $probe['authenticated_requests'] === 1 && $probe['last_status'] === 200
        && !$anon && !in_array(0, $remaining, true);
    echo json_encode(['configured' => true, 'probe' => $probe, 'continue' => $ready,
        'anonymous_bucket_detected' => $anon], JSON_UNESCAPED_SLASHES).PHP_EOL;
    $service = new OpenverseImages($client);
    $cases = [['Coffee shop', 'food'], ['Fashion', 'commerce'], ['Pendidikan', 'education'],
        ['Travel', 'content'], ['Restoran', 'food'], ['E-commerce', 'commerce'], ['Portofolio', 'portfolio']];
    $cards = ''; $results = [];
    foreach ($cases as [$name, $category]) {
        if (!$ready) config(['design_images.search_enabled' => false]);
        $before = $client->metrics();
        $context = ['app_name' => $name, 'category' => $category, 'page' => 'Home'];
        $asset = $service->resolve($context, 'synthetic-auth-test');
        $after = $client->metrics();
        $meta = $asset['metadata'] ?? [];
        $relative = $asset ? ltrim((string) parse_url($asset['url'], PHP_URL_PATH), '/') : '';
        $file = $relative ? public_path($relative) : '';
        $dimensions = $file && is_file($file) ? @getimagesize($file) : false;
        $results[] = ['category' => $name, 'source' => $asset['source'] ?? 'unresolved',
            'new_requests' => $after['requests'] - $before['requests'],
            'license' => $meta['license'] ?? null, 'width' => $dimensions[0] ?? null,
            'height' => $dimensions[1] ?? null, 'download_verified' => (bool) $dimensions,
            'status' => $after['last_status'], 'rate_headers' => $after['rate_headers']];
        if ($relative && is_file($file)) {
            $cards .= '<article><header>'.htmlspecialchars($name, ENT_QUOTES, 'UTF-8').'</header><img src="'
                .htmlspecialchars($relative, ENT_QUOTES, 'UTF-8').'" alt=""><footer>'
                .htmlspecialchars((string) ($asset['source'] ?? ''), ENT_QUOTES, 'UTF-8').'</footer></article>';
        }
        $remaining = array_filter($after['rate_headers'], static fn ($v, $k) => str_starts_with($k, 'x-ratelimit-remaining'), ARRAY_FILTER_USE_BOTH);
        if ($after['errors'] > $before['errors'] || $after['blocked'] > $before['blocked']
            || $after['requests'] >= 7 || in_array(0, $remaining, true)) $ready = false;
    }
    $beforeReuse = $client->metrics();
    if ($probe['last_status'] === 200) $client->search('coffee cafe', 'wide', 'cc0');
    $afterReuse = $client->metrics();
    echo json_encode(['categories' => $results, 'search' => $afterReuse, 'assets' => $service->metrics(),
        'download_attempts' => $downloader->attempts,
        'repeat_new_requests' => $afterReuse['requests'] - $beforeReuse['requests'],
        'repeat_cache_hits' => $afterReuse['hits'] - $beforeReuse['hits']], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE).PHP_EOL;
    $cards .= '<article><header>Dashboard</header><div class="chart"><i></i><i></i><i></i><i></i></div><footer>UI</footer></article>';
    $html = '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'
        .'*{box-sizing:border-box}body{margin:0;background:#eef2f7;color:#172338;font:16px system-ui}main{max-width:1300px;margin:auto;padding:24px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}'
        .'article{min-width:0;background:white;border:1px solid #cbd5e1;border-radius:16px;overflow:hidden}header,footer{padding:14px 18px}.chart,img{width:100%;aspect-ratio:1.6;object-fit:cover;display:block;background:#e2e8f0}'
        .'.chart{display:flex;align-items:end;gap:6%;padding:10%}.chart i{width:15%;height:55%;background:#6366f1}.chart i:nth-child(2n){height:80%}'
        .'@media(max-width:600px){main{grid-template-columns:1fr;padding:12px}}</style><main>'.$cards.'</main></html>';
    File::put(public_path('index.html'), $html);
} catch (Throwable) {
    fwrite(STDERR, "Authenticated probe failed; no credentials were logged.\n"); exit(1);
}
