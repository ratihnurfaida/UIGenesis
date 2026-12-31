<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Tautkan akun — UIGenesis</title>
  <link rel="icon" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/mobile-ux.css') }}?v={{ filemtime(public_path('assets/css/mobile-ux.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/auth-password.css') }}?v={{ filemtime(public_path('assets/css/auth-password.css')) }}">
</head>
<body class="auth-theme">
  <main class="tw:grid tw:min-h-screen tw:place-items-center tw:p-5">
    <section class="auth-form tw:w-full tw:max-w-[480px] tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-8">
      <h1 class="tw:mb-2 tw:text-[28px] tw:font-semibold tw:text-[var(--text-primary)]">Tautkan akun Google</h1>
      <p class="tw:mb-6 tw:text-[var(--text-secondary)]">Email {{ $email }} sudah terdaftar. Masukkan kata sandi UIGenesis untuk menautkan akun.</p>
      <form method="POST" action="{{ route('google.link.store') }}" class="tw:grid tw:gap-4">
        @csrf
        <label class="tw:grid tw:gap-2">
          <span>Kata sandi UIGenesis</span>
          <div class="input-group password-field">
            <i data-icon="key"></i>
            <input id="linkPassword" name="password" type="password" autocomplete="current-password" required
              class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-3 tw:text-[var(--text-primary)]">
            <button type="button" class="pw-toggle" data-password-toggle="linkPassword" aria-label="Tampilkan kata sandi" aria-pressed="false"><i data-icon="eye"></i></button>
          </div>
        </label>
        @error('password')<p role="alert" class="form-error">{{ $message }}</p>@enderror
        <button type="submit" class="tw:rounded-[14px] tw:bg-[var(--primary)] tw:p-3 tw:font-bold tw:text-white">Tautkan dan masuk</button>
        <a href="{{ route('login') }}" class="tw:text-center tw:text-[var(--primary)]">Batal</a>
      </form>
    </section>
  </main>
  <script src="{{ asset('assets/js/app.js') }}"></script>
  <script src="{{ asset('assets/js/auth-password-toggle.js') }}?v={{ filemtime(public_path('assets/js/auth-password-toggle.js')) }}"></script>
</body>
</html>
