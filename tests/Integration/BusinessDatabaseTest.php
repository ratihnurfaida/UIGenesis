<?php
// Menguji data bisnis pada MySQL terisolasi.

namespace Tests\Integration;

use App\Support\MockupQuota;
use App\Support\AiBudgetException;
use App\Support\AiCostGuard;
use App\Support\AiFeatureLimits;
use App\Support\AiUsage;
use App\Support\DraftProjectManager;
use App\Support\MultipleDraftManager as Drafts;
use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use App\Support\SubscriptionHistory;
use App\Http\Controllers\ProjectController;
use GuzzleHttp\Psr7\Response as PsrResponse;
use Illuminate\Http\Client\Response;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Support\Carbon;
use RuntimeException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Tests\Support\IsolatedMySqlTestCase;

require_once __DIR__.'/../Support/IsolatedMySqlTestCase.php';

final class BusinessDatabaseTest extends IsolatedMySqlTestCase
{
    private function user(string $id, int $used = 0): void
    {
        DB::table('users')->insert(['id' => $id, 'email_verified_at' => now(), 'mockups_used' => $used]);
    }

    private function request(string $user, string $operation = 'mockup'): string
    {
        $id = (string) Str::uuid();
        DB::table('ai_requests')->insert(['id' => $id, 'user_id' => $user, 'client_key' => (string) Str::uuid(),
            'operation' => $operation, 'payload_hash' => str_repeat('a', 64), 'status' => 'running',
            'expires_at' => now()->addHour(),
            'max_provider_calls' => 3,
            'created_at' => now(),
            'updated_at' => now()]);
        return $id;
    }

    // Reservasi menahan kuota sampai hasil diketahui dan hanya dapat dikonsumsi sekali.
    public function test_free_quota_reservation_release_and_idempotency(): void
    {
        $this->user('USR-A', 4);
        $this->user('USR-B');
        $quota = new MockupQuota();
        $id = $this->request('USR-A');
        self::assertTrue($quota->reserve('USR-A', $id)['allowed']);
        self::assertFalse($quota->reserve('USR-A', $id)['allowed']);
        self::assertSame(0, $quota->snapshot(DB::table('users')->where('id', 'USR-A')->first())['remaining']);
        self::assertSame(5, $quota->snapshot(DB::table('users')->where('id', 'USR-B')->first())['remaining']);
        self::assertSame(1, $quota->finish('USR-A', $id, false)['remaining']);
        $next = $this->request('USR-A');
        self::assertTrue($quota->reserve('USR-A', $next)['allowed']);
        $quota->finish('USR-A', $next, true);
        self::assertSame(0, $quota->finish('USR-A', $next, true)['remaining']);
        self::assertSame(5, (int) DB::table('users')->where('id', 'USR-A')->value('mockups_used'));
        self::assertFalse($quota->reserve('USR-A', $this->request('USR-A'))['allowed']);
    }

    private function plans(): void
    {
        DB::table('plans')->insert(['id' => 'PLN-000001', 'code' => 'pro', 'price' => 49000, 'is_active' => true]);
        DB::table('id_sequences')->insert(array_map(fn ($p) => ['prefix' => $p, 'next_value' => 0],
            ['SUB', 'PRJ', 'PAL', 'CAT', 'DST', 'WEB', 'FNT', 'PAG', 'FTR']));
    }

    private function order(string $user): object
    {
        return (new SimulatedPayments())->create($user, ['request_id' => (string) Str::uuid(),
            'payment_method' => 'qris',
            'billing_name' => 'Pengguna Uji',
            'billing_email' => 'fixture@example.invalid']);
    }

