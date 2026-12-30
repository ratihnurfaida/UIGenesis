<?php
// Menyiapkan data dan skema untuk pengujian terisolasi.
require getcwd().'/vendor/autoload.php';
require_once getcwd().'/tests/Support/IsolatedPrototypeDatabase.php';

use App\Support\MultipleDraftManager;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Support\IsolatedPrototypeDatabase;

// This fixture can only write after the isolated connection guard succeeds.
IsolatedPrototypeDatabase::boot();
$id = getenv('DRAFT_BROWSER_USER') ?: '';
if (getenv('SECTION_TEST_SIMULATION') !== '1' || !preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)) exit(1);
// Remove only an orphan of this exact synthetic fixture after an interrupted run.
foreach (DB::table('user_drafts')->whereRaw("JSON_UNQUOTE(JSON_EXTRACT(payload, '$.state.brand')) = ?", ['Prototype fixture'])->pluck('user_id')->unique() as $old) {
    if (!preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $old)) continue;
    $user = DB::table('users')->where('id', $old)->where('username', $old)->where('email', $old.'@example.invalid')->first();
    if (!$user || DB::table('projects')->where('user_id', $old)->exists()
        || DB::table('user_drafts')->where('user_id', $old)->count() !== 1) continue;
    DB::transaction(function () use ($old) {
        DB::table('user_drafts')->where('user_id', $old)->delete();
        DB::table('activity_logs')->where('user_id', $old)->delete();
        DB::table('users')->where('id', $old)->where('email', $old.'@example.invalid')->delete();
    });
}
DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
    'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'mockups_used' => 0,
    'email_verified_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
$brief = ['name' => 'Prototype fixture', 'category' => 'commerce', 'style' => 'modern',
    'site_structure' => 'multi_page', 'generationMode' => 'ai', 'pages' => ['Home', 'Product'], 'features' => []];
$html = '<nav><a href="#" data-prototype-page="Product">Product</a></nav><h1>Home fixture</h1>'
    .'<details><summary>FAQ</summary>Jawaban</details><form><input required><button>Submit</button></form>'
    .'<button aria-expanded="false" aria-controls="menu">Menu</button><div id="menu" hidden>Menu content</div>'
    .'<div role="tablist"><button role="tab" aria-controls="one" aria-selected="true">One</button>'
    .'<button role="tab" aria-controls="two" aria-selected="false">Two</button></div>'
    .'<div id="one">One panel</div><div id="two" hidden>Two panel</div>'
    .'<button data-bs-toggle="modal" data-bs-target="#modal">Open modal</button><dialog id="modal"><button data-bs-dismiss="modal">Close</button></dialog>'
    .'<div class="carousel"><div class="carousel-item active">First</div><div class="carousel-item" hidden>Second</div><button data-bs-slide="next">Next</button></div>'
    .'<a href="#target">Scroll</a><section id="target">Target</section><script>parent.__prototypeUnsafe=true</script>';
$payload = ['editingId' => null, 'flowStep' => 'finished', 'appBrief' => $brief,
    'state' => ['projectId' => null, 'brand' => 'Prototype fixture', 'type' => 'maribertemu',
        'currentPage' => 'Home', 'templateReady' => false, 'application' => [...$brief, 'aiMockup' => [
            'generationComplete' => true, 'isGenerating' => false, 'pages' => [
                ['name' => 'Home', 'html' => $html, 'css' => 'body{color:#123456}'],
                ['name' => 'Product',
                    'html' => '<h1>Product fixture</h1><a href="#" data-prototype-page="Home">Home</a>',
                    'css' => 'body{color:#123456}'],
            ]]]]];
MultipleDraftManager::create($id, $payload, null, (string) Str::uuid());

if (getenv('UIG_MOBILE_TEST') === '1') {
    $suffix = getenv('DRAFT_SECTION_STORAGE') ?: '';
    if (!preg_match('/^section-run-[a-f0-9]{32}$/D', $suffix)) exit(1);
    $payments = app(App\Support\SimulatedPayments::class);
    $references = [];
    foreach (['qris', 'bank'] as $method) {
        $order = $payments->create($id, [
            'request_id' => (string) Str::uuid(), 'payment_method' => $method,
            'provider' => $method === 'bank' ? 'bca' : null,
            'billing_name' => 'Mobile fixture', 'billing_email' => $id.'@example.invalid',
        ]);
        $references[$method] = $order->reference;
    }
    file_put_contents(getenv('DRAFT_TEST_DIR').'/'.$suffix.'/payment-fixture.json', json_encode($references, JSON_THROW_ON_ERROR));
}
