<?php
// Menguji alur utama aplikasi.

namespace Tests\Integration;

use App\Http\Controllers\AiElementEditController;
use App\Http\Controllers\AiMockupController;
use App\Http\Controllers\AiPaletteController;
use App\Http\Controllers\AiSectionEditController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SimulatedPaymentController;
use App\Http\Middleware\GuardAiRequest;
use App\Support\AiElementProvider;
use App\Support\AiElementSource;
use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use Illuminate\Encryption\Encrypter;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use PHPUnit\Framework\Attributes\DataProvider;
use ReflectionMethod;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Tests\Support\IsolatedMySqlTestCase;

require_once __DIR__.'/../Support/IsolatedMySqlTestCase.php';

final class CoreFeatureTest extends IsolatedMySqlTestCase
{
    private $httpBefore;

    // Menyiapkan lingkungan pengujian.
    protected function setUp(): void
    {
        parent::setUp();
        $this->httpBefore = Http::getFacadeRoot();
        // Hanya callback lokal yang dapat menjawab; URL lain ditolak.
        $http = new Factory();
        $http->preventStrayRequests();
        Http::swap($http);
        config(['hashing.bcrypt.rounds' => 4, 'design_images.search_enabled' => false,
            'design_images.local_assets' => [], 'ai.mockup_text_provider' => 'openai',
            'openai.api_key' => 'fixture-key', 'openai.mockup_model' => 'fixture-model',
            'cloudflare.account_id' => 'fixture-account', 'cloudflare.api_token' => 'fixture-token',
            'cloudflare.workers_ai_model' => 'fixture-cf',
            'ai_benchmark.openai_text' => ['model' => 'fixture-model',
            'input' => 1,
            'guard_input' => 1.25,
            'output' => 5],
            'ai_benchmark.cloudflare_text' => ['model' => 'fixture-cf', 'input' => 0.1, 'output' => 0.3],
            'ai_quota.application_budget_usd' => 1, 'ai_quota.budget_scope' => 'core-test',
            'ai_quota.request_cost_usd' => array_fill_keys(['mockup', 'page_regenerate', 'element_edit', 'section_edit', 'palette'], 1)]);
        Crypt::swap(new Encrypter(str_repeat('k', 32), 'AES-256-CBC'));
        DB::table('users')->insert([
            ['id' => 'USR-A',
                'username' => 'Akun A',
                'email' => 'a@example.invalid',
                'email_verified_at' => now()],
            ['id' => 'USR-B',
                'username' => 'Akun B',
                'email' => 'b@example.invalid',
                'email_verified_at' => now()],
        ]);
        DB::table('id_sequences')->insert(array_map(fn ($p) => ['prefix' => $p, 'next_value' => 0],
            ['USR', 'PRJ', 'PAL', 'CAT', 'DST', 'WEB', 'FNT', 'GEN', 'SUB']));
    }

    // Memulihkan lingkungan setelah pengujian.
    protected function tearDown(): void
    {
        if ($this->httpBefore) Http::swap($this->httpBefore);
        Crypt::clearResolvedInstance('encrypter');
        app()->forgetInstance('encrypter');
        parent::tearDown();
    }

    private function requestFor(array $data = [], string $user = 'USR-A'): Request
    {
        $request = Request::create('/', 'POST', [], [], [], ['CONTENT_TYPE' => 'application/json',
            'HTTP_ACCEPT' => 'application/json'],
            json_encode($data, JSON_THROW_ON_ERROR));
        $session = new Store('fixture', new ArraySessionHandler(120));
        $session->start();
        $session->put(['uig_user_id' => $user, 'uig_user' => ['name' => 'Akun A']]);
        $request->setLaravelSession($session);
        $request->attributes->set('uigUser', DB::table('users')->where('id', $user)->first());
        app()->instance('request', $request);
        app('redirect')->setSession($session);
        return $request;
    }

    private function aiRequest(string $operation): string
    {
        $id = (string) Str::uuid();
        DB::table('ai_requests')->insert(['id' => $id, 'user_id' => 'USR-A', 'client_key' => (string) Str::uuid(),
            'operation' => $operation, 'payload_hash' => str_repeat('a', 64), 'status' => 'running',
            'max_provider_calls' => 12,
            'expires_at' => now()->addHour(),
            'created_at' => now(),
            'updated_at' => now()]);
        return $id;
    }

