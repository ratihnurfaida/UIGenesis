<?php

namespace Tests\Integration;

use App\Http\Controllers\AuthController;
use App\Http\Controllers\GoogleAuthController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\GoogleProvider;
use Laravel\Socialite\Two\User;
use Tests\Support\IsolatedMySqlTestCase;

require_once __DIR__.'/../Support/IsolatedMySqlTestCase.php';

final class GoogleOAuthTest extends IsolatedMySqlTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        DB::table('id_sequences')->insert(['prefix' => 'USR', 'next_value' => 100]);
        app('session.store')->flush();
    }

    private function request(array $input = []): Request
    {
        $request = Request::create('/auth/google/callback', 'GET', $input);
        $request->setLaravelSession(app('session.store'));
        return $request;
    }

    private function identity(string $id = 'google-123', bool $verified = true): void
    {
        $user = (new User())->setRaw(['email_verified' => $verified])->map([
            'id' => $id, 'email' => 'uji@example.com', 'name' => 'Pengguna Uji',
        ]);
        Socialite::swap(new class($user) {
            public function __construct(private User $identity) {}
            public function driver($name) { return $this; }
            public function user() { return $this->identity; }
        });
    }

    private function controller(): GoogleAuthController
    {
        return new GoogleAuthController(new AuthController());
    }

    public function test_new_user_and_returning_google_login(): void
    {
        $this->identity();
        $request = $this->request();
        $this->assertSame(route('dashboard'), $this->controller()->callback($request)->getTargetUrl());
        $account = DB::table('users')->where('google_id', 'google-123')->first();
        $this->assertSame('free', $account->plan);
        $this->assertSame(0, (int) $account->mockups_used);
        $this->assertNotNull($account->email_verified_at);
        $this->assertSame($account->id, $request->session()->get('uig_user_id'));
        $request->session()->forget(['uig_user_id', 'uig_user']);
        $this->controller()->callback($request);
        $this->assertSame(1, DB::table('users')->count());
        $this->assertSame($account->id, $request->session()->get('uig_user_id'));
    }

    public function test_existing_email_requires_local_password_before_linking(): void
    {
        DB::table('users')->insert(['id' => 'USR-000001', 'username' => 'uji',
            'email' => 'uji@example.com', 'password' => Hash::make('password-uji'),
            'plan' => 'pro', 'mockups_used' => 2, 'email_verified_at' => now()]);
        $this->identity();
        $request = $this->request();
        $controller = $this->controller();
        $this->assertSame(route('google.link'), $controller->callback($request)->getTargetUrl());
        $this->assertNull(DB::table('users')->value('google_id'));
        $this->assertNull($request->session()->get('uig_user_id'));
        $request->merge(['password' => 'salah']);
        $controller->link($request);
        $this->assertNull(DB::table('users')->value('google_id'));
        $request->merge(['password' => 'password-uji']);
        $this->assertSame(route('dashboard'), $controller->link($request)->getTargetUrl());
        $account = DB::table('users')->first();
        $this->assertSame('google-123', $account->google_id);
        $this->assertSame('pro', $account->plan);
        $this->assertSame(2, (int) $account->mockups_used);
        $this->assertSame(1, DB::table('users')->count());
    }

    public function test_unverified_identity_and_conflicting_link_are_rejected(): void
    {
        $this->identity('google-123', false);
        $request = $this->request();
        $this->assertSame(route('login'), $this->controller()->callback($request)->getTargetUrl());
        $this->assertSame(0, DB::table('users')->count());
        DB::table('users')->insert(['id' => 'USR-000001', 'email' => 'uji@example.com',
            'username' => 'uji', 'google_id' => 'other-google']);
        $this->identity();
        $this->assertSame(route('login'), $this->controller()->callback($request)->getTargetUrl());
        $this->assertSame(1, DB::table('users')->count());
        $this->assertNull($request->session()->get('uig_user_id'));
    }

    public function test_cancel_and_invalid_state_do_not_log_in(): void
    {
        $request = $this->request(['error' => 'access_denied']);
        $this->assertSame(route('login'), $this->controller()->callback($request)->getTargetUrl());
        $request = $this->request(['state' => 'invalid', 'code' => 'unused']);
        $request->session()->put('state', 'expected');
        $provider = new GoogleProvider($request, 'test', 'test', 'http://localhost/auth/google/callback');
        Socialite::swap(new class($provider) {
            public function __construct(private GoogleProvider $provider) {}
            public function driver($name) { return $this->provider; }
        });
        $this->assertSame(route('login'), $this->controller()->callback($request)->getTargetUrl());
        $this->assertNull($request->session()->get('uig_user_id'));
        $this->assertSame(0, DB::table('users')->count());
    }

    public function test_manual_session_and_logout_remain_available(): void
    {
        DB::table('users')->insert(['id' => 'USR-000001', 'username' => 'uji',
            'email' => 'manual@example.com', 'password' => Hash::make('password-uji'),
            'plan' => 'free', 'email_verified_at' => now()]);
        $request = $this->request(['email' => 'manual@example.com', 'password' => 'password-uji']);
        $auth = new AuthController();
        $this->assertSame(route('dashboard'), $auth->login($request)->getTargetUrl());
        $this->assertSame('USR-000001', $request->session()->get('uig_user_id'));
        $auth->logout($request);
        $this->assertNull($request->session()->get('uig_user_id'));
    }

    public function test_redirect_uses_state_and_expired_link_cannot_be_used(): void
    {
        $request = $this->request();
        $provider = new GoogleProvider($request, 'test', 'test', 'http://localhost/auth/google/callback');
        Socialite::swap(new class($provider) {
            public function __construct(private GoogleProvider $provider) {}
            public function driver($name) { return $this->provider; }
        });
        $url = $this->controller()->redirect($request)->getTargetUrl();
        parse_str(parse_url($url, PHP_URL_QUERY), $query);
        $this->assertSame('select_account', $query['prompt'] ?? null);
        $this->assertNotEmpty($query['state']);
        $this->assertSame($request->session()->get('state'), $query['state']);
        $request->session()->put('google_link', [
            'user_id' => 'USR-000001', 'google_id' => 'google-123',
            'email' => 'uji@example.com', 'expires_at' => now()->subSecond()->timestamp,
        ]);
        $this->assertSame(route('login'), $this->controller()->link($request)->getTargetUrl());
        $this->assertNull($request->session()->get('google_link'));
        $this->assertNull($request->session()->get('uig_user_id'));
    }
}
