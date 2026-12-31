<?php
// Menangani autentikasi dan pemulihan akun.

namespace App\Http\Controllers;

use App\Support\ReadableCode;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\View\View;
use Throwable;

class AuthController
{
    private const DEMO_EMAIL = 'demo@uigenesis.id';

    public function showLogin(): View
    {
        return view('login');
    }

    public function showRegister(): View
    {
        return view('register');
    }

    public function showForgotPassword(): View
    {
        return view('forgot-password');
    }

    // Mengirim tautan reset kata sandi.
    public function sendPasswordReset(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $email = Str::lower(trim($data['email']));
        $key = 'password-reset|'.$request->ip().'|'.$email;
        if (RateLimiter::tooManyAttempts($key, 3)) {
            return back()->withErrors(['email' => 'Terlalu banyak permintaan. Coba lagi dalam beberapa menit.'])->withInput();
        }
        RateLimiter::hit($key, 300);

        $user = DB::table('users')->where('email', $email)->first();
        if ($user) {
            $token = Str::random(64);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $email],
                ['token' => Hash::make($token), 'created_at' => now()],
            );

            try {
                $url = route('password.reset', ['token' => $token]).'?email='.urlencode($email);
                Mail::raw("Kami menerima permintaan untuk mengganti password akun UIGenesis Anda. Buka tautan berikut dalam 60 menit:\n\n{$url}\n\nJika Anda tidak meminta perubahan password, abaikan email ini.", function ($message) use ($email): void {
                    $message->to($email)->subject('Atur ulang password UIGenesis');
                });
            } catch (Throwable $exception) {
                report($exception);
                return back()->withErrors(['email' => 'Email pemulihan gagal dikirim. Periksa konfigurasi email lalu coba lagi.'])->withInput();
            }
        }

        return back()->with('status', 'Jika email terdaftar, tautan untuk mengatur ulang password akan dikirim.');
    }

    public function showResetPassword(Request $request, string $token): View|RedirectResponse
    {
        $email = Str::lower(trim((string) $request->query('email')));
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (!$record || !$record->created_at || now()->diffInMinutes($record->created_at) > 60 || !Hash::check($token, $record->token)) {
            return redirect()->route('password.request')->withErrors(['email' => 'Tautan reset password tidak valid atau sudah kedaluwarsa. Minta tautan baru.']);
        }

        return view('reset-password', ['email' => $email, 'token' => $token]);
    }

    // Memperbarui kata sandi melalui token reset.
    public function resetPassword(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $email = Str::lower(trim($data['email']));
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();
        if (!$record || !$record->created_at || now()->diffInMinutes($record->created_at) > 60 || !Hash::check($data['token'], $record->token)) {
            return redirect()->route('password.request')->withErrors(['email' => 'Tautan reset password tidak valid atau sudah kedaluwarsa. Minta tautan baru.']);
        }

        DB::table('users')->where('email', $email)->update([
            'password' => Hash::make($data['password']),
            'updated_at' => now(),
        ]);
        DB::table('password_reset_tokens')->where('email', $email)->delete();

        return redirect()->route('login')->with('status', 'Password berhasil diperbarui. Silakan masuk dengan password baru.');
    }

    public function register(Request $request): RedirectResponse
    {
        $registrationKey = 'register|'.$request->ip();
        if (RateLimiter::tooManyAttempts($registrationKey, 5)) {
            return back()->withErrors(['email' => 'Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.'])->withInput($request->except('password', 'password_confirmation'));
        }
        $data = $request->validate([
            'username' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [
            'username.required' => 'Username wajib diisi.',
            'email.email' => 'Masukkan alamat email yang valid.',
            'password.min' => 'Password minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password belum cocok.',
        ]);

        $email = Str::lower(trim($data['email']));
        $this->importLegacyAccounts();
        if ($email === self::DEMO_EMAIL || DB::table('users')->where('email', $email)->exists()) {
            RateLimiter::hit($registrationKey, 3600);
            return back()->withErrors(['email' => 'Email ini sudah terdaftar. Silakan masuk.'])->withInput($request->except('password', 'password_confirmation'));
        }
        RateLimiter::hit($registrationKey, 3600);

        $token = Str::random(64);
        $now = now();
        $id = ReadableCode::nextId('users');
        DB::table('users')->insert([
            'id' => $id,
            'username' => $this->uniqueUsername($data['username'], $email),
            'email' => $email,
            'password' => Hash::make($data['password']),
            'verification_token_hash' => hash('sha256', $token),
            'verification_expires_at' => $now->copy()->addHour(),
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        if (!$this->sendVerification($email, $token)) {
            return redirect()->route('login')->with('status', 'Akun sudah dibuat. Email verifikasi belum terkirim; periksa konfigurasi email lalu coba masuk untuk meminta tautan baru.');
        }

        $message = config('mail.default') === 'log'
            ? 'Akun dibuat untuk '.$email.'. Mode lokal tidak mengirim email; buka tautan verifikasi di storage/logs/laravel.log sebelum masuk.'
            : 'Akun dibuat untuk '.$email.'. Buka tautan verifikasi yang dikirim ke email tersebut sebelum masuk.';
        return redirect()->route('login')->with('status', $message);
    }

    // Memeriksa tautan verifikasi email.
    public function verifyEmail(string $token): RedirectResponse
    {
        $account = DB::table('users')
            ->where('verification_token_hash', hash('sha256', $token))
            ->where('verification_expires_at', '>', now())
            ->first();

        if (!$account) {
            return redirect()->route('login')->withErrors(['email' => 'Tautan verifikasi tidak valid atau sudah kedaluwarsa. Masuk untuk meminta tautan baru.']);
        }

        DB::table('users')->where('id', $account->id)->update([
            'email_verified_at' => now(),
            'verification_token_hash' => null,
            'verification_expires_at' => null,
            'updated_at' => now(),
        ]);

        return redirect()->route('login')->with('status', 'Email berhasil diverifikasi. Silakan masuk dengan akunmu.');
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:6'],
        ], [
            'email.email' => 'Format email tidak valid.',
            'password.min' => 'Password minimal 6 karakter.',
        ]);

        $email = Str::lower(trim($credentials['email']));
        $key = Str::transliterate($email.'|'.$request->ip());
        if (RateLimiter::tooManyAttempts($key, 8)) {
            return back()->withErrors(['email' => 'Terlalu banyak percobaan masuk. Coba lagi dalam satu menit.'])->onlyInput('email');
        }

        $this->ensureDemoAccount();
        $this->importLegacyAccounts();
        $account = DB::table('users')->where('email', $email)->first();
        if (!$account || !Hash::check($credentials['password'], $account->password)) {
            RateLimiter::hit($key, 60);
            return back()->withErrors(['email' => 'Email atau password tidak cocok. Jika belum punya akun, silakan daftar.'])->onlyInput('email');
        }

        if (!$account->email_verified_at) {
            $verificationKey = 'verify-resend|'.$account->id.'|'.$request->ip();
            if (RateLimiter::tooManyAttempts($verificationKey, 1)) {
            return back()->with('status', 'Tautan verifikasi untuk '.$email.' baru saja dibuat. Periksa email atau file log, lalu coba lagi dalam satu menit.');
            }
            RateLimiter::hit($verificationKey, 60);
            $token = Str::random(64);
            DB::table('users')->where('id', $account->id)->update([
                'verification_token_hash' => hash('sha256', $token),
                'verification_expires_at' => now()->addHour(),
                'updated_at' => now(),
            ]);
            $sent = $this->sendVerification($email, $token);
            if (!$sent) {
                return back()->with('status', 'Email '.$email.' belum diverifikasi. Pengiriman tautan gagal; periksa konfigurasi Gmail SMTP di .env.');
            }
            $message = config('mail.default') === 'log'
                ? 'Email '.$email.' belum diverifikasi. Mode lokal tidak mengirim email; buka tautan verifikasi di storage/logs/laravel.log.'
                : 'Email '.$email.' belum diverifikasi. Tautan baru sudah dikirim ke alamat tersebut.';
            return back()->with('status', $message);
        }

        RateLimiter::clear($key);
        $this->startSession($request, $account);
        return redirect()->intended(route('dashboard'));
    }

    public function logout(Request $request): RedirectResponse
    {
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return redirect()->route('home');
    }

    private function ensureDemoAccount(): void
    {
        if (DB::table('users')->where('email', self::DEMO_EMAIL)->exists()) return;
        DB::table('users')->insert([
            'id' => ReadableCode::nextId('users'),
            'email' => self::DEMO_EMAIL,
            'password' => Hash::make('demo123'),
            'email_verified_at' => now(),
            'username' => $this->uniqueUsername('Demo Designer', self::DEMO_EMAIL),
            'plan' => 'free',
            'mockups_used' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function importLegacyAccounts(?string $onlyEmail = null): void
    {
        $path = storage_path('app/private/accounts.json');
        if (!is_file($path)) {
            return;
        }
        $legacy = json_decode(file_get_contents($path), true);
        if (!is_array($legacy)) {
            return;
        }
        foreach ($legacy as $email => $account) {
            if ($onlyEmail !== null && Str::lower((string) $email) !== $onlyEmail) continue;
            if (!is_string($email) || !filter_var($email, FILTER_VALIDATE_EMAIL) || !is_array($account) || empty($account['password'])) {
                continue;
            }
            $now = now();
            $normalizedEmail = Str::lower($email);
            if (DB::table('users')->where('email', $normalizedEmail)->exists()) continue;
            DB::table('users')->insert([
                'id' => ReadableCode::nextId('users'),
                'email' => $normalizedEmail,
                'password' => $account['password'],
                'username' => $this->uniqueUsername((string) ($account['name'] ?? 'Pengguna UIGenesis'), $email),
                'plan' => 'free',
                'mockups_used' => 0,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    public function uniqueUsername(string $name, string $email): string
    {
        $base = Str::slug($name) ?: Str::slug(Str::before($email, '@')) ?: 'pengguna';
        $base = mb_substr($base, 0, 180);
        $username = $base;
        $suffix = 2;

        while (DB::table('users')->where('username', $username)->exists()) {
            $username = mb_substr($base, 0, 180 - strlen((string) $suffix)).'-'.$suffix;
            $suffix++;
        }

        return $username;
    }

    public function startSession(Request $request, object $account): void
    {
        $request->session()->regenerate();
        $request->session()->put([
            'uig_user_id' => (string) $account->id,
            'uig_user' => ['name' => $account->username,
            'email' => $account->email,
            'plan' => ucfirst($account->plan ?? 'free')],
        ]);
    }

    // Mengirim tautan verifikasi akun.
    private function sendVerification(string $email, string $token): bool
    {
        try {
            $url = route('verify-email', ['token' => $token]);
            Mail::raw("Verifikasi akun UIGenesis dengan membuka tautan ini:\n\n{$url}\n\nTautan berlaku selama satu jam.", function ($message) use ($email): void {
                $message->to($email)->subject('Verifikasi akun UIGenesis');
            });
            return true;
        } catch (Throwable $exception) {
            report($exception);
            return false;
        }
    }
}