    private function mockupInput(): array
    {
        return ['app_name' => 'Panel Uji', 'category' => 'productivity', 'style' => 'modern',
            'pages' => ['Dashboard'], 'palette' => ['name' => 'Uji', 'colors' => [
                'primary' => '#123456', 'secondary' => '#234567', 'accent' => '#345678',
                'background' => '#ffffff', 'text' => '#111111']]];
    }

    private function draftSource(): array
    {
        $html = '<section data-uig-editor-id="hero"><h1 data-uig-editor-id="title">Halo</h1><p>Isi lain</p></section>';
        $draft = \App\Support\MultipleDraftManager::create('USR-A', ['state' => [
            'type' => 'portfolio', 'application' => ['generationMode' => 'ai', 'site_structure' => 'multi_page',
                'aiMockup' => ['pages' => [['name' => 'Home', 'html' => $html]]]],
        ]], null, (string) Str::uuid())['draft'];
        return [$draft['draft_id'], $html];
    }

    public function test_login_terverifikasi_dan_perubahan_profil(): void
    {
        DB::table('users')->where('id', 'USR-A')->update(['password' => Hash::make('password-uji')]);
        DB::table('users')->insert(['id' => 'USR-DEMO', 'email' => 'demo@uigenesis.id']);
        $request = $this->requestFor(['email' => 'A@example.invalid', 'password' => 'password-uji']);
        $response = (new AuthController())->login($request);
        self::assertSame(302, $response->getStatusCode());
        self::assertSame('USR-A', $request->session()->get('uig_user_id'));
        $profile = $this->requestFor(['name' => 'Nama Baru']);
        $result = (new ProfileController())->update($profile)->getData(true);
        self::assertSame('Nama Baru', $result['user']['name']);
        self::assertSame('Nama Baru', DB::table('users')->where('id', 'USR-A')->value('username'));
        self::assertSame('Akun B', DB::table('users')->where('id', 'USR-B')->value('username'));
    }

    public function test_verifikasi_token_hanya_sekali_dan_validasi_profil(): void
    {
        DB::table('users')->where('id', 'USR-A')->update(['email_verified_at' => null,
            'verification_token_hash' => hash('sha256', 'fixture-token'),
            'verification_expires_at' => now()->addHour()]);
        $this->requestFor();
        $auth = new AuthController();
        self::assertSame(302, $auth->verifyEmail('fixture-token')->getStatusCode());
        self::assertNotNull(DB::table('users')->where('id', 'USR-A')->value('email_verified_at'));
        self::assertNull(DB::table('users')->where('id', 'USR-A')->value('verification_token_hash'));
        $auth->verifyEmail('fixture-token');
        try {
            (new ProfileController())->update($this->requestFor(['name' => 'Akun B']));
            self::fail('Nama duplikat seharusnya ditolak.');
        } catch (ValidationException $e) { self::assertArrayHasKey('name', $e->errors()); }
    }

    public function test_guard_menolak_sesi_dan_konfigurasi_invalid_sebelum_provider(): void
    {
        $guard = new GuardAiRequest();
        $next = fn () => response()->json(['ok' => true]);
        self::assertSame(401, $guard->handle($this->requestFor([], ''), $next, 'palette')->getStatusCode());
        config(['ai_quota.application_budget_usd' => 0]);
        self::assertSame(503, $guard->handle($this->requestFor(), $next, 'palette')->getStatusCode());
        self::assertSame(0, DB::table('ai_requests')->count());
    }

    public function test_guard_mencatat_sukses_gagal_dan_menolak_id_duplikat(): void
    {
        $guard = new GuardAiRequest();
        $request = $this->requestFor(['style' => 'modern']);
        $request->headers->set('X-AI-Request-ID', (string) Str::uuid());
        $response = $guard->handle($request, fn () => response()->json(['ok' => true]), 'palette');
        self::assertSame(200, $response->getStatusCode());
        self::assertSame('completed', DB::table('ai_requests')->value('status'));
        self::assertSame(409, $guard->handle($request, fn () => response()->json([]), 'palette')->getStatusCode());
        $second = $this->requestFor(['style' => 'natural']);
        $guard->handle($second, fn () => response()->json([], 422), 'palette');
        self::assertSame(1, DB::table('ai_requests')->where('status', 'failed')->count());
    }

