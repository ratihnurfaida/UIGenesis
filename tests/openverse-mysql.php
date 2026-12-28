<?php

// Run through scripts/run-openverse-tests.ps1. No application database is used.
require dirname(__DIR__).'/vendor/autoload.php';

use App\Http\Controllers\AiMockupController;
use App\Http\Controllers\ProjectExportController;
use App\Http\Controllers\UserDraftController;
use App\Services\OpenverseImages;
use App\Services\SafeImageDownloader;
use App\Support\MockupQuota;
use App\Support\AiElementPatch;
use App\Support\AiSectionPatch;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

function ovCheck(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}

function ovRequest(array $data = []): Request
{
    $r = Request::create('/', 'POST', $data);
    $session = new Store('openverse-test', new ArraySessionHandler(120));
    $session->start(); $session->put('uig_user_id', 'synthetic-user');
    $r->setLaravelSession($session);
    return $r;
}

final class FixtureDownloader extends SafeImageDownloader
{
    public int $calls = 0;
    public function download(string $url): ?array
    {
        $this->calls++;
        if (str_contains($url, 'broken')) return null;
        $im = imagecreatetruecolor(800, 600);
        ob_start(); imagejpeg($im); $bytes = ob_get_clean(); imagedestroy($im);
        return self::inspect($bytes);
    }
}

