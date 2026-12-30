<?php
// Menyiapkan halaman untuk pemeriksaan browser.
// Render the real dashboard view with synthetic data and no database connection.
require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['session.driver' => 'array', 'cache.default' => 'array', 'view.compiled' => getenv('STAGE4B_VIEW_CACHE')]);
$app->instance('request', Illuminate\Http\Request::create('http://127.0.0.1/dashboard'));
$app->make('session')->driver()->start();
echo view('dashboard', [
    'user' => ['name' => 'Pengguna Uji', 'email' => 'uji@example.test'], 'userId' => 'fixture-user',
    'usage' => ['used' => 0, 'limit' => 5, 'plan' => 'free'],
    'projects' => [], 'drafts' => [], 'stats' => ['palettes' => 0, 'mockups' => 0, 'exports' => 0],
])->render();