    public function test_mockup_menolak_halaman_dan_kuota_sebelum_provider(): void
    {
        $controller = new AiMockupController();
        $input = $this->mockupInput();
        $input['pages'] = ['Dashboard', 'Satu', 'Dua', 'Tiga'];
        self::assertSame(422, $controller($this->requestFor($input))->getStatusCode());
        $input['pages'] = ['Dashboard'];
        $input['regenerate_page'] = 'Tidak Ada';
        self::assertSame(422, $controller($this->requestFor($input))->getStatusCode());
        unset($input['regenerate_page']);
        self::assertSame(400, $controller($this->requestFor($input))->getStatusCode());
        self::assertSame(0, DB::table('mockup_quota_reservations')->count());
    }

    public function test_generator_membuat_halaman_dengan_provider_tiruan_dan_tanpa_gambar_eksternal(): void
    {
        $request = $this->requestFor();
        $request->attributes->set('ai_request_id', $this->aiRequest('mockup'));
        $request->attributes->set('ai_operation', 'mockup');
        $page = ['name' => 'Dashboard',
            'html' => '<main><section><h1>Ringkasan</h1><p>'.str_repeat('Data laporan ', 12).'</p></section></main>',
            'css' => ':root{color:var(--text);background:var(--background)} .panel{color:var(--primary)}',
            'image_prompt' => 'none'];
        $calls = 0;
        Http::fake(function ($httpRequest) use ($page, &$calls) {
            if ($httpRequest->url() !== 'https://api.openai.com/v1/responses') throw new \RuntimeException('URL tidak diizinkan.');
            $calls++;
            return Http::response(['output_text' => json_encode(['pages' => [$page]]),
                'usage' => ['input_tokens' => 20, 'output_tokens' => 30, 'total_tokens' => 50]], 200);
        });
        $events = [];
        $method = new ReflectionMethod(AiMockupController::class, 'generate');
        $result = $method->invoke(new AiMockupController(), $this->mockupInput(), 'USR-A',
            function ($type, $data) use (&$events) { $events[] = $type; });
        self::assertSame('Dashboard', $result['pages'][0]['name']);
        self::assertNull($result['pages'][0]['image_url']);
        self::assertContains('page', $events);
        self::assertContains('image', $events);
        self::assertGreaterThanOrEqual(1, $calls);
        self::assertSame($calls, DB::table('ai_usage_events')->where('status', 'provider_ok')->count());
    }

    public function test_palet_dari_provider_tiruan_disimpan_dengan_kepemilikan(): void
    {
        $request = $this->requestFor(['style' => 'modern', 'category' => 'food', 'app_name' => 'Kopi']);
        $request->attributes->set('ai_request_id', $this->aiRequest('palette'));
        $request->attributes->set('ai_operation', 'palette');
        $palettes = [];
        foreach (['112233', 'aa3344', '22aa88'] as $i => $color) {
            $palettes[] = ['name' => 'Palet '.$i, 'colors' => ['primary' => '#'.$color, 'secondary' => '#'.$color,
                'accent' => '#'.$color, 'background' => '#'.$color, 'text' => '#'.$color]];
        }
        Http::fake(function ($httpRequest) use ($palettes) {
            if (!str_starts_with($httpRequest->url(), 'https://api.cloudflare.com/')) throw new \RuntimeException('URL tidak diizinkan.');
            return Http::response(['result' => ['response' => ['palettes' => $palettes]],
                'usage' => ['input_tokens' => 10, 'output_tokens' => 20, 'total_tokens' => 30]]);
        });
        $response = (new AiPaletteController())($request);
        self::assertSame(200, $response->getStatusCode(), $response->getContent());
        self::assertCount(3, $response->getData(true)['palettes']);
        self::assertSame(3, DB::table('palettes')->where('user_id', 'USR-A')->count());
        self::assertSame(0, DB::table('users')->where('id', 'USR-A')->value('mockups_used'));
    }