$admin = null; $db = null; $account = null; $createdDb = false; $createdUser = false;
try {
    $dir = realpath(getenv('QUOTA_TEST_INSTANCE') ?: '');
    $base = realpath(dirname(__DIR__).'/storage/app/private');
    $scratch = realpath(getenv('OPENVERSE_TEST_SCRATCH') ?: '');
    ovCheck($dir && dirname($dir) === $base && preg_match('/^draft-backend-test-[a-f0-9]{32}$/D', basename($dir))
        && $scratch && dirname($scratch) === $dir && preg_match('/^openverse-run-[a-f0-9]{32}$/D', basename($scratch)), 'Invalid isolated paths.');
    $port = (int) json_decode(file_get_contents($dir.'/instance.json'), true, 512, JSON_THROW_ON_ERROR)['port'];
    ovCheck($port >= 1024 && $port !== 3306 && getenv('QUOTA_TEST_ROOT'), 'Invalid isolated server.');
    $admin = new PDO("mysql:host=127.0.0.1;port=$port;dbname=mysql;charset=utf8mb4", 'root', getenv('QUOTA_TEST_ROOT'),
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $identity = static function (PDO $pdo, string $database, string $user) use ($dir, $port): void {
        $r = $pdo->query('SELECT DATABASE() db, @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
        ovCheck($r['db'] === $database && $r['account'] === $user && (int) $r['port'] === $port
            && realpath($r['dir']) === realpath($dir.'/data'), 'Database identity mismatch.');
    };
    $identity($admin, 'mysql', 'root@localhost');
    $suffix = bin2hex(random_bytes(6)); $db = 'uigov'.$suffix; $account = 'uqov'.$suffix;
    $password = bin2hex(random_bytes(32));
    $admin->exec("CREATE DATABASE \x60$db\x60 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"); $createdDb = true;
    $admin->exec("CREATE USER '$account'@'localhost' IDENTIFIED BY ".$admin->quote($password)); $createdUser = true;
    $admin->exec("GRANT ALL PRIVILEGES ON \x60$db\x60.* TO '$account'@'localhost'");

    $app = require dirname(__DIR__).'/bootstrap/app.php';
    $app->make(Kernel::class)->bootstrap();
    $main = config('database.connections.'.config('database.default').'.database');
    ovCheck(is_string($main) && preg_match('/^[A-Za-z0-9_]+$/D', $main) && $main !== $db, 'Invalid main database identity.');
    $app->detectEnvironment(fn () => 'testing');
    config(['design_images.client_id' => null, 'design_images.client_secret' => null,
        'database.default' => 'openverse_test', 'database.connections' => ['openverse_test' => [
        'driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $port, 'database' => $db,
        'username' => $account, 'password' => $password, 'charset' => 'utf8mb4',
        'collation' => 'utf8mb4_unicode_ci', 'prefix' => '', 'strict' => true,
    ]], 'session.driver' => 'array', 'cache.default' => 'array',
        'cache.stores.file.path' => $scratch.'/cache', 'cache.stores.file.lock_path' => $scratch.'/cache',
        'ai.mockup_text_provider' => 'openai', 'ai.legacy_image_generation_enabled' => false,
        'openai.mockup_model' => 'fixture-model', 'openai.api_key' => 'fixture-only',
        'ai_benchmark.openai_text' => ['model' => 'fixture-model', 'input' => 1, 'output' => 1],
        'ai_quota.request_cost_usd.mockup' => 10, 'ai_quota.request_cost_usd.page_regenerate' => 10,
        'app.url' => 'http://localhost',
    ]);
    $connection = DB::connection('openverse_test'); $pdo = $connection->getPdo();
    $identity($pdo, $db, $account.'@localhost');
    foreach ($pdo->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
        ovCheck(str_starts_with($grant, 'GRANT USAGE ON *.* TO ')
            || str_starts_with($grant, "GRANT ALL PRIVILEGES ON \x60$db\x60.* TO "), 'Unexpected grants.');
    }
    $denied = false;
    try { $pdo->query("SELECT 1 FROM \x60$main\x60.users LIMIT 0"); }
    catch (PDOException $e) { $denied = in_array((int) ($e->errorInfo[1] ?? 0), [1044, 1142], true); }
    ovCheck($denied, 'Main database denial not proven.');
    $connection->beforeExecuting(function ($sql, $bindings, $c) use ($identity, $db, $account) {
        ovCheck(DB::getDefaultConnection() === 'openverse_test' && $c->getName() === 'openverse_test', 'Connection changed.');
        $identity($c->getPdo(), $db, $account.'@localhost');
    });
    $app->usePublicPath($scratch.'/public'); $app->useStoragePath($scratch.'/storage');
    File::ensureDirectoryExists(public_path('assets/licensed-images'));
    File::copyDirectory(base_path('public/assets/licensed-images'), public_path('assets/licensed-images'));
    File::ensureDirectoryExists(storage_path('app/private'));
    File::ensureDirectoryExists($scratch.'/cache');
    Cache::forgetDriver('file');

    foreach ([
        'CREATE TABLE users (id varchar(64) primary key, email_verified_at datetime, mockups_used int not null default 0)',
        'CREATE TABLE projects (id varchar(32) primary key, user_id varchar(64), name varchar(100), flow_status varchar(24))',
        'CREATE TABLE project_versions (id int auto_increment primary key, project_id varchar(32), version_number int, snapshot longtext)',
        'CREATE TABLE user_drafts (id int auto_increment primary key, user_id varchar(64), project_id varchar(32) null unique, revision bigint unsigned default 1, payload longtext, created_at datetime, updated_at datetime)',
        'CREATE TABLE activity_logs (id int auto_increment primary key, user_id varchar(64), project_id varchar(32), action varchar(32), metadata longtext, created_at datetime)',
        'CREATE TABLE plans (id varchar(64) primary key, code varchar(20), price decimal(12,2))',
        'CREATE TABLE subscriptions (id varchar(64) primary key, user_id varchar(64), plan_id varchar(64), simulated_payment_reference varchar(64), status varchar(20), starts_at datetime, ends_at datetime)',
        'CREATE TABLE generation_runs (id varchar(64) primary key, user_id varchar(64), generation_type varchar(20), consumes_quota boolean, status varchar(20), started_at datetime, created_at datetime)',
    ] as $sql) DB::statement($sql.' ENGINE=InnoDB');
    foreach (['2026_12_23_000000_create_ai_request_usage_tables', '2026_12_23_000001_add_measurement_fields_to_ai_usage_events',
        '2026_12_23_000002_create_mockup_quota_reservations'] as $migration) {
        (require base_path('database/migrations/'.$migration.'.php'))->up();
    }
    DB::table('users')->insert(['id' => 'synthetic-user', 'email_verified_at' => now(), 'mockups_used' => 0]);
    $downloader = new FixtureDownloader(); $app->instance(SafeImageDownloader::class, $downloader);
    $mode = 'ok'; $searchCalls = 0; $textCalls = 0; $paidImages = 0;
    Http::preventStrayRequests();
    Http::fake(function ($r) use (&$mode, &$searchCalls, &$textCalls, &$paidImages) {
        if (str_starts_with($r->url(), 'https://api.openverse.org/v1/images/')) {
            $searchCalls++;
            if ($mode === 'timeout') throw new ConnectionException('Fixture timeout');
            if ($mode === '429') return Http::response([], 429, ['Retry-After' => '60']);
            if ($mode === 'empty') return Http::response(['results' => []]);
            parse_str((string) parse_url($r->url(), PHP_URL_QUERY), $query);
            $license = $query['license'] ?? '';
            if ($mode === 'by' && $license === 'cc0') return Http::response(['results' => []]);
            $item = ['id' => hash('sha256', $query['q'].$license), 'title' => $query['q'],
                'creator' => 'Fixture creator', 'creator_url' => 'https://example.org/creator',
                'foreign_landing_url' => 'https://example.org/work', 'url' => 'https://example.org/'.($mode === 'broken' ? 'broken' : 'photo').'.jpg',
                'license' => $license, 'license_url' => $license === 'cc0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : 'https://creativecommons.org/licenses/by/4.0/',
                'mature' => false, 'width' => 1600, 'height' => 1000];
            return Http::response(['results' => [$item]]);
        }
        if ($r->url() === 'https://api.openai.com/v1/responses') {
            $textCalls++;
            preg_match('/Rancang TEPAT SATU halaman website: "([^"]+)"/', $r['input'], $m);
            $name = $m[1] ?? 'Home';
            $page = ['name' => $name, 'html' => '<section><h1>Fixture</h1><img src="{{AI_IMAGE}}" alt="Foto"><article>One</article><article>Two</article><article>Three</article></section>',
                'css' => 'body{background:var(--background);color:var(--text)}h1{color:var(--primary)}',
                'image_prompt' => 'coffee cafe interior'];
            return Http::response(['output_text' => json_encode(['pages' => [$page]]), 'usage' => ['input_tokens' => 20, 'output_tokens' => 30, 'total_tokens' => 50]]);
        }
        if (str_contains($r->url(), '/images/generations') || str_contains($r->url(), '/ai/run/')) $paidImages++;
        throw new RuntimeException('Unexpected external request.');
    });
    $service = new OpenverseImages();
    $context = ['category' => 'food', 'app_name' => 'Coffee shop', 'page' => 'Home', 'prompt' => 'coffee cafe interior'];
    $asset = $service->resolve($context, 'synthetic-user');
    ovCheck($asset && $asset['source'] === 'openverse' && $asset['metadata']['license'] === 'cc0', 'CC0 search/store failed.');
    $before = $searchCalls; $downloads = $downloader->calls;
    ovCheck($service->resolve($context, 'synthetic-user')['url'] === $asset['url']
        && $searchCalls === $before && $downloader->calls === $downloads, 'Cache or reuse failed.');
    ovCheck($service->resolve($context, 'synthetic-user', $asset['url'])['url'] === $asset['url'], 'Owned reuse failed.');
    ovCheck($service->owned($asset['url'], 'other-user') === null, 'Cross-account asset exposed.');
    ovCheck($service->resolve([...$context, 'page' => 'Checkout'], 'synthetic-user') === null, 'UI-only page received photo.');
    ovCheck(!OpenverseImages::validLicense(['license' => 'by-nc', 'license_url' => 'https://creativecommons.org/licenses/by-nc/4.0/'], 'by'), 'Restricted license accepted.');
    foreach (['Coffee cafe' => 'coffee', 'Fashion clothing' => 'fashion', 'Classroom learning' => 'sekolah', 'Travel destination' => 'travel'] as $expected => $name) {
        ovCheck(OpenverseImages::query(['app_name' => $name, 'page' => 'Home']) === strtolower($expected), 'Category query mismatch.');
    }
    $mode = 'by';
    $by = (new OpenverseImages())->resolve(['category' => 'portfolio', 'app_name' => 'studio',
        'page' => 'Home', 'prompt' => 'creative photography studio'], 'synthetic-user');
    ovCheck($by && $by['metadata']['license'] === 'by', 'CC BY fallback failed.');
    $attach = new ReflectionMethod(AiMockupController::class, 'attachImage');
    $credited = $attach->invoke(new AiMockupController(), ['name' => 'Home', 'html' => '<img src="{{AI_IMAGE}}">', 'css' => '', 'image_prompt' => ''], $by);
    ovCheck(str_contains($credited['html'], 'Fixture creator') && str_contains($credited['html'], 'creativecommons.org/licenses/by/4.0/'), 'Attribution missing.');
    ovCheck(AiElementPatch::validate(['text' => 'Updated', 'styles' => []], true)['text'] === 'Updated', 'Element edit regression.');
    $rejected = false;
    try { AiElementPatch::validate(['text' => null, 'styles' => [['property' => 'src', 'value' => 'https://example.org/new.jpg']]], false); }
    catch (InvalidArgumentException) { $rejected = true; }
    ovCheck($rejected, 'Image replacement accepted by element edit.');
    $target = AiSectionPatch::target('<section class="hero"><h1>Title</h1><img src="/image.jpg"></section>', [0], 'section', 'uig_demo_section-0', 'demo', null);
    $rejected = false;
    try { AiSectionPatch::validate(['operations' => [['type' => 'style', 'target' => 'uig_demo_section-0', 'property' => 'src', 'value' => '/new.jpg']]], $target); }
    catch (InvalidArgumentException) { $rejected = true; }
    ovCheck($rejected, 'Image replacement accepted by section edit.');
    ovCheck(SafeImageDownloader::inspect('not an image') === null
        && (new SafeImageDownloader())->download('http://127.0.0.1/secret') === null
        && (new SafeImageDownloader())->download('https://127.0.0.1/secret') === null, 'Unsafe image accepted.');
    foreach (['empty', 'broken', 'timeout', '429'] as $failure) {
        Cache::store('file')->forget('openverse:cooldown');
        $mode = $failure;
        $fallback = (new OpenverseImages())->resolve(['category' => 'education', 'app_name' => 'fixture '.$failure,
            'page' => 'Home', 'prompt' => 'unique '.$failure.' subject'], 'synthetic-user');
        ovCheck($fallback && $fallback['source'] === 'local', "$failure fallback failed.");
    }
    $mode = 'ok'; Cache::store('file')->forget('openverse:cooldown');
    $requestId = (string) Str::uuid();
    DB::table('ai_requests')->insert(['id' => $requestId, 'user_id' => 'synthetic-user', 'client_key' => (string) Str::uuid(),
        'operation' => 'mockup', 'payload_hash' => str_repeat('a', 64), 'status' => 'running',
        'expires_at' => now()->addHour(), 'created_at' => now(), 'updated_at' => now()]);
    $request = ovRequest(); $request->attributes->set('ai_request_id', $requestId); $request->attributes->set('ai_operation', 'mockup');
    $app->instance('request', $request);
    $quota = app(MockupQuota::class); ovCheck($quota->reserve('synthetic-user', $requestId)['allowed'], 'Quota reservation failed.');
    $input = ['app_name' => 'Coffee shop', 'category' => 'food', 'style' => 'modern', 'site_structure' => 'multi_page',
        'pages' => ['Home', 'Product', 'Checkout'], 'features' => [], 'palette' => ['name' => 'Fixture',
        'colors' => ['primary' => '#334455', 'secondary' => '#aabbcc', 'accent' => '#ddaa99', 'background' => '#ffffff', 'text' => '#112233']]];
    $method = new ReflectionMethod(AiMockupController::class, 'generate');
    $result = $method->invoke(new AiMockupController(), $input, 'synthetic-user');
    ovCheck(count($result['pages']) === 3 && $result['pages'][0]['image_url']
        && $result['pages'][1]['image_url'] && $result['pages'][2]['image_url'] === null && $paidImages === 0, 'Multipage generation failed.');
    $single = $method->invoke(new AiMockupController(), [...$input, 'pages' => ['Home']], 'synthetic-user');
    ovCheck(count($single['pages']) === 1 && $single['pages'][0]['image_url'], 'Single page failed.');
    $regen = $method->invoke(new AiMockupController(), [...$input, 'regenerate_page' => 'Home',
        'existing_image_url' => $result['pages'][0]['image_url']], 'synthetic-user');
    ovCheck($regen['pages'][0]['image_url'] === $result['pages'][0]['image_url'], 'Regeneration lost image.');
    $quota->finish('synthetic-user', $requestId, true);
    ovCheck($quota->snapshot(DB::table('users')->where('id', 'synthetic-user')->first())['remaining'] === 4, 'Quota changed unexpectedly.');

    $draft = new UserDraftController();
    $saved = $draft->store(ovRequest(['payload' => ['state' => ['application' => ['aiMockup' => $result]]],
        'request_id' => (string) Str::uuid()]))->getData(true);
    $updated = $draft->update(ovRequest(['revision' => 1, 'payload' => ['state' => ['application' => ['aiMockup' => $result]]]]),
        (string) $saved['draft_id'])->getData(true);
    $reopened = $draft->show(ovRequest(), (string) $saved['draft_id'])->getData(true);
    ovCheck($updated['revision'] === 2 && $reopened['draft']['payload']['state']['application']['aiMockup']['pages'][0]['image_url']
        === $result['pages'][0]['image_url'], 'Autosave/reopen lost asset.');
    $html = '<!doctype html><html><body>'.$result['pages'][0]['html'].'</body></html>';
    DB::table('projects')->insert(['id' => 'PRJ-123456', 'user_id' => 'synthetic-user', 'name' => 'Fixture', 'flow_status' => 'completed']);
    DB::table('project_versions')->insert(['project_id' => 'PRJ-123456', 'version_number' => 1,
        'snapshot' => json_encode(['brand' => 'Fixture', 'exportHtml' => $html, 'application' => ['aiMockup' => $result]], JSON_THROW_ON_ERROR)]);
    foreach (['react', 'next'] as $format) {
        $denied = (new ProjectExportController())(ovRequest(), 'PRJ-123456', $format);
        ovCheck($denied->getStatusCode() === 403, 'Free premium export was not denied.');
    }
    foreach (['html', 'laravel'] as $format) {
        $response = (new ProjectExportController())(ovRequest(), 'PRJ-123456', $format);
        ovCheck($response->getStatusCode() === 200, 'Free export unavailable.');
        ob_start(); $response->sendContent(); ob_end_clean();
    }
    DB::table('plans')->insert(['id' => 'PLN-000001', 'code' => 'pro', 'price' => config('plans.pro.price')]);
    DB::table('subscriptions')->insert(['id' => 'SUB-000001', 'user_id' => 'synthetic-user', 'plan_id' => 'PLN-000001',
        'simulated_payment_reference' => 'fixture-pro', 'status' => 'active', 'starts_at' => now()->subMinute(), 'ends_at' => now()->addDay()]);
    foreach (['html', 'react', 'next', 'laravel'] as $format) {
        $response = (new ProjectExportController())(ovRequest(), 'PRJ-123456', $format);
        ob_start(); $response->sendContent(); $zipBytes = ob_get_clean();
        $zipPath = $scratch.'/'.$format.'.zip'; file_put_contents($zipPath, $zipBytes);
        $zip = new ZipArchive(); ovCheck($zip->open($zipPath) === true, "$format ZIP invalid.");
        ovCheck($zip->locateName('IMAGE-CREDITS.json') !== false, "$format credits missing.");
        $assetFound = false; $localhost = false;
        for ($i = 0; $i < $zip->numFiles; $i++) {
            $name = $zip->getNameIndex($i);
            if (str_contains($name, 'assets/uigenesis/') && str_ends_with($name, '.jpg')) $assetFound = true;
            if (preg_match('/\.(html|jsx|php)$/', $name) && str_contains($zip->getFromIndex($i), 'http://localhost/generated-openverse/')) $localhost = true;
        }
        $zip->close();
        ovCheck($assetFound && !$localhost, "$format asset missing or localhost retained.");
    }
    ovCheck($paidImages === 0 && !DB::table('ai_usage_events')->where('operation', 'mockup_image')->exists(), 'Paid image generation occurred.');
    echo "PASS isolated MySQL: search, cache, ownership, fallback, SSRF input, single/multipage, regeneration, autosave/reopen, four ZIP formats, quota and no paid image calls.\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'FAIL '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine().' '.$e->getMessage()."\n");
    $failed = true;
} finally {
    if ($admin && $db && preg_match('/^uigov[a-f0-9]{12}$/D', $db) && $account && preg_match('/^uqov[a-f0-9]{12}$/D', $account)) {
        if ($createdDb) $admin->exec("DROP DATABASE \x60$db\x60");
        if ($createdUser) $admin->exec("DROP USER '$account'@'localhost'");
    }
}
exit(isset($failed) ? 1 : 0);
