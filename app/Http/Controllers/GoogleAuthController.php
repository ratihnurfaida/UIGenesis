<?php

namespace App\Http\Controllers;

use App\Support\ReadableCode;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\RequestException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\AbstractProvider;
use Throwable;

class GoogleAuthController
{
    public function __construct(private AuthController $auth) {}

    public function redirect(Request $request)
    {
        $request->session()->forget('google_link');
        try {
            // Tampilkan pemilihan akun setiap kali tanpa meminta persetujuan ulang.
            return Socialite::driver('google')->with(['prompt' => 'select_account'])->redirect();
        } catch (Throwable) {
            return $this->failed();
        }
    }

    public function callback(Request $request): RedirectResponse
    {
        if ($request->has('error')) {
            $request->session()->forget('state');
            return redirect()->route('login')->with('status', 'Login Google dibatalkan. Anda dapat mencoba kembali.');
        }

        $stage = 'provider';
        try {
            // Socialite memeriksa state sesi sebelum menukar kode OAuth.
            $provider = Socialite::driver('google');
            // Gunakan bundle CA aplikasi bila tersedia, dengan verifikasi TLS aktif.
            $ca = config('services.google.ca_bundle') ?: config('midtrans.ca_bundle');
            if ($ca && $provider instanceof AbstractProvider) {
                if (!is_string($ca) || !is_file($ca) || !($handle = @fopen($ca, 'rb'))) {
                    throw new \RuntimeException('Bundle sertifikat tidak tersedia.');
                }
                fclose($handle);
                $provider->setHttpClient(new Client(['verify' => $ca, 'connect_timeout' => 5, 'timeout' => 15]));
            }
            $identity = $provider->user();
            $stage = 'identity';
            $id = (string) $identity->getId();
            $email = Str::lower(trim((string) $identity->getEmail()));
            $verified = $identity->user['email_verified'] ?? $identity->user['verified_email'] ?? false;
            if (!in_array($verified, [true, 'true', 1, '1'], true)
                || $id === '' || strlen($id) > 255 || strlen($email) > 255
                || !filter_var($email, FILTER_VALIDATE_EMAIL) || $email === 'demo@uigenesis.id') {
                return $this->failed();
            }

            $stage = 'account';
            $this->auth->importLegacyAccounts($email);
            $result = DB::transaction(function () use ($id, $email, $identity) {
                $linked = DB::table('users')->where('google_id', $id)->lockForUpdate()->first();
                if ($linked) return ['account' => $linked];

                $account = DB::table('users')->where('email', $email)->lockForUpdate()->first();
                if ($account) {
                    return $account->google_id === null
                        ? ['link' => $account->id] : ['conflict' => true];
                }

                $name = trim((string) $identity->getName()) ?: Str::before($email, '@');
                $userId = ReadableCode::nextId('users');
                DB::table('users')->insert([
                    'id' => $userId,
                    'google_id' => $id,
                    'email' => $email,
                    'username' => $this->auth->uniqueUsername($name, $email),
                    'password' => Hash::make(Str::random(64)),
                    'email_verified_at' => now(),
                    'plan' => 'free',
                    'mockups_used' => 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                return ['account' => DB::table('users')->where('id', $userId)->first()];
            }, 3);

            if (isset($result['link'])) {
                $request->session()->put('google_link', [
                    'user_id' => $result['link'], 'google_id' => $id,
                    'email' => $email, 'expires_at' => now()->addMinutes(10)->timestamp,
                ]);
                return redirect()->route('google.link');
            }
            if (!isset($result['account'])) return $this->failed();
            $request->session()->forget('google_link');
            $this->auth->startSession($request, $result['account']);
            return redirect()->route('dashboard');
        } catch (Throwable $exception) {
            // Catat kategori saja; pesan penyedia dapat memuat data sensitif.
            Log::warning('Google OAuth gagal.', [
                'stage' => $stage,
                'exception' => class_basename($exception),
                'curl_errno' => $exception instanceof RequestException
                    ? ($exception->getHandlerContext()['errno'] ?? null) : null,
            ]);
            return $this->failed();
        }
    }

    public function showLink(Request $request)
    {
        $pending = $this->pending($request);
        return $pending ? view('google-link', ['email' => $pending['email']]) : $this->failed();
    }

    public function link(Request $request): RedirectResponse
    {
        $pending = $this->pending($request);
        if (!$pending) return $this->failed();
        $request->validate(['password' => ['required', 'string', 'max:1024']]);

        try {
            $account = DB::transaction(function () use ($pending, $request) {
                $account = DB::table('users')->where('id', $pending['user_id'])
                    ->where('email', $pending['email'])->lockForUpdate()->first();
                if (!$account || !$account->password || !Hash::check($request->input('password'), $account->password)
                    || ($account->google_id !== null && $account->google_id !== $pending['google_id'])
                    || DB::table('users')->where('google_id', $pending['google_id'])
                        ->where('id', '<>', $account->id)->exists()) return null;

                DB::table('users')->where('id', $account->id)->update([
                    'google_id' => $pending['google_id'],
                    'email_verified_at' => $account->email_verified_at ?: now(),
                    'verification_token_hash' => null, 'verification_expires_at' => null,
                    'updated_at' => now(),
                ]);
                return $account;
            }, 3);
        } catch (Throwable) {
            return $this->failed();
        }
        if (!$account) {
            return back()->withErrors(['password' => 'Kata sandi tidak sesuai atau akun tidak dapat ditautkan.']);
        }
        $request->session()->forget('google_link');
        $this->auth->startSession($request, $account);
        return redirect()->route('dashboard');
    }

    private function pending(Request $request): ?array
    {
        $pending = $request->session()->get('google_link');
        if (!is_array($pending) || ($pending['expires_at'] ?? 0) <= now()->timestamp) {
            $request->session()->forget('google_link');
            return null;
        }
        return $pending;
    }

    private function failed(): RedirectResponse
    {
        return redirect()->route('login')->withErrors([
            'email' => 'Login Google belum dapat diselesaikan. Silakan coba kembali.',
        ]);
    }
}