    // Upgrade dan pembelian ulang menjaga sisa Gratis serta riwayat langganan.
    public function test_pro_period_expiry_repurchase_and_history_are_account_scoped(): void
    {
        $this->plans();
        $this->user('USR-A', 2);
        $this->user('USR-B');
        $payments = new SimulatedPayments();
        $quota = new MockupQuota();
        $order = $this->order('USR-A');
        $payments->resolve($order->reference, 'success');
        $payments->resolve($order->reference, 'success');
        $user = fn () => DB::table('users')->where('id', 'USR-A')->first();
        self::assertSame(['used' => 0,
            'limit' => 15,
            'remaining' => 15,
            'plan' => 'pro'], $quota->snapshot($user()));
        self::assertSame(1, DB::table('subscriptions')->where('user_id', 'USR-A')->count());
        for ($i = 0; $i < 15; $i++) {
            $id = $this->request('USR-A');
            self::assertTrue($quota->reserve('USR-A', $id)['allowed']);
            $quota->finish('USR-A', $id, true);
        }
        self::assertFalse($quota->reserve('USR-A', $this->request('USR-A'))['allowed']);
        DB::table('subscriptions')->where('user_id', 'USR-A')->update(['ends_at' => now()->subSecond()]);
        self::assertSame(3, $quota->snapshot($user())['remaining']);
        $second = $this->order('USR-A');
        $payments->resolve($second->reference, 'success');
        self::assertSame(15, $quota->snapshot($user())['remaining']);
        self::assertSame(2, DB::table('subscriptions')->where('user_id', 'USR-A')->count());
        self::assertSame(5, $quota->snapshot(DB::table('users')->where('id', 'USR-B')->first())['remaining']);
        $history = new SubscriptionHistory();
        self::assertCount(2, $history->history('USR-A')->items());
        self::assertCount(0, $history->history('USR-B')->items());
        self::assertSame($order->reference, $history->find('local', $order->reference, 'USR-A')->reference);
        try { $history->find('local', $order->reference, 'USR-B');
        self::fail('Riwayat lintas akun terbuka.'); }
        catch (HttpExceptionInterface $e) { self::assertSame(404, $e->getStatusCode()); }
    }

    // Aktivasi langsung yang berulang harus ditolak meskipun transaksi masih terbuka.
    public function test_subscription_activation_rejects_duplicate_and_invalid_orders(): void
    {
        $this->plans();
        $this->user('USR-A');
        $order = $this->order('USR-A');
        $subscriptions = new SimulatedSubscriptions();
        $subscriptions->activate($order, now());
        try { $subscriptions->activate($order, now());
        self::fail('Aktivasi ganda diterima.'); }
        catch (RuntimeException $e) { self::assertSame('Langganan simulasi masih aktif.', $e->getMessage()); }
        self::assertSame(1, DB::table('subscriptions')->count());
        $order->amount = 1;
        $this->expectException(RuntimeException::class);
        $subscriptions->activate($order, now());
    }

    // Batas harian mengikuti tengah malam WIB, terpisah per operasi dan akun.
    public function test_daily_feature_limits_reset_at_jakarta_midnight(): void
    {
        try {
            Carbon::setTestNow(Carbon::parse('2026-12-29 23:59:59', 'Asia/Jakarta'));
            $this->plans();
            $this->user('USR-A');
            $this->user('USR-PRO');
            $this->user('USR-B');
            $order = $this->order('USR-PRO');
            (new SimulatedPayments())->resolve($order->reference, 'success');
            foreach (['USR-A' => [10, 4, 5], 'USR-PRO' => [30, 12, 15]] as $user => $limits) {
                foreach (['element_edit', 'section_edit', 'palette'] as $i => $operation) {
                    for ($n = 0; $n < $limits[$i]; $n++) {
                        self::assertFalse(AiFeatureLimits::reached($user, $operation));
                        $id = $this->request($user, $operation);
                        DB::table('ai_requests')->where('id', $id)->update(['status' => 'completed']);
                    }
                    self::assertTrue(AiFeatureLimits::reached($user, $operation));
                    self::assertFalse(AiFeatureLimits::reached('USR-B', $operation));
                }
            }
            Carbon::setTestNow(Carbon::parse('2026-12-30 00:00:00', 'Asia/Jakarta'));
            foreach (['USR-A', 'USR-PRO'] as $user) foreach (['element_edit', 'section_edit', 'palette'] as $operation) {
                self::assertFalse(AiFeatureLimits::reached($user, $operation));
            }
            $failed = $this->request('USR-A', 'palette');
            DB::table('ai_requests')->where('id', $failed)->update(['status' => 'failed']);
            self::assertFalse(AiFeatureLimits::reached('USR-A', 'palette'));
        } finally { Carbon::setTestNow(); }
    }

