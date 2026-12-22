<?php
// No migrations. All tables below exist only in a private SQLite memory connection.
require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Http;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\Request;
use App\Support\MultipleDraftManager;

config([
    'database.default' => 'palette_test',
    'database.connections' => ['palette_test' => ['driver' => 'sqlite', 'database' => ':memory:', 'prefix' => '']],
    'session.driver' => 'array', 'cache.default' => 'array',
]);
Http::preventStrayRequests();
$databases = DB::select('PRAGMA database_list');
if (count($databases) !== 1 || $databases[0]->file !== '') throw new RuntimeException('Expected in-memory database.');
Schema::create('users', function (Blueprint $t) {
    $t->string('id')->primary(); $t->string('email_verified_at')->nullable();
    $t->string('plan')->default('free'); $t->integer('mockups_used')->default(0);
});
Schema::create('id_sequences', function (Blueprint $t) {
    $t->string('prefix')->primary(); $t->integer('next_value');
});
Schema::create('design_styles', function (Blueprint $t) {
    $t->string('id')->primary(); $t->string('code'); $t->string('name');
    $t->string('description'); $t->boolean('is_active'); $t->timestamps();
});
Schema::create('palettes', function (Blueprint $t) {
    $t->string('id')->primary(); $t->string('user_id')->nullable(); $t->string('design_style_id');
    $t->string('name'); $t->string('source'); $t->timestamps();
});
Schema::create('palette_colors', function (Blueprint $t) {
    $t->string('palette_id'); $t->string('role'); $t->string('hex_value'); $t->timestamps();
});
Schema::create('user_drafts', function (Blueprint $t) {
    $t->id(); $t->string('user_id'); $t->string('project_id')->nullable();
    $t->unsignedBigInteger('revision'); $t->text('payload'); $t->timestamps();
});
Schema::create('activity_logs', function (Blueprint $t) {
    $t->id(); $t->string('user_id'); $t->string('project_id')->nullable();
    $t->string('action'); $t->text('metadata'); $t->timestamp('created_at');
});
DB::table('users')->insert(['id' => 'palette-user', 'email_verified_at' => '2026-01-01']);
DB::table('id_sequences')->insert([['prefix' => 'DST', 'next_value' => 0], ['prefix' => 'PAL', 'next_value' => 0]]);
$colors = ['primary' => '#2855a5', 'secondary' => '#849cce', 'accent' => '#e49b45', 'background' => '#edf2fc', 'text' => '#192a48'];
$request = Request::create('/palettes', 'POST', ['name' => 'Uji', 'style' => 'modern', 'source' => 'custom', 'colors' => $colors]);
$session = new Illuminate\Session\Store('test', new Illuminate\Session\ArraySessionHandler(120));
$session->start(); $session->put('uig_user_id', 'palette-user'); $request->setLaravelSession($session);
$app->instance('request', $request);
$response = (new App\Http\Controllers\StorePaletteController)($request);
$id = $response->getData(true)['palette_id'];
if (DB::table('palette_colors')->where('palette_id', $id)->count() !== 5) throw new RuntimeException('Missing colors.');
foreach ($colors as $role => $color) {
    if (DB::table('palette_colors')->where('palette_id', $id)->where('role', $role)->value('hex_value') !== strtoupper($color))
        throw new RuntimeException('Color mismatch: '.$role);
}
$payload = ['flowStep' => 'palette', 'paletteUi' => ['version' => 2, 'selected' => 8,
    'source' => 'community', 'overrides' => ['modern:8' => ['name' => 'Uji', 'colors' => $colors]]]];
$draft = MultipleDraftManager::create('palette-user', $payload, null, (string) Illuminate\Support\Str::uuid())['draft'];
$restored = MultipleDraftManager::format(MultipleDraftManager::draft('palette-user', $draft['draft_id'], false));
if ($restored['payload']['paletteUi']->overrides->{'modern:8'}->colors->background !== $colors['background'])
    throw new RuntimeException('Draft palette did not round-trip.');

config(['cloudflare.account_id' => 'test', 'cloudflare.api_token' => 'test', 'cloudflare.workers_ai_model' => 'test']);
$scenario = 'invalid';
Http::fake(function () use (&$scenario, $colors) {
    if ($scenario === 'unavailable') return Http::response([], 503);
    $p = ['name' => 'Uji', 'colors' => $colors];
    return Http::response(['result' => ['response' => ['palettes' => $scenario === 'invalid'
        ? [['name' => 'Rusak', 'colors' => []], $p, $p] : [$p, $p, $p]]]]);
});
foreach (['invalid', 'duplicate', 'unavailable'] as $scenario) {
    $aiRequest = Request::create('/ai/palette', 'POST', ['style' => 'modern', 'category' => 'commerce']);
    $aiRequest->setLaravelSession($session); $app->instance('request', $aiRequest);
    $result = (new App\Http\Controllers\AiPaletteController)($aiRequest);
    if ($result->getStatusCode() !== 502) throw new RuntimeException('AI rejection failed: '.$scenario);
}
echo "LULUS: palet, draft SQLite in-memory, dan penolakan respons AI simulasi.\n";