    public function test_preview_dan_konfirmasi_edit_ai_terikat_target_dan_pemilik(): void
    {
        [$id, $html] = $this->draftSource();
        $provider = new class extends AiElementProvider {
            // Meminta usulan perubahan dari provider AI.
            public function propose(array $target, string $instruction): array { return ['text' => 'Judul baru',
                'styles' => []]; }
            // Meminta usulan perubahan untuk section terpilih.
            public function proposeSection(array $target, string $instruction): array {
                return ['operations' => [['type' => 'text',
                    'target' => 'title',
                    'property' => '',
                    'value' => 'Judul baru']]];
            }
        };
        $base = ['draft_id' => $id,
            'revision' => 1,
            'page' => 'Home',
            'source_hash' => hash('sha256', $html),
            'instruction' => 'Ubah judul'];
        $source = new AiElementSource();
        foreach (['element' => [new AiElementEditController(), [0, 0], 'h1', 'title'],
            'section' => [new AiSectionEditController(), [0], 'section', 'hero']] as [$controller, $path, $tag, $target]) {
            $preview = $controller->preview($this->requestFor($base + ['path' => $path,
                'tag' => $tag,
                'target_id' => $target]), $source, $provider);
            self::assertSame(200, $preview->getStatusCode());
            $ticket = $preview->getData(true)['ticket'];
            $confirmed = $controller->confirm($this->requestFor(['ticket' => $ticket]), $source);
            self::assertSame($preview->getData(true)['patch'], $confirmed->getData(true)['patch']);
            try {
                $controller->confirm($this->requestFor(['ticket' => $ticket], 'USR-B'), $source);
                self::fail('Tiket lintas akun seharusnya ditolak.');
            } catch (HttpExceptionInterface $e) { self::assertSame(403, $e->getStatusCode()); }
            self::assertSame(422, $controller->confirm($this->requestFor(['ticket' => 'rusak']), $source)->getStatusCode());
        }
        self::assertSame(1, (int) DB::table('user_drafts')->where('id', $id)->value('revision'));
    }

    public function test_registrasi_dan_reset_password_menggunakan_email_tiruan(): void
    {
        $original = Mail::getFacadeRoot();
        $mail = new class {
            public int $calls = 0;
            public function raw(string $text, callable $callback): void { $this->calls++; }
        };
        Mail::swap($mail);
        try {
            $auth = new AuthController();
            $result = $auth->register($this->requestFor(['username' => 'Pengguna Baru',
                'email' => 'baru@example.invalid',
                'password' => 'password-uji', 'password_confirmation' => 'password-uji']));
            self::assertSame(302, $result->getStatusCode());
            $user = DB::table('users')->where('email', 'baru@example.invalid')->first();
            self::assertNotNull($user);
            self::assertNull($user->email_verified_at);
            self::assertTrue(Hash::check('password-uji', $user->password));
            $auth->sendPasswordReset($this->requestFor(['email' => 'baru@example.invalid']));
            self::assertTrue(DB::table('password_reset_tokens')->where('email', 'baru@example.invalid')->exists());
            self::assertSame(2, $mail->calls);
        } finally { Mail::swap($original); }
    }

    public function test_reset_password_valid_menghapus_token_dan_mengganti_hash(): void
    {
        DB::table('users')->where('id', 'USR-A')->update(['password' => Hash::make('lama-password')]);
        DB::table('password_reset_tokens')->insert(['email' => 'a@example.invalid',
            'token' => Hash::make('token-uji'),
            'created_at' => now()]);
        $auth = new AuthController();
        $response = $auth->resetPassword($this->requestFor(['email' => 'a@example.invalid', 'token' => 'token-uji',
            'password' => 'baru-password', 'password_confirmation' => 'baru-password']));
        self::assertSame(302, $response->getStatusCode());
        self::assertTrue(Hash::check('baru-password', DB::table('users')->where('id', 'USR-A')->value('password')));
        self::assertFalse(DB::table('password_reset_tokens')->where('email', 'a@example.invalid')->exists());
    }

