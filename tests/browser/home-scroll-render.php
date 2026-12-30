<?php
// Menyiapkan halaman untuk pemeriksaan browser.
// Render the landing page with an in-memory session for browser checks.
require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['session.driver' => 'array',
    'cache.default' => 'array',
    'view.compiled' => getenv('HOME_SCROLL_VIEW_CACHE')]);
$app->instance('request', Illuminate\Http\Request::create('http://127.0.0.1/'));
$app->make('session')->driver()->start();
echo view('home', ['account' => null])->render();
