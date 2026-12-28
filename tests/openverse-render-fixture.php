<?php

// Offline rendering of the live test's downloaded assets. No provider or database access.
ini_set('display_errors', '0');
ini_set('log_errors', '0');
$scratch = realpath(getenv('OPENVERSE_LIVE_SCRATCH') ?: '');
if (!$scratch || dirname($scratch) !== realpath(dirname(__DIR__).'/storage/app/private')
    || !preg_match('/^uig-ov-auth-[a-f0-9]{32}$/D', basename($scratch))) exit(1);
try {
    require dirname(__DIR__).'/vendor/autoload.php';
    $app = require dirname(__DIR__).'/bootstrap/app.php';
    $app->usePublicPath($scratch.'/public'); $app->useStoragePath($scratch.'/storage');
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
    config(['database.default' => 'disabled', 'database.connections' => []]);
    Illuminate\Support\Facades\Http::preventStrayRequests();
    $dom = new DOMDocument();
    $previous = libxml_use_internal_errors(true);
    $dom->loadHTMLFile($scratch.'/public/index.html', LIBXML_NONET);
    libxml_clear_errors(); libxml_use_internal_errors($previous);
    $service = new App\Services\OpenverseImages();
    $attach = new ReflectionMethod(App\Http\Controllers\AiMockupController::class, 'attachImage');
    $cards = '';
    foreach ($dom->getElementsByTagName('article') as $article) {
        $name = $article->getElementsByTagName('header')->item(0)?->textContent ?? '';
        $image = $article->getElementsByTagName('img')->item(0);
        $safe = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
        if (!$image) {
            $cards .= '<article><header>'.$safe.'</header><div class="chart"><i></i><i></i><i></i><i></i></div></article>';
            continue;
        }
        $relative = $image->getAttribute('src');
        $asset = $service->owned($relative, 'synthetic-auth-test');
        if (!$asset) throw new RuntimeException('Asset missing.');
        $page = $attach->invoke(new App\Http\Controllers\AiMockupController(), ['name' => 'Home', 'css' => '',
            'html' => '<section class="hero"><div class="copy"><small>Pratinjau desain</small><h2>'.$safe.'</h2>'
                .'<p>Contoh halaman utama untuk kategori ini.</p><button>Jelajahi</button></div><figure><img src="{{AI_IMAGE}}"></figure></section>'], $asset);
        $markup = str_replace(htmlspecialchars($asset['url'], ENT_QUOTES, 'UTF-8'), htmlspecialchars($relative, ENT_QUOTES, 'UTF-8'), $page['html']);
        $cards .= '<article><header>'.$safe.'</header>'.$markup.'</article>';
    }
    $html = '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'
        .'*{box-sizing:border-box}body{margin:0;background:#eef2f7;color:#172338;font:16px system-ui}main{max-width:1300px;margin:auto;padding:24px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}'
        .'article{min-width:0;container-type:inline-size;background:white;border:1px solid #cbd5e1;border-radius:16px;overflow:hidden}header{padding:12px 18px;background:#f8fafc;border-bottom:1px solid #e2e8f0;font-weight:650}'
        .'.hero{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:16px;padding:20px;min-height:270px}.copy{min-width:0}small{color:#4f46e5}h2{font-size:clamp(24px,5cqw,40px);line-height:1.1;margin:8px 0}p{color:#526079;font-size:14px}button{background:#4f46e5;color:white;border:0;border-radius:8px;padding:9px 15px}'
        .'figure{margin:0;min-width:0}figure img{display:block;width:100%;aspect-ratio:1.6;object-fit:cover;border-radius:12px}.chart{display:flex;align-items:end;gap:6%;padding:10%;height:270px}.chart i{width:15%;height:55%;background:#6366f1}.chart i:nth-child(2n){height:80%}'
        .'@container(max-width:480px){.hero{grid-template-columns:1fr;padding:14px;gap:12px}.copy p{margin:6px 0}}@media(max-width:600px){main{grid-template-columns:1fr;padding:12px;gap:12px}}</style><main>'.$cards.'</main></html>';
    file_put_contents($scratch.'/public/index.html', $html);
    echo json_encode(['fixture_rendered' => true, 'network' => false]).PHP_EOL;
} catch (Throwable) {
    fwrite(STDERR, "Offline rendering failed.\n"); exit(1);
}