    public function test_guard_menolak_batas_harian_dan_payload_berlebihan(): void
    {
        $guard = new GuardAiRequest();
        config(['plans.free.daily.palette' => 1]);
        $id = $this->aiRequest('palette');
        DB::table('ai_requests')->where('id', $id)->update(['status' => 'completed']);
        $called = false;
        $response = $guard->handle($this->requestFor(['style' => 'modern']), function () use (&$called) {
            $called = true; return response()->json([]);
        }, 'palette');
        self::assertSame(429, $response->getStatusCode());
        self::assertFalse($called);
        $large = $this->requestFor(['text' => str_repeat('a', 65537)]);
        self::assertSame(413, $guard->handle($large, fn () => response()->json([]), 'palette')->getStatusCode());
    }

    public function test_palet_provider_gagal_tidak_disimpan(): void
    {
        $request = $this->requestFor(['style' => 'modern', 'category' => 'food']);
        $request->attributes->set('ai_request_id', $this->aiRequest('palette'));
        $request->attributes->set('ai_operation', 'palette');
        Http::fake(fn () => Http::response(['error' => 'fixture'], 503));
        self::assertSame(502, (new AiPaletteController())($request)->getStatusCode());
        self::assertSame(0, DB::table('palettes')->count());
        self::assertSame('provider_error', DB::table('ai_usage_events')->value('status'));
    }

    public function test_pembayaran_simulasi_aktif_dan_status_lintas_akun_ditolak(): void
    {
        DB::table('plans')->insert(['id' => 'PLN-000001', 'code' => 'pro', 'price' => 49000, 'is_active' => true]);
        $payments = new SimulatedPayments();
        $order = $payments->create('USR-A', ['request_id' => (string) Str::uuid(), 'payment_method' => 'qris',
            'billing_name' => 'Akun A', 'billing_email' => 'a@example.invalid']);
        $payments->resolve($order->reference, 'success');
        $controller = new SimulatedPaymentController();
        $response = $controller->status($this->requestFor(), $order->reference, $payments, new SimulatedSubscriptions());
        self::assertSame('success', $response->getData(true)['status']);
        self::assertSame('active', $response->getData(true)['subscription']['status']);
        try {
            $controller->status($this->requestFor([], 'USR-B'), $order->reference, $payments, new SimulatedSubscriptions());
            self::fail('Pembayaran lintas akun harus ditolak.');
        } catch (HttpExceptionInterface $e) { self::assertSame(404, $e->getStatusCode()); }
    }

    public function test_generator_mengulang_json_rusak_secara_terbatas(): void
    {
        $request = $this->requestFor();
        $request->attributes->set('ai_request_id', $this->aiRequest('mockup'));
        $request->attributes->set('ai_operation', 'mockup');
        $calls = 0;
        Http::fake(function () use (&$calls) {
            $calls++;
            return Http::response(['output_text' => $calls === 1 ? '{rusak' : '{"pages":[{"name":"Dashboard"}]}',
                'usage' => ['input_tokens' => 5, 'output_tokens' => 5, 'total_tokens' => 10]]);
        });
        $method = new ReflectionMethod(AiMockupController::class, 'requestJson');
        $result = $method->invoke(new AiMockupController(), 'openai', 'fixture-model', ['Dashboard']);
        self::assertSame('Dashboard', $result['pages'][0]['name']);
        self::assertSame(2, $calls);
        self::assertSame(2, DB::table('ai_usage_events')->count());
    }

    public function test_generator_meneruskan_kegagalan_provider_tanpa_retry(): void
    {
        $request = $this->requestFor();
        $request->attributes->set('ai_request_id', $this->aiRequest('mockup'));
        $request->attributes->set('ai_operation', 'mockup');
        $calls = 0;
        Http::fake(function () use (&$calls) {
            $calls++;
            return Http::response(['error' => ['code' => 'insufficient_quota']], 429);
        });
        try {
            (new ReflectionMethod(AiMockupController::class, 'requestJson'))
                ->invoke(new AiMockupController(), 'openai', 'fixture-model', ['Dashboard']);
            self::fail('Batas provider harus dilaporkan.');
        } catch (\RuntimeException $e) { self::assertStringContainsString('quota/billing', $e->getMessage()); }
        self::assertSame(1, $calls);
        self::assertSame('provider_error', DB::table('ai_usage_events')->value('status'));
    }

