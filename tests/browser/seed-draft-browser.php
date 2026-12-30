<?php
// Menyiapkan data dan skema untuk pengujian terisolasi.

require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    $id = getenv('DRAFT_BROWSER_USER');
    if (!is_string($id) || !preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)) throw new RuntimeException('Invalid synthetic ID');
    Illuminate\Support\Facades\DB::table('users')->insert([
        'id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
        'password' => password_hash(getenv('DRAFT_BROWSER_PHASE') === 'final' ? getenv('DRAFT_BROWSER_TOKEN') : bin2hex(random_bytes(16)), PASSWORD_BCRYPT),
        'email_verified_at' => now(), 'mockups_used' => 0, 'created_at' => now(), 'updated_at' => now(),
    ]);
    $other = 'USR-BROWSER-'.bin2hex(random_bytes(6));
    Illuminate\Support\Facades\DB::table('users')->insert([
        'id' => $other, 'username' => $other, 'email' => $other.'@example.invalid',
        'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT),
        'email_verified_at' => now(), 'mockups_used' => 0, 'created_at' => now(), 'updated_at' => now(),
    ]);
    $brief = ['name' => 'AI fixture', 'category' => 'portfolio', 'style' => 'modern',
        'site_structure' => 'multi_page', 'generationMode' => 'ai', 'pages' => ['Home'], 'features' => []];
    $payload = ['editingId' => null, 'flowStep' => 'finished', 'appBrief' => $brief,
        'state' => ['projectId' => null, 'brand' => 'AI fixture', 'type' => 'maribertemu', 'currentPage' => 'Home',
            'templateReady' => false, 'application' => [...$brief, 'aiMockup' => [
                'generationComplete' => true, 'isGenerating' => false,
                'pages' => [['name' => 'Home',
                'html' => '<main><h1>Fixture AI</h1></main>',
                'css' => 'body{margin:0;background:#e8edff;font-family:system-ui}main{min-height:100vh;display:grid;place-items:center}h1{font-size:72px;color:#3344aa}']],
            ]]]];
    App\Support\MultipleDraftManager::create($id, $payload, null, (string) Illuminate\Support\Str::uuid());
    $paletteBrief = [...$brief, 'name' => 'Palette fixture'];
    $colors = ['primary' => '#3344AA',
        'secondary' => '#AABBCC',
        'accent' => '#CC7744',
        'background' => '#FFFFFF',
        'text' => '#222222'];
    $palettePayload = ['editingId' => null, 'flowStep' => 'palette', 'appBrief' => $paletteBrief,
        'state' => ['brand' => 'Palette fixture', 'projectId' => null, 'type' => 'maribertemu'],
        'paletteUi' => ['choices' => [0, 1, 2], 'aiChoices' => [
            ['name' => 'Fixture A', 'colors' => $colors], ['name' => 'Fixture B', 'colors' => $colors],
            ['name' => 'Fixture C', 'colors' => $colors]], 'selected' => 0, 'source' => 'ai', 'overrides' => []]];
    App\Support\MultipleDraftManager::create($id, $palettePayload, null, (string) Illuminate\Support\Str::uuid());
    if (in_array(getenv('DRAFT_BROWSER_PHASE'), ['dashboard', 'final'], true)) {
        $request = function (array $body) use ($id) {
            $request = Illuminate\Http\Request::create('/', 'POST', $body);
            $session = new Illuminate\Session\Store('browser-fixture', new Illuminate\Session\ArraySessionHandler(120));
            $session->start();
            $session->put('uig_user_id', $id);
            $request->setLaravelSession($session);
            return $request;
        };
        $template = ['name' => 'Template tersimpan', 'brand' => 'Template tersimpan', 'type' => 'maribertemu',
            'font' => 'Inter', 'radius' => 'rounded', 'mode' => 'light', 'colors' => $colors,
            'application' => ['generationMode' => 'template', 'category' => 'portfolio', 'style' => 'modern',
                'site_structure' => 'multi_page', 'pages' => ['Home', 'Portfolio'], 'features' => ['Search']]];
        $controller = new App\Http\Controllers\ProjectController;
        foreach (['Template tersimpan', 'Template perubahan'] as $name) {
            $body = [...$template,
                'name' => $name,
                'brand' => $name,
                'request_id' => (string) Illuminate\Support\Str::uuid()];
            $response = $controller->store($request($body));
            $project = $response->getData(true)['project'];
            if (!Illuminate\Support\Facades\DB::table('projects')->where('id', $project['id'])->where('user_id', $id)->exists()) {
                throw new RuntimeException('Synthetic project ownership mismatch.');
            }
            if ($name === 'Template perubahan') {
                $linkedPayload = ['editingId' => $project['id'],
                    'flowStep' => 'finished',
                    'appBrief' => $body['application'],
                    'state' => [...$project, 'projectId' => $project['id'], 'brand' => 'Perubahan lokal']];
                App\Support\MultipleDraftManager::create($id, $linkedPayload, $project['id'], (string) Illuminate\Support\Str::uuid());
            }
        }
    }
    $foreign = App\Support\MultipleDraftManager::create($other, $payload, null, (string) Illuminate\Support\Str::uuid());
    file_put_contents(getenv('DRAFT_TEST_DIR').'/browser-fixtures.json', json_encode(['foreignDraft' => $foreign['draft']['draft_id']], JSON_THROW_ON_ERROR));
    echo "Synthetic browser account created.\n";
} catch (Throwable $e) {
    $detail = $e instanceof Illuminate\Validation\ValidationException ? ' fields: '.implode(',', array_keys($e->errors())) : '';
    $where = array_map(fn ($f) => ($f['class'] ?? '').'::'.($f['function'] ?? ''), array_slice($e->getTrace(), 0, 8));
    fwrite(STDERR, 'Synthetic browser account setup failed: '.get_class($e).$detail.' '.implode(' > ', $where)."\n");
    exit(1);
}
