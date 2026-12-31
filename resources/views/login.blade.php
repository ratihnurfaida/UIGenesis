{{-- Menampilkan formulir masuk pengguna. --}}<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#F8FAFC">
  <title>Masuk — UIGenesis</title>
  <meta name="description" content="Masuk ke UIGenesis untuk membuat palet warna dan mockup UI website.">
  <link rel="icon" type="image/svg+xml" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/mobile-ux.css') }}?v={{ filemtime(public_path('assets/css/mobile-ux.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/auth-password.css') }}?v={{ filemtime(public_path('assets/css/auth-password.css')) }}">
</head>
<body class="auth-theme">
@include('partials.uigenesis-mark')

<div class="auth tw:grid tw:min-h-screen tw:grid-cols-[minmax(0,.88fr)_minmax(0,1.12fr)] tw:max-[900px]:grid-cols-1">
  <aside class="auth-art tw:border-r tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:backdrop-blur-[18px]">
    <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-xl tw:font-semibold tw:tracking-[-.02em] tw:text-[var(--text-primary)]" aria-label="UIGenesis, beranda"><svg class="tw:size-9 tw:flex-none tw:drop-shadow-none" viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg><span>UIGenesis</span></a>
    <div>
      <div class="auth-swatches tw:overflow-hidden tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:shadow-sm" id="artSwatches">
        <i class="tw:bg-[#3730a3]"></i><i class="tw:bg-[#4f46e5]"></i><i class="tw:bg-[#818cf8]"></i><i class="tw:bg-[#c7d2fe]"></i><i class="tw:bg-[#eef2ff]"></i>
      </div>
      <h2 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:tracking-[-.03em] tw:text-[var(--text-primary)]">Buat mockup website sesuai kebutuhan aplikasi.</h2>
      <p class="tw:text-[var(--text-secondary)]">Pilih template siap pakai, atau isi kebutuhan aplikasi agar AI menyusun mockup untuk Anda.</p>
    </div>
    <p class="auth-quote tw:text-[var(--text-secondary)]">Mockup yang dibuat bisa diedit, disimpan sebagai proyek, dan diekspor sebagai kode.</p>
  </aside>

  <div class="auth-form-wrap tw:relative tw:grid tw:place-items-center tw:bg-transparent tw:px-7 tw:py-9 tw:lg:px-[5vw]">
    <div class="auth-form tw:w-full tw:max-w-[480px] tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-8 tw:shadow-sm tw:backdrop-blur-[10px] tw:max-[520px]:p-5">
      <a class="auth-mobile-brand" href="{{ route('home') }}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg>UIGenesis</a>
      <h1 class="tw:mb-2 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-[28px] tw:font-semibold tw:tracking-[-.03em] tw:text-[var(--text-primary)]">Selamat Datang</h1>
      <p class="tw:mb-6 tw:text-[var(--text-secondary)]">Masuk ke akun UIGenesis Anda untuk melanjutkan.</p>
      @if (session('status'))<div class="demo-box tw:mb-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-secondary)]" role="status">{{ session('status') }}@if (config('mail.default') === 'log')<br><small>Langkah login: buka storage/logs/laravel.log, cari pesan “Verifikasi akun UIGenesis”, klik tautannya, lalu masuk lagi dengan email dan kata sandi akun.</small>@endif</div>@endif

      <form id="loginForm" class="tw:grid tw:gap-4" method="POST" action="{{ route('login.store') }}">
        @csrf
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Email</span>
          <div class="input-group tw:[&_svg]:text-[var(--text-secondary)]"><i data-icon="mail"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="email" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Kata sandi</span>
          <div class="input-group password-field tw:[&_svg]:text-[var(--text-secondary)]"><i data-icon="key"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:py-[11px] tw:pr-11 tw:pl-3.5 tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="password" name="password" type="password" placeholder="Minimal 6 karakter" autocomplete="current-password" required>
            <button type="button" class="pw-toggle" data-password-toggle="password" data-password-label="kata sandi" aria-label="Tampilkan kata sandi" aria-pressed="false"><i data-icon="eye"></i></button>
          </div>
        </label>
        <div class="auth-row tw:flex tw:justify-end tw:text-sm">
          <a class="tw:font-bold tw:text-[var(--primary)] hover:tw:underline" href="{{ route('password.request') }}">Lupa kata sandi?</a>
        </div>
        <div class="form-error tw:text-[var(--error)]" id="formError" role="alert">{{ $errors->first('email') ?: $errors->first('password') }}</div>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[14px] tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-[26px] tw:py-[15px] tw:text-[15px] tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&:disabled]:cursor-not-allowed tw:[&:disabled]:opacity-60 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" type="submit" id="submitBtn">Masuk</button>
        <div class="divider tw:text-[var(--text-secondary)]">atau</div>
        @include('partials.google-auth-button')
      </form>

      <p class="auth-foot tw:mt-6 tw:text-center tw:text-sm tw:text-[var(--text-secondary)]">Belum punya akun? <a class="tw:font-bold tw:text-[var(--primary)] hover:tw:underline" href="{{ route('register') }}">Daftar gratis</a><br><a class="tw:font-bold tw:text-[var(--primary)] hover:tw:underline" href="{{ route('home') }}">← Kembali ke beranda</a></p>
    </div>
  </div>
</div>

<script src="{{ asset('assets/js/app.js') }}"></script>
<script src="{{ asset('assets/js/auth-password-toggle.js') }}?v={{ filemtime(public_path('assets/js/auth-password-toggle.js')) }}"></script>
<script>
  (function () {
    const form = document.getElementById('loginForm');
    const email = document.getElementById('email');
    const pass = document.getElementById('password');
    const err = document.getElementById('formError');
    const btn = document.getElementById('submitBtn');

    form.addEventListener('submit', () => {
      btn.disabled = true;
      btn.textContent = 'Memproses…';
    });

    // Gently cycle the art swatches
    const sets = [
      ['#3730a3', '#4f46e5', '#818cf8', '#c7d2fe', '#eef2ff'],
      ['#312e81', '#4338ca', '#6366f1', '#a5b4fc', '#e0e7ff'],
      ['#3730a3', '#4f46e5', '#6366f1', '#c7d2fe', '#f1f5f9'],
      ['#3730a3', '#4f46e5', '#818cf8', '#c7d2fe', '#eef2ff']
    ];
    let k = 0;
    const sw = [...document.querySelectorAll('#artSwatches i')];
    sw.forEach(i => { i.style.transition = 'background .8s'; });
    setInterval(() => { k = (k + 1) % sets.length; sw.forEach((i, n) => { i.style.background = sets[k][n]; }); }, 3000);
  })();
</script>
</body>
</html>
