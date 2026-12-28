<?php
// Run only from the guarded browser harness. All database writes are rolled back.
require getcwd().'/vendor/autoload.php';
require_once getcwd().'/tests/Support/IsolatedPrototypeDatabase.php';

use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectExportController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Support\IsolatedPrototypeDatabase;

IsolatedPrototypeDatabase::boot();
$dir = getenv('DRAFT_TEST_DIR').'/'.getenv('DRAFT_SECTION_STORAGE');
if (getenv('SECTION_TEST_SIMULATION') !== '1' || !preg_match('/^section-run-[a-f0-9]{32}$/D', getenv('DRAFT_SECTION_STORAGE') ?: '')
    || !is_file($dir.'/prototype-export.html')) exit(1);
// Exercise the real export policy with synthetic subscription state.
$subscriptions = new class {
    public bool $pro = false;
    public function current(string $user): ?object { return $this->pro ? (object) ['active' => true] : null; }
};
app()->instance(App\Support\SimulatedSubscriptions::class, $subscriptions);
$files = [];
DB::beginTransaction();
try {
    $id = 'USR-BROWSER-'.bin2hex(random_bytes(6));
    DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
        'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'mockups_used' => 0,
        'email_verified_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
    $request = static function (array $body) use ($id) {
        $r = Request::create('/', 'POST', $body);
        $s = new Illuminate\Session\Store('prototype-test', new Illuminate\Session\ArraySessionHandler(120));
        $s->start(); $s->put('uig_user_id', $id); $r->setLaravelSession($s);
        return $r;
    };
    $payload = ['name' => 'Prototype export fixture', 'brand' => 'Prototype export fixture', 'type' => 'kindergarten',
        'font' => 'Inter', 'radius' => 'rounded', 'mode' => 'light', 'request_id' => (string) Str::uuid(),
        'colors' => ['primary' => '#3344aa', 'secondary' => '#aabbcc', 'accent' => '#cc7744', 'background' => '#ffffff', 'text' => '#222222'],
        'application' => ['generationMode' => 'ai', 'category' => 'education', 'style' => 'modern', 'site_structure' => 'multi_page', 'pages' => ['Home', 'Product'], 'features' => [], 'prototypePageLabels' => ['Product' => 'Produk baru']],
        'customPages' => ['Home' => '<button data-uig-interaction="{&quot;action&quot;:&quot;page&quot;,&quot;target&quot;:&quot;Product&quot;}">Product</button>']];
    $project = (new ProjectController)->store($request($payload))->getData(true)['project']['id'];
    $snapshot = json_decode(DB::table('project_versions')->where('project_id', $project)->value('snapshot'), true, 512, JSON_THROW_ON_ERROR);
    if (($snapshot['application']['prototypePageLabels']['Product'] ?? null) !== 'Produk baru'
        || !str_contains($snapshot['customPages']['Home'] ?? '', 'data-uig-interaction')) {
        throw new RuntimeException('Project interaction was not preserved.');
    }
    echo "PASS project interaction snapshot\n";
    $html = file_get_contents($dir.'/prototype-export.html');
    foreach (['react', 'next'] as $format) {
        $denied = (new ProjectExportController)->exportCurrent($request(['exportHtml' => $html]), $project, $format);
        if ($denied->getStatusCode() !== 403) throw new RuntimeException('Free export was not denied.');
    }
    foreach (['html', 'laravel'] as $format) {
        if (!App\Support\PlanPolicy::canExport('free', $format)) throw new RuntimeException('Free export policy failed.');
    }
    echo "PASS Free export restrictions\n";
    $subscriptions->pro = true;
    foreach (['html', 'laravel', 'react', 'next'] as $format) {
        $response = (new ProjectExportController)->exportCurrent($request(['exportHtml' => $html]), $project, $format);
        ob_start(); $response->sendContent(); $bytes = ob_get_clean();
        $file = tempnam($dir, 'prototype-zip-'); $files[] = $file; file_put_contents($file, $bytes);
        if (getenv('UIG_PROTOTYPE_RUNTIME_EXPORT') === '1') {
            // The guarded runner owns and removes this isolated temporary directory.
            copy($file, $dir.'/'.$format.'.zip');
        }
        $zip = new ZipArchive;
        if ($zip->open($file) !== true) throw new RuntimeException('Invalid ZIP');
        $entry = ['html' => 'index.html', 'laravel' => 'resources/views/uigenesis-preview.blade.php', 'react' => 'src/App.jsx', 'next' => 'app/page.jsx'][$format];
        $source = $zip->getFromName($entry);
        if (!is_string($source) || !str_contains($source, 'UIGENESIS_PROTOTYPE_RUNTIME') || !str_contains($source, 'Product')) throw new RuntimeException('Missing prototype runtime in '.$format);
        if ($format === 'html') file_put_contents($dir.'/runtime-html.html', $source);
        if ($format === 'laravel') {
            $compiled = tempnam($dir, 'prototype-blade-');
            $files[] = $compiled;
            file_put_contents($compiled, app('blade.compiler')->compileString($source));
            ob_start();
            include $compiled;
            $rendered = ob_get_clean();
            file_put_contents($dir.'/runtime-blade.html', $rendered);
        }
        $zip->close(); echo "PASS ZIP $format prototype runtime\n";
    }
} catch (Throwable $error) {
    fwrite(STDERR, 'Prototype export test failed: '.get_class($error)."\n");
    $failed = true;
} finally {
    DB::rollBack();
    foreach ($files as $file) if (is_file($file)) unlink($file);
}
if (!empty($failed)) exit(1);