    public function test_guard_mencatat_exception_tanpa_menyisakan_permintaan_aktif(): void
    {
        try {
            (new GuardAiRequest())->handle($this->requestFor(['action' => 'uji']), function () {
                throw new \RuntimeException('fixture');
            }, 'element_edit');
            self::fail('Exception harus diteruskan.');
        } catch (\RuntimeException $e) { self::assertSame('fixture', $e->getMessage()); }
        $row = DB::table('ai_requests')->first();
        self::assertSame('failed', $row->status);
        self::assertNull($row->active_key);
    }

    #[DataProvider('invalidPaletteStyles')]
    public function test_gaya_palet_tidak_valid_ditolak_sebelum_provider(mixed $style): void
    {
        $project = \App\Support\DraftProjectManager::ensure('USR-A', 'Proyek Uji', 'food', 'modern');
        DB::table('projects')->where('id', $project)->update(['flow_status' => 'completed']);
        $request = $this->requestFor(['style' => $style, 'category' => 'food', 'project_id' => $project]);
        $calls = 0;
        Http::fake(function () use (&$calls) { $calls++; return Http::response([], 500); });
        try {
            (new GuardAiRequest())->handle($request, fn ($r) => (new AiPaletteController())($r), 'palette');
            self::fail('Gaya tidak valid harus ditolak.');
        } catch (ValidationException $exception) {
            $response = app(\Illuminate\Contracts\Debug\ExceptionHandler::class)->render($request, $exception);
            self::assertSame(422, $response->getStatusCode());
            self::assertArrayHasKey('style', $response->getData(true)['errors']);
        }
        self::assertSame(0, $calls);
        self::assertSame(0, DB::table('palettes')->count());
        self::assertSame(0, DB::table('ai_usage_events')->count());
        self::assertSame(0, DB::table('ai_budget_accounts')->count());
        self::assertSame(0, (int) DB::table('users')->where('id', 'USR-A')->value('mockups_used'));
        self::assertSame('failed', DB::table('ai_requests')->value('status'));
    }

    public static function invalidPaletteStyles(): array
    {
        return [['tidak-dikenal'], ['Modern'], [''], [null], [str_repeat('a', 41)], [123], [['modern']]];
    }

    public function test_semua_gaya_palet_yang_didukung_tetap_berfungsi(): void
    {
        $palettes = [];
        foreach (['112233', 'aa3344', '22aa88'] as $i => $color) {
            $palettes[] = ['name' => 'Palet '.$i, 'colors' => array_fill_keys(
                ['primary', 'secondary', 'accent', 'background', 'text'], '#'.$color)];
        }
        $calls = 0;
        Http::fake(function ($request) use ($palettes, &$calls) {
            if (!str_starts_with($request->url(), 'https://api.cloudflare.com/')) throw new \RuntimeException('URL tidak diizinkan.');
            $calls++;
            return Http::response(['result' => ['response' => ['palettes' => $palettes]],
                'usage' => ['input_tokens' => 10, 'output_tokens' => 20, 'total_tokens' => 30]]);
        });
        foreach (['modern', 'playful', 'elegant', 'natural', 'minimal'] as $style) {
            $request = $this->requestFor(['style' => $style, 'category' => 'food', 'app_name' => 'Kopi']);
            $response = (new GuardAiRequest())->handle($request, fn ($r) => (new AiPaletteController())($r), 'palette');
            self::assertSame(200, $response->getStatusCode(), $style);
            self::assertCount(3, $response->getData(true)['palettes']);
            self::assertTrue(DB::table('design_styles')->where('code', $style)->exists());
        }
        self::assertSame(5, $calls);
        self::assertSame(15, DB::table('palettes')->where('user_id', 'USR-A')->count());
        self::assertSame(0, (int) DB::table('users')->where('id', 'USR-A')->value('mockups_used'));
    }
}
