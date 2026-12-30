<?php
// Menguji dukungan provider AI.

namespace Tests\Integration;

use App\Support\AiElementProvider;
use App\Support\AiElementSource;
use App\Support\MultipleDraftManager;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\IsolatedMySqlTestCase;

require_once __DIR__.'/../Support/IsolatedMySqlTestCase.php';

final class AiProviderSupportTest extends IsolatedMySqlTestCase
{
    #[DataProvider('providerFailures')]
    public function test_provider_failure_does_not_consume_mockup_quota_or_retry(int $status, ?string $body): void
    {
        $this->prepare('element_edit');
        Http::swap(new Factory());
        Http::preventStrayRequests();
        $calls = 0;
        Http::fake(function () use (&$calls, $status, $body) {
            $calls++;
            if ($status === 0) throw new \Illuminate\Http\Client\ConnectionException('Timeout uji.');
            return Http::response($body ?? '', $status, ['Content-Type' => 'application/json']);
        });
        $error = null;
        try { (new AiElementProvider())->propose(['text' => 'Judul'], 'Ubah judul'); }
        catch (\Throwable $e) { $error = $e; }
        self::assertNotNull($error);
        self::assertSame(1, $calls);
        self::assertSame(0, (int) DB::table('users')->where('id', 'USR-A')->value('mockups_used'));
        self::assertSame(1, DB::table('ai_usage_events')->count());
    }

    public static function providerFailures(): array
    {
        return [
            '422' => [422, '{}'], '429' => [429, '{}'], '500' => [500, '{}'],
            '503' => [503, '{}'], 'timeout' => [0, null], 'empty' => [200, ''],
            'invalid json' => [200, '{invalid'],
        ];
    }

    private function prepare(string $operation, string $provider = 'openai'): void
    {
        DB::table('users')->insert(['id' => 'USR-A', 'email_verified_at' => now()]);
        $id = (string) Str::uuid();
        DB::table('ai_requests')->insert(['id' => $id, 'user_id' => 'USR-A', 'client_key' => (string) Str::uuid(),
            'operation' => $operation, 'payload_hash' => str_repeat('a', 64), 'status' => 'running',
            'expires_at' => now()->addHour(),
            'max_provider_calls' => 3,
            'created_at' => now(),
            'updated_at' => now()]);
        $request = Request::create('/fixture', 'POST');
        $request->attributes->set('ai_request_id', $id);
        $request->attributes->set('ai_operation', $operation);
        app()->instance('request', $request);
        config(['ai.mockup_text_provider' => $provider,
            'openai.api_key' => 'fixture',
            'openai.mockup_model' => 'fixture-model',
            'cloudflare.account_id' => 'fixture',
            'cloudflare.api_token' => 'fixture',
            'cloudflare.workers_ai_model' => 'fixture-model',
            'ai_benchmark.openai_text' => ['model' => 'fixture-model',
            'input' => 1,
            'guard_input' => 1.25,
            'output' => 5],
            'ai_benchmark.cloudflare_text' => ['model' => 'fixture-model',
            'input' => 1,
            'guard_input' => 1.25,
            'output' => 5],
            'ai_quota.application_budget_usd' => 1, 'ai_quota.budget_scope' => 'fixture',
            'ai_quota.request_cost_usd.'.$operation => 1]);
    }

    // Memulihkan lingkungan setelah pengujian.
    protected function tearDown(): void
    {
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(fn () => throw new \RuntimeException('HTTP eksternal dilarang.'));
        parent::tearDown();
    }

    #[DataProvider('providers')]
    public function test_element_and_section_use_bounded_provider_responses(string $provider, bool $section): void
    {
        $this->prepare($section ? 'section_edit' : 'element_edit', $provider);
        $result = $section ? ['operations' => [
            ['type' => 'text', 'target' => 'n1', 'property' => '', 'value' => 'Judul baru'],
            ['type' => 'move', 'target' => 'n1', 'property' => '', 'value' => 'n2'],
        ]] : ['text' => 'Judul baru', 'styles' => []];
        $sent = [];
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(function ($request) use (&$sent, $provider, $result) {
            $sent = $request->data();
            $body = $provider === 'openai'
                ? ['output' => [['content' => [['type' => 'output_text', 'text' => json_encode($result)]]]],
                    'usage' => ['input_tokens' => 10, 'output_tokens' => 5, 'total_tokens' => 15]]
                : ['result' => ['response' => $result,
                    'usage' => ['prompt_tokens' => 10,
                    'completion_tokens' => 5]]];
            return Http::response($body);
        });
        $service = new AiElementProvider();
        $target = ['nodes' => [['id' => 'section-id',
            'parent' => null], ['id' => 'heading-id',
            'parent' => 'section-id'],
            ['id' => 'button-id', 'parent' => 'section-id']]];
        $actual = $section ? $service->proposeSection($target, 'Ubah judul') : $service->propose(['text' => 'Judul'], 'Ubah judul');
        if ($section) {
            self::assertSame('heading-id', $actual['operations'][0]['target']);
            self::assertSame('button-id', $actual['operations'][1]['value']);
            $input = $provider === 'openai' ? json_decode($sent['input'], true) : json_decode($sent['messages'][1]['content'], true);
            self::assertSame('n0', $input['section']['nodes'][0]['id']);
            self::assertSame('n0', $input['section']['nodes'][1]['parent']);
        } else {
            self::assertSame($result, $actual);
        }
        self::assertSame(1, DB::table('ai_usage_events')->count());
        self::assertSame('provider_ok', DB::table('ai_usage_events')->value('status'));
    }