    private function aiConfig(): void
    {
        config(['ai_benchmark.openai_text' => ['model' => 'fixture-model',
            'input' => 1,
            'guard_input' => 1.25,
            'output' => 5],
            'ai.tariffs' => ['openai' => ['fixture-model' => ['input_per_million' => 1,
            'output_per_million' => 5]]],
            'ai_quota.application_budget_usd' => 1, 'ai_quota.budget_scope' => 'integration',
            'ai_quota.request_cost_usd.element_edit' => 1]);
    }

    private function bindAiRequest(string $id): void
    {
        $request = Request::create('/fixture', 'POST');
        $request->attributes->set('ai_request_id', $id);
        $request->attributes->set('ai_operation', 'element_edit');
        app()->instance('request', $request);
    }

    // Respons sintetis mencatat token dan menyelesaikan reservasi hanya sekali.
    public function test_usage_settlement_and_duplicate_finish(): void
    {
        $this->aiConfig();
        $this->user('USR-A');
        $this->bindAiRequest($this->request('USR-A', 'element_edit'));
        $id = AiUsage::begin('element_edit', 'openai', 'fixture-model', ['max_output_tokens' => 10]);
        $reserved = (int) DB::table('ai_usage_events')->where('id', $id)->value('budget_reserved_microusd');
        self::assertGreaterThan(0, $reserved);
        $response = new Response(new PsrResponse(200, [], json_encode(['usage' => [
            'input_tokens' => 100, 'output_tokens' => 20, 'total_tokens' => 120,
            'input_tokens_details' => ['cached_tokens' => 10],
        ]], JSON_THROW_ON_ERROR)));
        AiUsage::finish($id, $response);
        AiUsage::finish($id, $response);
        $event = DB::table('ai_usage_events')->where('id', $id)->first();
        self::assertSame('provider_ok', $event->status);
        self::assertSame(100, (int) $event->input_tokens);
        self::assertSame(20, (int) $event->output_tokens);
        self::assertSame(120, (int) $event->total_tokens);
        self::assertEquals(0.0002, (float) $event->estimated_cost_usd);
        self::assertSame(225, (int) $event->budget_charged_microusd);
        self::assertSame(225, (int) DB::table('ai_budget_accounts')->where('scope', 'integration')->value('committed_microusd'));
        self::assertSame(['input_tokens_details' => ['cached_tokens' => 10]], json_decode($event->usage_details, true));
        self::assertSame(1, DB::table('ai_usage_events')->count());
    }

    // Respons gagal atau tidak diketahui tetap menahan reservasi konservatif.
    public function test_unknown_and_failed_usage_do_not_invent_token_counts(): void
    {
        $this->aiConfig();
        $this->user('USR-A');
        $this->bindAiRequest($this->request('USR-A', 'element_edit'));
        $payload = ['max_output_tokens' => 10];
        $id = AiUsage::begin('element_edit', 'openai', 'fixture-model', $payload);
        AiUsage::finish($id, null);
        $event = DB::table('ai_usage_events')->where('id', $id)->first();
        self::assertSame('unknown', $event->status);
        self::assertNull($event->input_tokens);
        self::assertNull($event->estimated_cost_usd);
        self::assertSame((int) $event->budget_reserved_microusd, (int) $event->budget_charged_microusd);
        $second = AiUsage::begin('element_edit', 'openai', 'fixture-model', $payload);
        AiUsage::finish($second, new Response(new PsrResponse(503, [], '{}')));
        $failed = DB::table('ai_usage_events')->where('id', $second)->first();
        self::assertSame('provider_error', $failed->status);
        self::assertSame(503, (int) $failed->http_status);
        self::assertNull($failed->total_tokens);
        self::assertSame((int) $failed->budget_reserved_microusd, (int) $failed->budget_charged_microusd);
    }

