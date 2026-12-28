<?php

// Requires the guarded isolated MySQL instance and DRAFT_TEST_* environment variables.
require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

use App\Http\Controllers\AiSectionEditController;
use App\Http\Controllers\UserDraftController;
use App\Support\AiElementProvider;
use App\Support\AiElementSource;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Tests\Support\IsolatedDraftDatabase;

final class FixtureSectionProvider extends AiElementProvider
{
    public bool $fail = false;
    public bool $unsafe = false;
    public function proposeSection(array $target, string $instruction): array
    {
        if ($this->fail) throw new RuntimeException('Fixture failure');
        $leaf = array_values(array_filter($target['nodes'], fn ($node) => isset($node['text'])))[0]['id'];
        return ['operations' => [['type' => 'text', 'target' => $this->unsafe ? 'outside' : $leaf,
            'property' => '', 'value' => 'Teks baru']]];
    }
}

function sectionRequest(string $user, array $body): Request
{
    $request = Request::create('/', 'POST', $body);
    $session = new Store('section-test', new ArraySessionHandler(120));
    $session->start(); $session->put('uig_user_id', $user); $request->setLaravelSession($session);
    return $request;
}

function sectionCheck(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}

function sectionStatus(callable $call, int $expected): array
{
    try {
        $response = $call(); $status = $response->getStatusCode(); $data = $response->getData(true);
    } catch (HttpResponseException $e) {
        $status = $e->getResponse()->getStatusCode(); $data = [];
    } catch (HttpExceptionInterface $e) { $status = $e->getStatusCode(); $data = []; }
    sectionCheck($status === $expected, "Expected HTTP $expected, received $status.");
    return $data;
}

try {
    IsolatedDraftDatabase::boot();
    DB::beginTransaction();
    try {
        $user = 'USR-S'.bin2hex(random_bytes(6)); $other = 'USR-T'.bin2hex(random_bytes(6));
        foreach ([$user, $other] as $id) DB::table('users')->insert([
            'id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
            'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT),
            'mockups_used' => 2, 'created_at' => now(), 'updated_at' => now(),
        ]);
        $controller = new AiSectionEditController; $source = new AiElementSource; $provider = new FixtureSectionProvider;
        $html = '<section class="hero"><h1>Hero</h1></section><section class="product-grid"><h2>Produk</h2></section><section class="pricing"><h2>Harga</h2></section>';
        $state = ['type' => 'demo', 'application' => ['generationMode' => 'ai', 'site_structure' => 'multi_page',
            'aiMockup' => ['pages' => [['name' => 'Home', 'html' => $html], ['name' => 'Other', 'html' => '<p>Other</p>']]]]];
        $payload = json_encode(['state' => $state], JSON_THROW_ON_ERROR);
        $draft = DB::table('user_drafts')->insertGetId(['user_id' => $user, 'project_id' => null,
            'revision' => 1, 'payload' => $payload, 'created_at' => now(), 'updated_at' => now()]);
        $storedPayload = DB::table('user_drafts')->where('id', $draft)->value('payload');
        foreach ([['hero',0], ['product-grid',1], ['pricing',2]] as [$kind, $index]) {
            $body = ['draft_id' => $draft, 'revision' => 1, 'page' => 'Home', 'source_hash' => hash('sha256', $html),
                'path' => [$index], 'target_id' => 'uig_demo_Home_section-'.$index, 'tag' => 'section', 'instruction' => 'Ringkas teks'];
            $preview = sectionStatus(fn () => $controller->preview(sectionRequest($user, $body), $source, $provider), 200);
            sectionCheck($preview['patch']['operations'][0]['value'] === 'Teks baru', 'Invalid fixture patch.');
            sectionStatus(fn () => $controller->confirm(sectionRequest($user, ['ticket' => $preview['ticket']]), $source), 200);
            sectionStatus(fn () => $controller->confirm(sectionRequest($other, ['ticket' => $preview['ticket']]), $source), 403);
            sectionStatus(fn () => $controller->preview(sectionRequest($other, $body), $source, $provider), 404);
        }
        $provider->unsafe = true;
        sectionStatus(fn () => $controller->preview(sectionRequest($user, $body), $source, $provider), 422);
        $provider->unsafe = false; $provider->fail = true;
        sectionStatus(fn () => $controller->preview(sectionRequest($user, $body), $source, $provider), 503);
        $provider->fail = false;
        sectionStatus(fn () => $controller->preview(sectionRequest($user, [...$body, 'source_hash' => str_repeat('0', 64)]), $source, $provider), 409);
        sectionCheck(DB::table('user_drafts')->where('id', $draft)->value('payload') === $storedPayload, 'Preview changed draft.');
        sectionCheck((int) DB::table('users')->where('id', $user)->value('mockups_used') === 2, 'Preview changed quota.');
        // Exercise the normal autosave path with the same shape produced by the editor.
        $edited = str_replace('<h1>Hero</h1>', '<h1>Teks baru</h1>', $html);
        $state['application']['aiMockup']['pages'][0]['html'] = $edited;
        $save = ['revision' => 1, 'payload' => ['state' => $state]];
        sectionStatus(fn () => (new UserDraftController)->update(sectionRequest($user, $save), (string) $draft), 200);
        $reopened = $source->load($user, $draft, null, 2, 'Home');
        sectionCheck($reopened['html'] === $edited, 'Autosave/reopen lost the edit.');
        sectionCheck($source->load($user, $draft, null, 2, 'Other')['html'] === '<p>Other</p>', 'Other page changed.');
        sectionStatus(fn () => $controller->confirm(sectionRequest($user, ['ticket' => $preview['ticket']]), $source), 409);
        sectionStatus(fn () => $controller->preview(sectionRequest($user, $body), $source, $provider), 409);
        $state['templateReady'] = true;
        DB::table('user_drafts')->where('id', $draft)->update(['revision' => 1, 'payload' => json_encode(['state' => $state], JSON_THROW_ON_ERROR)]);
        sectionStatus(fn () => $controller->preview(sectionRequest($user, $body), $source, $provider), 403);
        echo "PASS isolated MySQL: hero, products, pricing, ownership, ticket, stale revision/hash, provider failure, unsafe output, template guard, unchanged payload/quota.\n";
    } finally { DB::rollBack(); }
} catch (Throwable $e) {
    fwrite(STDERR, 'FAIL '.get_class($e).' at '.$e->getFile().':'.$e->getLine().' — '.$e->getMessage()."\n");
    exit(1);
}
