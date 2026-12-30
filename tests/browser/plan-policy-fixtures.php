<?php
// Menyiapkan data dan skema untuk pengujian terisolasi.

require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedPlanDatabase.php';

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

try {
    Tests\Support\IsolatedPlanDatabase::boot();
    if (Artisan::call('migrate', ['--database' => 'plan_test',
        '--force' => true]) !== 0) throw new RuntimeException('Isolated migration failed.');
    $ids = [getenv('DRAFT_BROWSER_USER'), getenv('DRAFT_BROWSER_PRO_USER')];
    foreach ($ids as $id) {
        if (!is_string($id) || !preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)) throw new RuntimeException('Invalid fixture identity.');
    }
    if ($ids[0] === $ids[1]) throw new RuntimeException('Duplicate fixture identity.');
    DB::transaction(function () use ($ids) {
        $plan = DB::table('plans')->where('code', 'pro')->first();
        $planId = $plan->id ?? 'PLN-900001';
        if (!$plan) DB::table('plans')->insert(['id' => $planId,
            'code' => 'pro',
            'name' => 'Pro',
            'price' => config('plans.pro.price'),
            'quota_limit' => config('plans.pro.generations'),
            'quota_period' => 'monthly',
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now()]);
        foreach ($ids as $id) DB::table('users')->insert(['id' => $id,
            'username' => $id,
            'email' => $id.'@example.invalid',
            'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
            'mockups_used' => 0, 'created_at' => now(), 'updated_at' => now()]);
    });
    $payments = app(App\Support\SimulatedPayments::class);
    $order = $payments->create($ids[1], ['request_id' => (string) Illuminate\Support\Str::uuid(),
        'payment_method' => 'qris',
        'billing_name' => 'Fixture', 'billing_email' => $ids[1].'@example.invalid']);
    $payments->resolve($order->reference, 'success');
    // Existing oversized projects remain editable on the Free plan.
    $legacyId = 'USR-BROWSER-'.bin2hex(random_bytes(6));
    DB::table('users')->insert(['id' => $legacyId,
        'username' => $legacyId,
        'email' => $legacyId.'@example.invalid',
        'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
        'mockups_used' => 0, 'created_at' => now(), 'updated_at' => now()]);
    $legacyRequest = static function (array $body) use ($legacyId) {
        $request = Illuminate\Http\Request::create('/', 'POST', $body);
        $session = new Illuminate\Session\Store('legacy-fixture', new Illuminate\Session\ArraySessionHandler(120));
        $session->start();
        $session->put('uig_user_id', $legacyId);
        $request->setLaravelSession($session);
        return $request;
    };
    $pages = array_map(static fn ($n) => 'Page '.$n, range(1, 7));
    $colors = ['primary' => '#3344AA',
        'secondary' => '#AABBCC',
        'accent' => '#CC7744',
        'background' => '#FFFFFF',
        'text' => '#222222'];
    $legacy = ['name' => 'Legacy fixture', 'brand' => 'Legacy fixture', 'type' => 'maribertemu',
        'font' => 'Inter', 'radius' => 'rounded', 'mode' => 'light', 'colors' => $colors,
        'application' => ['generationMode' => 'ai', 'category' => 'portfolio', 'style' => 'modern',
            'site_structure' => 'multi_page', 'pages' => $pages, 'features' => [],
            'aiMockup' => ['generationComplete' => true, 'isGenerating' => false,
                'pages' => array_map(static fn ($name) => ['name' => $name,
                'html' => '<main>Fixture</main>',
                'css' => ''], $pages)]]];
    $projects = new App\Http\Controllers\ProjectController;
    $saved = $projects->store($legacyRequest([...$legacy,
        'request_id' => (string) Illuminate\Support\Str::uuid()]))->getData(true)['project'];
    $draft = App\Support\MultipleDraftManager::create($legacyId, ['editingId' => $saved['id'],
        'state' => ['projectId' => $saved['id'], ...$saved]], $saved['id'], (string) Illuminate\Support\Str::uuid())['draft'];
    $updated = $projects->update($legacyRequest([...$legacy,
        'name' => 'Legacy edited',
        'project_id' => $saved['id'],
        'draft_id' => $draft['draft_id'],
        'revision' => $draft['revision'],
        'request_id' => (string) Illuminate\Support\Str::uuid()]), $saved['id'])->getData(true)['project'];
    if (count($updated['application']['pages']) !== 7
        || DB::table('project_versions')->where('project_id', $saved['id'])->count() !== 2
        || (int) DB::table('users')->where('id', $legacyId)->value('mockups_used') !== 0) {
        throw new RuntimeException('Legacy oversized project was not preserved.');
    }
    echo "PASS legacy oversized project save and edit.\n";
    echo "Isolated plan fixtures ready.\n";
} catch (Throwable $e) {
    $detail = $e instanceof Illuminate\Database\QueryException
        ? ' MySQL '.$e->getCode().' SQL '.substr(preg_replace('/\s+/', ' ', $e->getSql()), 0, 180) : '';
    fwrite(STDERR, 'Plan fixture failed: '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine().$detail."\n");
    exit(1);
}