    // Anggaran kumulatif membatasi reservasi lintas permintaan sebelum provider dipanggil.
    public function test_budget_rejects_second_reservation_without_extra_charge(): void
    {
        $this->aiConfig();
        $this->user('USR-A');
        $this->user('USR-B');
        config(['ai_quota.application_budget_usd' => 0.004]);
        $payload = ['max_output_tokens' => 10];
        $this->bindAiRequest($this->request('USR-A', 'element_edit'));
        $id = AiUsage::begin('element_edit', 'openai', 'fixture-model', $payload);
        $before = DB::table('ai_budget_accounts')->value('committed_microusd');
        $this->bindAiRequest($this->request('USR-B', 'element_edit'));
        try { AiUsage::begin('element_edit', 'openai', 'fixture-model', $payload);
        self::fail('Anggaran terlampaui.'); }
        catch (AiBudgetException $e) { self::assertSame('Anggaran AI aplikasi tidak mencukupi.', $e->getMessage()); }
        self::assertSame(1, DB::table('ai_usage_events')->count());
        self::assertSame((int) $before, (int) DB::table('ai_budget_accounts')->value('committed_microusd'));
        AiUsage::finish($id, new Response(new PsrResponse(200, [], '{"usage":{"input_tokens":1,"output_tokens":1}}')));
        $second = AiUsage::begin('element_edit', 'openai', 'fixture-model', $payload);
        AiUsage::finish($second, null);
        self::assertSame(2, DB::table('ai_usage_events')->count());
    }

    public function test_usage_over_bound_marks_budget_breached(): void
    {
        $this->aiConfig();
        $this->user('USR-A');
        $this->bindAiRequest($this->request('USR-A', 'element_edit'));
        $id = AiUsage::begin('element_edit', 'openai', 'fixture-model', ['max_output_tokens' => 10]);
        AiUsage::finish($id, new Response(new PsrResponse(200, [], '{"usage":{"input_tokens":9000,"output_tokens":20}}')));
        self::assertTrue((bool) DB::table('ai_budget_accounts')->value('breached'));
        $this->expectException(AiBudgetException::class);
        AiUsage::begin('element_edit', 'openai', 'fixture-model', ['max_output_tokens' => 10]);
    }

    public function test_provider_exception_records_unknown_without_retry(): void
    {
        $this->aiConfig();
        $this->user('USR-A');
        $this->bindAiRequest($this->request('USR-A', 'element_edit'));
        $calls = 0;
        try {
            AiUsage::capture('element_edit', 'openai', 'fixture-model', ['max_output_tokens' => 10], function () use (&$calls) {
                $calls++; throw new RuntimeException('Timeout sintetis');
            });
            self::fail('Exception seharusnya diteruskan.');
        } catch (RuntimeException $e) { self::assertSame('Timeout sintetis', $e->getMessage()); }
        self::assertSame(1, $calls);
        self::assertSame('unknown', DB::table('ai_usage_events')->value('status'));
    }

    private function projectPayload(): array
    {
        return ['name' => 'Proyek Uji', 'brand' => 'Merek Uji', 'type' => 'portfolio', 'font' => 'Inter',
            'radius' => 'rounded',
            'mode' => 'light',
            'colors' => ['primary' => '#456B78',
            'secondary' => '#A8C0BF',
                'accent' => '#D28D6E', 'background' => '#F6F7F5', 'text' => '#29373A'],
            'application' => ['generationMode' => 'template', 'category' => 'portfolio', 'style' => 'modern',
                'site_structure' => 'multi_page', 'pages' => ['Home', 'Portfolio'], 'features' => ['Search']]];
    }

    private function projectRequest(string $user, array $data): Request
    {
        $request = Request::create('/projects', 'POST', $data);
        $session = new Store('fixture', new ArraySessionHandler(120));
        $session->start();
        $session->put('uig_user_id', $user);
        $request->setLaravelSession($session);
        return $request;
    }

