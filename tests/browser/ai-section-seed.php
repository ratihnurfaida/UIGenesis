<?php
// Menyiapkan data dan skema untuk pengujian terisolasi.
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';

use App\Support\MultipleDraftManager;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Support\IsolatedDraftDatabase;

try {
    IsolatedDraftDatabase::boot();
    $id = getenv('DRAFT_BROWSER_USER');
    if (getenv('SECTION_TEST_SIMULATION') !== '1' || !preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', (string) $id))
        throw new RuntimeException('Explicit synthetic account required.');
    if (($argv[1] ?? '') === 'cleanup') {
        $user = DB::table('users')->where('id', $id)->where('email', $id.'@example.invalid')->first();
        if (!$user) throw new RuntimeException('Synthetic account not found.');
        DB::transaction(function () use ($id) {
            DB::table('user_drafts')->where('user_id', $id)->delete();
            DB::table('activity_logs')->where('user_id', $id)->delete();
            DB::table('users')->where('id', $id)->where('email', $id.'@example.invalid')->delete();
        });
    } else {
        DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
            'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT),
            'mockups_used' => 0,
            'email_verified_at' => now(),
            'created_at' => now(), 'updated_at' => now()]);
        $brief = ['name' => 'Section fixture', 'category' => 'commerce', 'style' => 'modern',
            'site_structure' => 'multi_page', 'generationMode' => 'ai', 'pages' => ['Home'], 'features' => []];
        $payload = ['editingId' => null, 'flowStep' => 'finished', 'appBrief' => $brief,
            'state' => ['projectId' => null,
            'brand' => 'Section fixture',
            'type' => 'maribertemu',
            'currentPage' => 'Home',
                'templateReady' => false, 'application' => [...$brief, 'aiMockup' => [
                    'generationComplete' => true, 'isGenerating' => false, 'pages' => [['name' => 'Home',
                        'html' => '<section class="hero"><h1>Judul awal</h1><p>Isi hero</p><button><span>Mulai</span></button><img alt="Ilustrasi"></section><section class="product-grid"><h2>Produk</h2></section><section class="pricing"><h2>Harga</h2></section><p class="outside">Tanpa area</p>',
                        'css' => 'section{padding:24px}h1,h2{color:#3344aa}']]]]]];
        // Optional offline copy. Only temporary review snapshots are accepted.
        if ($snapshotPath = getenv('UIG_EDITOR_REVIEW_SNAPSHOT')) {
            $resolved = realpath($snapshotPath);
            if (!$resolved || !str_starts_with($resolved, realpath(sys_get_temp_dir()).DIRECTORY_SEPARATOR)
                || !preg_match('/^uig-editor-review-[a-f0-9]{32}$/D', basename(dirname($resolved)))
                || !preg_match('/^(draft|design)-[0-9]+\.json$/D', basename($resolved))) {
                throw new RuntimeException('Invalid review snapshot location.');
            }
            $copy = json_decode(file_get_contents($resolved), true, 512, JSON_THROW_ON_ERROR);
            $pages = $copy['application']['aiMockup']['pages'] ?? [];
            if (!$pages) throw new RuntimeException('Review snapshot has no pages.');
            // Serve local assets from the test server instead of the main app.
            foreach ($pages as &$page) {
                foreach (['html', 'css'] as $field) {
                    if (isset($page[$field]) && is_string($page[$field])) {
                        $page[$field] = str_replace('http://127.0.0.1:8000/assets/', '/assets/', $page[$field]);
                    }
                }
            }
            unset($page);
            $brief['pages'] = array_column($pages, 'name');
            $brief['site_structure'] = $copy['application']['site_structure'] ?? 'multi_page';
            $payload['appBrief'] = $brief;
            $payload['state']['type'] = $copy['type'] ?? 'design';
            $payload['state']['colors'] = $copy['colors'] ?? [];
            $payload['state']['font'] = $copy['font'] ?? 'Inter';
            $payload['state']['currentPage'] = $brief['pages'][0];
            $payload['state']['application'] = [...$brief, 'aiMockup' => [
                'generationComplete' => true, 'isGenerating' => false, 'pages' => $pages,
            ]];
        }
        MultipleDraftManager::create($id, $payload, null, (string) Str::uuid());
    }
    echo "Synthetic section fixture prepared or removed.\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Section fixture failed: '.get_class($e)."\n");
    exit(1);
}
