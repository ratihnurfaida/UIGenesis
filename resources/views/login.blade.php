<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Masuk — UIGenesis</title>
  <meta name="description" content="Masuk ke UIGenesis untuk membuat palet warna dan mockup UI website.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/style.css') }}">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
</head>
<body>
<div class="auth tw:grid tw:min-h-screen tw:grid-cols-[minmax(0,.88fr)_minmax(0,1.12fr)]">
  <aside class="auth-art">
    <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:text-[19px] tw:font-extrabold tw:tracking-[-.02em] tw:[&_b]:text-[var(--brand)]"><span class="tw:grid tw:size-[34px] tw:place-items-center tw:rounded-[10px] tw:bg-[conic-gradient(from_200deg,var(--brand),var(--brand-2),var(--brand-3),var(--brand))] tw:font-[var(--font)] tw:text-[23px] tw:font-extrabold tw:leading-none tw:text-white" aria-hidden="true">G</span><span>UI<b>Genesis</b></span></a>
    <div>
      <div class="auth-swatches" id="artSwatches">
        <i style="background:#7b61f6"></i><i style="background:#f48eb9"></i><i style="background:#76bde9"></i><i style="background:#67c391"></i><i style="background:#f5df78"></i>
      </div>
      <h2>Buat mockup website sesuai kebutuhan aplikasi.</h2>
      <p>Pilih template siap pakai, atau isi kebutuhan aplikasi agar AI menyusun mockup untuk Anda.</p>
    </div>
    <p class="auth-quote">Mockup yang dibuat bisa diedit, disimpan sebagai proyek, dan diekspor dalam format HTML.</p>
  </aside>

  <div class="auth-form-wrap tw:relative tw:grid tw:place-items-center tw:bg-white tw:px-7 tw:py-9 tw:lg:px-[5vw]">
    <div class="auth-form tw:w-full tw:max-w-[480px]">
      <h1 class="tw:mb-2 tw:text-[28px]">Selamat Datang</h1>
      <p class="tw:mb-6 tw:text-[var(--muted)]">Masuk ke akun UIGenesis Anda untuk melanjutkan.</p>
      @if (session('status'))<div class="demo-box" role="status" style="margin:0 0 18px;color:var(--ink-2)">{{ session('status') }}@if (config('mail.default') === 'log')<br><small>Langkah login: buka storage/logs/laravel.log, cari pesan “Verifikasi akun UIGenesis”, klik tautannya, lalu masuk lagi dengan email dan password akun.</small>@endif</div>@endif

      <form id="loginForm" class="tw:grid tw:gap-4" method="POST" action="{{ route('login.store') }}">
        @csrf
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Email</span>
          <div class="input-group"><i data-icon="mail"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="email" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Password</span>
          <div class="input-group"><i data-icon="key"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="password" name="password" type="password" placeholder="Minimal 6 karakter" autocomplete="current-password" required style="padding-right:44px">
            <button type="button" class="pw-toggle" id="pwToggle" aria-label="Tampilkan password"><i data-icon="eye"></i></button>
          </div>
        </label>
        <div class="auth-row tw:flex tw:items-center tw:justify-between tw:text-sm">
          <label class="tw:flex tw:cursor-pointer tw:items-center tw:gap-2 tw:text-[var(--ink-2)]"><input type="checkbox" id="remember" checked> Ingat saya</label>
          <a class="tw:font-bold tw:text-[var(--brand)]" href="{{ route('password.request') }}">Lupa password?</a>
        </div>
        <div class="form-error" id="formError" role="alert">{{ $errors->first('email') ?: $errors->first('password') }}</div>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0] tw:rounded-[14px] tw:px-[26px] tw:py-[15px] tw:text-[15px] tw:w-full" type="submit" id="submitBtn">Masuk</button>
        <div class="divider">atau</div>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[14px] tw:px-[26px] tw:py-[15px] tw:text-[15px] tw:w-full" type="button" id="googleBtn">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z"/></svg>
          Masuk dengan Google (demo)
        </button>
      </form>

      <div class="demo-box">
        <div>Akun demo:<br><code>demo@uigenesis.id</code> / <code>demo123</code></div>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px] tw:bg-[var(--ink)] tw:text-white hover:tw:bg-[#26263a]" id="fillDemo" type="button">Isi Otomatis</button>
      </div>
      <p class="auth-foot tw:mt-6 tw:text-center tw:text-sm tw:text-[var(--muted)]">Belum punya akun? <a class="tw:font-bold tw:text-[var(--brand)]" href="{{ route('register') }}">Daftar gratis</a><br><a class="tw:font-bold tw:text-[var(--brand)]" href="{{ route('home') }}">← Kembali ke beranda</a></p>
    </div>
  </div>
</div>

<script src="{{ asset('assets/js/app.js') }}"></script>
<script>
  (function () {
    const DEMO_ACCOUNT = { email: 'demo@uigenesis.id', password: 'demo123' };
    const form = document.getElementById('loginForm');
    const email = document.getElementById('email');
    const pass = document.getElementById('password');
    const err = document.getElementById('formError');
    const btn = document.getElementById('submitBtn');

    form.addEventListener('submit', () => {
      btn.disabled = true;
      btn.textContent = 'Memproses…';
    });

    document.getElementById('fillDemo').addEventListener('click', () => {
      email.value = DEMO_ACCOUNT.email;
      pass.value = DEMO_ACCOUNT.password;
      err.textContent = '';
      email.focus();
    });

    document.getElementById('googleBtn').addEventListener('click', () => {
      email.value = DEMO_ACCOUNT.email;
      pass.value = DEMO_ACCOUNT.password;
      form.requestSubmit();
    });

    document.getElementById('pwToggle').addEventListener('click', () => {
      pass.type = pass.type === 'password' ? 'text' : 'password';
    });

    // Gently cycle the art swatches
    const sets = [
      ['#6d4aff', '#00c2a8', '#ff7a59', '#fbfaff', '#1b1530'],
      ['#8b5a2b', '#d4a373', '#e76f51', '#fdf8f3', '#2b1d12'],
      ['#0369a1', '#06b6d4', '#f59e0b', '#f5fbff', '#0b2233'],
      ['#db2777', '#f9a8d4', '#7c3aed', '#fff7fb', '#3b0d22']
    ];
    let k = 0;
    const sw = [...document.querySelectorAll('#artSwatches i')];
    sw.forEach(i => { i.style.transition = 'background .8s'; });
    setInterval(() => { k = (k + 1) % sets.length; sw.forEach((i, n) => { i.style.background = sets[k][n]; }); }, 3000);
  })();
</script>
</body>
</html>