    public static function providers(): array
    {
        return [['openai', false], ['openai', true], ['cloudflare', false], ['cloudflare', true]];
    }

    public function test_invalid_section_alias_is_rejected_after_mock_response(): void
    {
        $this->prepare('section_edit');
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(fn () => Http::response(['output_text' => '{"operations":[{"type":"text","target":"outside","value":"x"}]}']));
        $this->expectExceptionMessage('Target respons AI tidak valid.');
        (new AiElementProvider())->proposeSection(['nodes' => [['id' => 'root', 'parent' => null]]], 'Ubah');
    }

    public function test_source_loads_only_owned_ai_draft_at_matching_revision(): void
    {
        DB::table('users')->insert([['id' => 'USR-A',
            'email_verified_at' => now()], ['id' => 'USR-B',
            'email_verified_at' => now()]]);
        $payload = ['state' => ['type' => 'portfolio', 'application' => ['generationMode' => 'ai',
            'site_structure' => 'single_page',
            'aiMockup' => ['pages' => [['name' => 'Home',
            'html' => '<h1>Halo</h1>']]]]]];
        $draft = MultipleDraftManager::create('USR-A', $payload, null, 'fixture-create')['draft'];
        $source = new AiElementSource();
        self::assertSame(['html' => '<h1>Halo</h1>',
            'version' => 1,
            'singleIndex' => 0,
            'namespace' => 'portfolio_single'],
            $source->load('USR-A', $draft['draft_id'], null, 1, 'Home'));
        try { $source->load('USR-B', $draft['draft_id'], null, 1, 'Home');
        self::fail('Akses diterima.'); }
        catch (\Symfony\Component\HttpKernel\Exception\HttpExceptionInterface $e) { self::assertSame(404, $e->getStatusCode()); }
        try { $source->load('USR-A', $draft['draft_id'], null, 2, 'Home');
        self::fail('Revision salah diterima.'); }
        catch (\Illuminate\Http\Exceptions\HttpResponseException $e) { self::assertSame(409, $e->getResponse()->getStatusCode()); }
        $this->expectExceptionMessage('Halaman tidak tersedia.');
        $source->load('USR-A', $draft['draft_id'], null, 1, 'Missing');
    }

    public function test_source_loads_latest_owned_project_version_and_rejects_template(): void
    {
        DB::table('users')->insert([['id' => 'USR-A',
            'email_verified_at' => now()], ['id' => 'USR-B',
            'email_verified_at' => now()]]);
        DB::table('projects')->insert(['id' => 'PRJ-000001',
            'user_id' => 'USR-A',
            'name' => 'Fixture',
            'flow_status' => 'completed',
            'created_at' => now(), 'updated_at' => now()]);
        $state = ['type' => 'portfolio',
            'application' => ['generationMode' => 'ai',
            'site_structure' => 'multi_page',
            'aiMockup' => ['pages' => [['name' => 'Home', 'html' => '<h1>Baru</h1>']]]]];
        DB::table('project_versions')->insert(['project_id' => 'PRJ-000001', 'version_number' => 2,
            'snapshot' => json_encode($state), 'created_at' => now()]);
        $source = new AiElementSource();
        self::assertSame(['html' => '<h1>Baru</h1>',
            'version' => 2,
            'singleIndex' => null,
            'namespace' => 'portfolio_Home'],
            $source->load('USR-A', null, 'PRJ-000001', null, 'Home'));
        try { $source->load('USR-B', null, 'PRJ-000001', null, 'Home');
        self::fail('Akses diterima.'); }
        catch (\Symfony\Component\HttpKernel\Exception\HttpExceptionInterface $e) { self::assertSame(404, $e->getStatusCode()); }
        $state['application']['generationMode'] = 'template';
        DB::table('project_versions')->where('project_id', 'PRJ-000001')->update(['snapshot' => json_encode($state)]);
        try { $source->load('USR-A', null, 'PRJ-000001', null, 'Home');
        self::fail('Template diterima.'); }
        catch (\Symfony\Component\HttpKernel\Exception\HttpExceptionInterface $e) { self::assertSame(403, $e->getStatusCode()); }
    }
}
