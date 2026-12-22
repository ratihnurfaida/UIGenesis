<?php

// Isolated controller and draft persistence checks. No application migrations.
require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use App\Support\MultipleDraftManager;

config([
    'database.default' => 'image_audit',
    'database.connections' => ['image_audit' => ['driver' => 'sqlite', 'database' => ':memory:', 'prefix' => '']],
    'session.driver' => 'array', 'cache.default' => 'array',
]);
Http::preventStrayRequests();
$connection = DB::connection('image_audit');
$databases = $connection->select('PRAGMA database_list');
if (count($databases) !== 1 || $databases[0]->file !== '') throw new RuntimeException('Database must be in memory.');
Schema::create('users', fn (Blueprint $t) => $t->string('id')->primary());
Schema::create('user_drafts', function (Blueprint $t) {
    $t->id(); $t->string('user_id'); $t->string('project_id')->nullable();
    $t->unsignedBigInteger('revision'); $t->text('payload'); $t->timestamps();
});
Schema::create('activity_logs', function (Blueprint $t) {
    $t->id(); $t->string('user_id'); $t->string('project_id')->nullable();
    $t->string('action'); $t->text('metadata'); $t->timestamp('created_at');
});
DB::table('users')->insert([['id' => 'audit-a'], ['id' => 'audit-b']]);

function checkAudit(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}

$directory = sys_get_temp_dir().DIRECTORY_SEPARATOR.'uig-image-audit-'.bin2hex(random_bytes(12));
mkdir($directory.'/public', 0700, true);
$app->usePublicPath($directory.'/public');
try {
    $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXuoAAAAASUVORK5CYII=');
    file_put_contents($directory.'/input.png', $png);
    $request = Request::create('http://localhost/user-assets/images', 'POST', [], [], [
        'image' => new UploadedFile($directory.'/input.png', 'input.png', 'image/png', null, true),
    ]);
    $session = new Illuminate\Session\Store('audit', new Illuminate\Session\ArraySessionHandler(120));
    $session->start(); $session->put('uig_user_id', 'audit-a');
    $request->setLaravelSession($session);
    $app->instance('request', $request);
    $response = (new App\Http\Controllers\UserAssetController)($request);
    $url = $response->getData(true)['url'];
    $filename = basename(parse_url($url, PHP_URL_PATH));
    $stored = $directory.'/public/uploads/uigenesis/audit-a/'.$filename;
    checkAudit($response->getStatusCode() === 201 && is_file($stored), 'Upload did not store.');
    checkAudit(hash_file('sha256', $stored) === hash('sha256', $png), 'Upload bytes changed.');
    $payload = ['state' => ['type' => 'pendoporasa', 'customPages' => ['Home' => '<img src="'.$url.'">']]];
    $first = MultipleDraftManager::create('audit-a', $payload, null, (string) Illuminate\Support\Str::uuid())['draft'];
    $other = MultipleDraftManager::create('audit-b', $payload, null, (string) Illuminate\Support\Str::uuid())['draft'];
    $payload['state']['customPages']['Home'] = '<img src="'.$url.'" style="object-fit:cover">';
    $updated = MultipleDraftManager::update('audit-a', $first['draft_id'], $first['revision'], $payload, null, (string) Illuminate\Support\Str::uuid())['draft'];
    $restored = MultipleDraftManager::format(MultipleDraftManager::draft('audit-a', $first['draft_id'], false));
    checkAudit($updated['revision'] === 2 && $restored['revision'] === 2, 'Revision did not persist.');
    checkAudit($restored['payload']['state']->customPages->Home === $payload['state']['customPages']['Home'], 'Image markup did not persist.');
    checkAudit(MultipleDraftManager::format(MultipleDraftManager::draft('audit-b', $other['draft_id'], false))['revision'] === 1, 'Drafts mixed.');
    echo "LULUS: upload controller, file bytes, SQLite draft update and recovery, account isolation.\n";
} finally {
    // Remove only files and directories created by this test.
    if (isset($stored) && is_file($stored)) unlink($stored);
    if (is_file($directory.'/input.png')) unlink($directory.'/input.png');
    foreach (['/public/uploads/uigenesis/audit-a','/public/uploads/uigenesis','/public/uploads','/public',''] as $suffix) {
        if (is_dir($directory.$suffix)) rmdir($directory.$suffix);
    }
}