    // Draft independen, retry idempoten, revision, dan kepemilikan akun.
    public function test_drafts_update_replay_conflict_and_account_isolation(): void
    {
        $this->user('USR-A');
        $this->user('USR-B');
        $key = (string) Str::uuid();
        $first = Drafts::create('USR-A', ['name' => 'Satu'], null, $key)['draft'];
        $second = Drafts::create('USR-A', ['name' => 'Dua'], null, (string) Str::uuid())['draft'];
        self::assertNotSame($first['draft_id'], $second['draft_id']);
        self::assertTrue(Drafts::create('USR-A', ['name' => 'Satu'], null, $key)['replayed']);
        $updateKey = (string) Str::uuid();
        $updated = Drafts::update('USR-A', $first['draft_id'], 1, ['name' => 'Baru'], null, $updateKey);
        self::assertSame(2, $updated['draft']['revision']);
        self::assertTrue(Drafts::update('USR-A', $first['draft_id'], 1, ['name' => 'Baru'], null, $updateKey)['replayed']);
        self::assertSame(1, (int) Drafts::draft('USR-A', $second['draft_id'], false)->revision);
        try { Drafts::update('USR-A', $first['draft_id'], 1, ['name' => 'Lama'], null);
        self::fail('Konflik tidak terdeteksi.'); }
        catch (HttpResponseException $e) { self::assertSame(409, $e->getResponse()->getStatusCode()); }
        try { Drafts::draft('USR-B', $first['draft_id']);
        self::fail('Draft lintas akun terbuka.'); }
        catch (HttpExceptionInterface $e) { self::assertSame(404, $e->getStatusCode()); }
        Drafts::destroy('USR-A', $first['draft_id'], 2);
        self::assertSame(1, DB::table('user_drafts')->count());
    }

    // Penyimpanan manual membuat versi resmi dan menutup draft yang sesuai.
    public function test_manual_project_save_and_edit_preserve_version_history(): void
    {
        $this->plans();
        $this->user('USR-A');
        $payload = $this->projectPayload();
        $draft = Drafts::create('USR-A', $payload, null, (string) Str::uuid())['draft'];
        $controller = new ProjectController();
        $body = $payload + ['request_id' => (string) Str::uuid(),
            'draft_id' => $draft['draft_id'],
            'revision' => 1];
        $saved = $controller->store($this->projectRequest('USR-A', $body))->getData(true)['project'];
        self::assertSame(0, DB::table('user_drafts')->count());
        self::assertSame(1, DB::table('project_versions')->where('project_id', $saved['id'])->count());
        $change = Drafts::create('USR-A', ['state' => ['projectId' => $saved['id']], 'name' => 'Revisi'],
            $saved['id'], (string) Str::uuid())['draft'];
        Drafts::update('USR-A', $change['draft_id'], 1, ['state' => ['projectId' => $saved['id']],
            'name' => 'Revisi'], $saved['id']);
        self::assertSame(1, DB::table('project_versions')->where('project_id', $saved['id'])->count());
        $body = array_replace($body, ['name' => 'Revisi', 'request_id' => (string) Str::uuid(),
            'draft_id' => $change['draft_id'], 'revision' => 2]);
        $result = $controller->update($this->projectRequest('USR-A', $body), $saved['id'])->getData(true);
        self::assertSame('Revisi', $result['project']['name']);
        self::assertSame(2, DB::table('project_versions')->where('project_id', $saved['id'])->count());
        self::assertSame(0, DB::table('user_drafts')->count());
    }

