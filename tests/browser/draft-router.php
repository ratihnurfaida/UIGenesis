<?php
// Menyediakan rute khusus pengujian terisolasi.

// Local browser-test router. Never serve this file through the application web server.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$colorTest = getenv('COLOR_TEST_SIMULATION') === '1';
$imageTest = getenv('IMAGE_TEST_INTEGRATION') === '1';
$sectionTest = getenv('SECTION_TEST_SIMULATION') === '1';
$planTest = getenv('PLAN_BROWSER_TEST') === '1';
$mobilePage = getenv('UIG_MOBILE_TEST') === '1'
    && ($_SERVER['REQUEST_METHOD'] ?? '') === 'GET'
    && preg_match('#^/(?:register|forgot-password|reset-password/mobile-fixture|subscription|subscription/checkout/pro|plan-usage|subscription/payments/SIM-[A-Z0-9]{26}(?:/status)?)$#D', $path);
if ($imageTest && preg_match('#^/__draft_test/images/(portrait|landscape|square)\.(png|jpg|webp)$#D', $path, $match)) {
    if (!getenv('DRAFT_BROWSER_TOKEN') || !hash_equals(getenv('DRAFT_BROWSER_TOKEN'), $_SERVER['HTTP_X_DRAFT_TEST_TOKEN'] ?? '')) {
        http_response_code(403);
        exit;
    }
    $asset = getenv('DRAFT_TEST_DIR').'/image-fixtures/'.$match[1].'.'.$match[2];
    if (!is_file($asset)) { http_response_code(404);
    exit; }
    header('Content-Type: '.(['png' => 'image/png', 'jpg' => 'image/jpeg', 'webp' => 'image/webp'][$match[2]]));
    readfile($asset);
    exit;
}
if ($imageTest && preg_match('#^/uploads/uigenesis/(USR-BROWSER-[a-f0-9]{12})/([a-f0-9-]+\.(?:png|jpe?g|webp))$#D', $path, $match)) {
    if ($match[1] !== getenv('DRAFT_BROWSER_USER')) { http_response_code(403);
    exit; }
    $asset = getenv('DRAFT_TEST_DIR').'/browser-storage/public/uploads/uigenesis/'.$match[1].'/'.$match[2];
    if (!is_file($asset)) { http_response_code(404);
    exit; }
    header('Content-Type: '.(['png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'webp' => 'image/webp'][pathinfo($asset, PATHINFO_EXTENSION)]));
    readfile($asset);
    exit;
}
if ($imageTest && str_starts_with($path, '/uploads/')) { http_response_code(404);
exit; }
if ($colorTest && str_starts_with($path, '/generated-ai/')) {
    $base = realpath(getenv('DRAFT_TEST_DIR').'/browser-storage/public');
    $asset = $base ? realpath($base.$path) : false;
    if (!$asset || !str_starts_with($asset, $base.DIRECTORY_SEPARATOR) || !is_file($asset)) {
        http_response_code(404);
        exit;
    }
    header('Content-Type: image/jpeg');
    readfile($asset);
    exit;
}
$public = realpath(dirname(__DIR__, 2).'/public');
if (getenv('UIG_MOBILE_TEST') === '1' && $path === '/favicon.ico') { http_response_code(204);
exit; }
$file = realpath($public.$path);
if (getenv('UIG_MOBILE_TEST') === '1' && str_starts_with($path, '/assets/template-sites/')
    && $file && str_starts_with($file, $public.DIRECTORY_SEPARATOR.'assets'.DIRECTORY_SEPARATOR.'template-sites'.DIRECTORY_SEPARATOR)
    && is_dir($file) && is_file($file.DIRECTORY_SEPARATOR.'index.html')) {
    return false;
}
if ($file && str_starts_with($file, $public.DIRECTORY_SEPARATOR) && is_file($file) && $path !== '/index.php') {
    return false;
}
if (!getenv('DRAFT_BROWSER_TOKEN') || !hash_equals(getenv('DRAFT_BROWSER_TOKEN'), $_SERVER['HTTP_X_DRAFT_TEST_TOKEN'] ?? '')
    || !$mobilePage && !(getenv('PAYMENT_TEST_SIMULATION') === '1' && preg_match('#^/subscription/payments(?:/SIM-[A-Z0-9]{26}(?:/(?:cancel|status))?)?$#D', $path)) && !($planTest && $path === '/plan-usage') && !($imageTest && $path === '/user-assets/images') && !($colorTest && $path === '/mockup-usage') && !($sectionTest && preg_match('#^/ai/(?:section|element)/(preview|confirm)$#D', $path)) && !preg_match($colorTest
        ? '#^/(?:|dashboard|login|logout|user-drafts(?:/\d+)?|projects(?:/PRJ-\d+(?:/export/(?:html|react|next|laravel))?)?|palettes|activity|ai/(?:palette|mockup)|__draft_test/(?:login|expire))$#D'
        : '#^/(?:|dashboard|prototype/bundle-source|subscription/checkout/pro|login|logout|user-drafts(?:/\d+)?|projects(?:/PRJ-\d+(?:/export/(?:html|react|next|laravel))?)?|palettes|activity|__draft_test/(?:login|expire))$#D', $path)) {
    http_response_code(403);
    exit;
}
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';
try {
    if ($sectionTest && getenv('UIG_PROTOTYPE_PLAN_TEST') === '1') {
        require_once dirname(__DIR__).'/Support/IsolatedPrototypeDatabase.php';
        Tests\Support\IsolatedPrototypeDatabase::boot();
    } elseif ($planTest) {
        require_once dirname(__DIR__).'/Support/IsolatedPlanDatabase.php';
        Tests\Support\IsolatedPlanDatabase::boot();
    } else {
        Tests\Support\IsolatedDraftDatabase::boot();
    }
    if ($sectionTest) {
        // The synthetic provider never calls AI. This browser fixture targets
        // editor behavior on an older isolated draft database without budget tables.
        // Budget middleware is covered separately by MySQL integration tests.
        app()->bind(App\Http\Middleware\GuardAiRequest::class, static fn () => new class {
            public function handle(Illuminate\Http\Request $request, Closure $next, string $operation)
            {
                if (!preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', (string) $request->session()->get('uig_user_id'))) abort(403);
                return $next($request);
            }
        });
        app()->instance(App\Support\AiElementProvider::class, new class extends App\Support\AiElementProvider {
            // Meminta usulan perubahan dari provider AI.
            public function propose(array $target, string $instruction): array
            {
                return ['text' => $target['textEditable'] ? 'Teks elemen uji' : null,
                    'styles' => [['property' => 'color', 'value' => '#123456']]];
            }
            // Meminta usulan perubahan untuk section terpilih.
            public function proposeSection(array $target, string $instruction): array
            {
                $leaves = array_values(array_filter($target['nodes'], fn ($node) => isset($node['text'])));
                $leaf = $leaves[0] ?? null;
                if (!$leaf) throw new RuntimeException('No editable fixture target.');
                $value = match ($target['kind']) {
                    'product-grid' => 'Produk hasil AI uji',
                    'pricing' => 'Harga hasil AI uji',
                    default => 'Judul hasil AI uji',
                };
                $operations = [
                    ['type' => 'text', 'target' => $leaf['id'], 'property' => '', 'value' => $value],
                    ['type' => 'style', 'target' => $leaf['id'], 'property' => 'color', 'value' => '#123456'],
                ];
                if (isset($leaves[1])) $operations[] = ['type' => 'text', 'target' => $leaves[1]['id'],
                    'property' => '', 'value' => 'Isi hasil AI uji'];
                return ['operations' => $operations];
            }
        });
    }
    $storage = getenv('DRAFT_TEST_DIR').'/browser-storage';
    if (getenv('PLAN_BROWSER_TEST') === '1') {
        $token = getenv('DRAFT_BROWSER_TOKEN') ?: '';
        if (!preg_match('/^[a-f0-9]{32}$/D', $token)) throw new RuntimeException('Invalid plan test token.');
        $storage = getenv('DRAFT_TEST_DIR').'/plan-browser-'.$token;
    }
    if ($sectionTest) {
        $suffix = getenv('DRAFT_SECTION_STORAGE') ?: '';
        if (!preg_match('/^section-run-[a-f0-9]{32}$/D', $suffix)) throw new RuntimeException('Invalid section test storage.');
        $storage = getenv('DRAFT_TEST_DIR').'/'.$suffix;
    }
    app()->useStoragePath($storage);
    if ($colorTest) {
        app()->usePublicPath($storage.'/public');
        require __DIR__.'/color-provider-fake.php';
    }
    config([
        'app.debug' => false, 'session.driver' => 'file', 'session.files' => $storage.'/framework/sessions',
        'session.cookie' => 'uig_draft_browser_test', 'session.secure' => false,
        'view.compiled' => $storage.'/framework/views',
        'logging.default' => 'stderr', 'cache.default' => 'array',
    ]);
    Illuminate\Support\Facades\Route::middleware('web')->get('/__draft_test/login', function (Illuminate\Http\Request $request) {
        $id = getenv('SUBSCRIPTION_UI_TEST') === '1' && $request->query('account') === 'pro'
            ? getenv('DRAFT_BROWSER_PRO_USER') : getenv('DRAFT_BROWSER_USER');
        if (!is_string($id) || !preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)) {
            abort(403);
        }
        $user = Illuminate\Support\Facades\DB::table('users')->where('id', $id)->where('email', $id.'@example.invalid')->first();
        if (!$user) abort(403);
        $request->session()->regenerate();
        $request->session()->put('uig_user_id', $id);
        $request->session()->put('uig_user', ['name' => $user->username,
            'email' => $user->email,
            'plan' => 'Free']);
        return redirect('/dashboard#generator');
    });
    Illuminate\Support\Facades\Route::middleware('web')->post('/__draft_test/expire', function (Illuminate\Http\Request $request) {
        $request->session()->forget(['uig_user_id', 'uig_user']);
        return response()->json(['ok' => true]);
    });
    app()->handleRequest(Illuminate\Http\Request::capture());
} catch (Throwable $e) {
    if ($sectionTest) error_log('Section test router: '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine());
    http_response_code(500);
    echo 'Isolated browser test failed.';
}