    // Kegagalan di tengah penyimpanan membatalkan perubahan dalam transaksi.
    public function test_failed_project_save_rolls_back_and_keeps_draft(): void
    {
        $this->plans();
        $this->user('USR-A');
        DB::table('id_sequences')->where('prefix', 'PAL')->delete();
        $payload = $this->projectPayload();
        $draft = Drafts::create('USR-A', $payload, null, (string) Str::uuid())['draft'];
        $body = $payload + ['request_id' => (string) Str::uuid(),
            'draft_id' => $draft['draft_id'],
            'revision' => 1];
        try { (new ProjectController())->store($this->projectRequest('USR-A', $body));
        self::fail('Simpan seharusnya gagal.'); }
        catch (RuntimeException $e) { self::assertStringContainsString('PAL', $e->getMessage()); }
        self::assertSame(0, DB::table('projects')->count());
        self::assertSame(0, DB::table('app_categories')->count());
        self::assertSame(1, DB::table('user_drafts')->where('id', $draft['draft_id'])->count());
    }

    public function test_draft_project_manager_preserves_completed_project(): void
    {
        $this->plans();
        $this->user('USR-A');
        $this->user('USR-B');
        $id = DraftProjectManager::ensure('USR-A', '  ', 'portfolio', 'modern');
        self::assertSame('Aplikasi Baru', DB::table('projects')->where('id', $id)->value('name'));
        DB::table('projects')->where('id', $id)->update(['flow_status' => 'completed']);
        self::assertSame($id, DraftProjectManager::ensure('USR-A', 'Diubah', 'food', 'natural', $id));
        self::assertSame('Aplikasi Baru', DB::table('projects')->where('id', $id)->value('name'));
        try { DraftProjectManager::ensure('USR-B', 'Diubah', 'food', 'natural', $id);
        self::fail('Proyek lintas akun terbuka.'); }
        catch (HttpExceptionInterface $e) { self::assertSame(404, $e->getStatusCode()); }
    }

    // Proses terpisah benar-benar memperebutkan lock InnoDB pada akun dan anggaran.
    public function test_concurrent_reservations_do_not_exceed_quota_or_budget(): void
    {
        $suffix = substr(str_replace('-', '', (string) Str::uuid()), 0, 12);
        $user = 'RACE-'.$suffix;
        $scope = 'race_'.$suffix;
        $this->user($user, 4);
        $quotaIds = [$this->request($user), $this->request($user)];
        $costIds = [$this->request($user, 'element_edit'), $this->request($user, 'element_edit')];
        // Worker harus dapat membaca fixture yang telah di-commit pada server sementara.
        DB::commit();
        try {
            foreach (['quota' => $quotaIds, 'cost' => $costIds] as $mode => $ids) {
                $workers = [];
                foreach ($ids as $id) {
                    $process = proc_open([PHP_BINARY, __DIR__.'/../Support/integration-worker.php'],
                        [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, null, null, ['bypass_shell' => true]);
                    self::assertIsResource($process);
                    fwrite($pipes[0], json_encode(['server' => $this->workerSettings(), 'mode' => $mode,
                        'user' => $user, 'request' => $id, 'scope' => $scope], JSON_THROW_ON_ERROR));
                    fclose($pipes[0]);
                    $workers[] = [$process, $pipes];
                }
                $results = [];
                foreach ($workers as [$process, $pipes]) {
                    $results[] = trim(stream_get_contents($pipes[1]));
                    $error = stream_get_contents($pipes[2]);
                    fclose($pipes[1]);
                    fclose($pipes[2]);
                    self::assertSame(0, proc_close($process), $error);
                }
                sort($results);
                self::assertSame(['allowed', 'denied'], $results, $mode);
            }
            self::assertSame(1, DB::table('mockup_quota_reservations')->where('user_id', $user)->count());
            self::assertSame(1, DB::table('ai_budget_accounts')->where('scope', $scope)->count());
        } finally {
            DB::transaction(function () use ($user, $scope) {
                $ids = DB::table('ai_requests')->where('user_id', $user)->pluck('id');
                DB::table('ai_usage_events')->whereIn('ai_request_id', $ids)->delete();
                DB::table('mockup_quota_reservations')->where('user_id', $user)->delete();
                DB::table('ai_requests')->where('user_id', $user)->delete();
                DB::table('ai_budget_accounts')->where('scope', $scope)->delete();
                DB::table('users')->where('id', $user)->delete();
            });
        }
    }
}
