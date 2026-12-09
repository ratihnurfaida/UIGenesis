<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Buat Akun — UIGenesis</title>
  <meta name="description" content="Buat akun UIGenesis untuk menyimpan palet warna dan mengembangkan ide desain menjadi mockup UI.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/style.css') }}">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
</head>
<body>
<div class="auth tw:grid tw:min-h-screen tw:grid-cols-[minmax(0,.88fr)_minmax(0,1.12fr)]">
  <aside class="auth-art">
    <div class="auth-brand-row">
      <a class="auth-back-link" href="{{ route('home') }}" aria-label="Kembali ke landing page" title="Kembali ke landing page">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
      </a>
      <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:text-[19px] tw:font-extrabold tw:tracking-[-.02em] tw:[&_b]:text-[var(--brand)]"><span class="tw:grid tw:size-[34px] tw:place-items-center tw:rounded-[10px] tw:bg-[conic-gradient(from_200deg,var(--brand),var(--brand-2),var(--brand-3),var(--brand))] tw:font-[var(--font)] tw:text-[23px] tw:font-extrabold tw:leading-none tw:text-white" aria-hidden="true">G</span><span>UI<b>Genesis</b></span></a>
    </div>
    <div>
      <div class="auth-swatches"><i style="background:#7b61f6"></i><i style="background:#f48eb9"></i><i style="background:#76bde9"></i><i style="background:#67c391"></i><i style="background:#f5df78"></i></div>
      <h2>Mulai buat mockup website sesuai kebutuhanmu.</h2>
      <p>Pilih template siap pakai atau isi kebutuhan aplikasi agar AI menyusun mockup untukmu.</p>
    </div>
    <p class="auth-quote">Sesuaikan warna, font, dan tampilan mockup sebelum menyimpan atau mengekspor hasilnya.</p>
  </aside>

  <main class="auth-form-wrap tw:relative tw:grid tw:place-items-center tw:bg-white tw:px-7 tw:py-9 tw:lg:px-[5vw]">
    <div class="auth-form tw:w-full tw:max-w-[480px]">
      <h1 class="tw:mb-2 tw:text-[28px]">Buat akun gratis</h1>
      <p class="tw:mb-6 tw:text-[var(--muted)]">Daftar dengan email aktif. Kamu perlu memverifikasi email sebelum masuk.</p>

      <form class="tw:grid tw:gap-4" method="POST" action="{{ route('register.store') }}">
        @csrf
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Username</span>
          <div class="input-group"><i data-icon="user"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" name="username" type="text" value="{{ old('username') }}" placeholder="Contoh: Nadia Putri Fatimah" autocomplete="username" maxlength="80" required></div>
          @error('username')<small class="form-error">{{ $message }}</small>@enderror
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Email</span>
          <div class="input-group"><i data-icon="mail"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
          @error('email')<small class="form-error">{{ $message }}</small>@enderror
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Password</span>
          <div class="input-group"><i data-icon="key"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="password" name="password" type="password" placeholder="Minimal 8 karakter" autocomplete="new-password" minlength="8" required style="padding-right:44px"><button type="button" class="pw-toggle" data-toggle="password" aria-label="Tampilkan password"><i data-icon="eye"></i></button></div>
          <small style="color:var(--muted);font-size:12px">Gunakan minimal 8 karakter agar akunmu lebih aman.</small>
          @error('password')<small class="form-error">{{ $message }}</small>@enderror
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Konfirmasi password</span>
          <div class="input-group"><i data-icon="key"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="password_confirmation" name="password_confirmation" type="password" placeholder="Ulangi password" autocomplete="new-password" minlength="8" required style="padding-right:44px"><button type="button" class="pw-toggle" data-toggle="password_confirmation" aria-label="Tampilkan konfirmasi password"><i data-icon="eye"></i></button></div>
        </label>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0] tw:rounded-[14px] tw:px-[26px] tw:py-[15px] tw:text-[15px] tw:w-full" type="submit">Buat Akun</button>
      </form>

      <p class="auth-foot tw:mt-6 tw:text-center tw:text-sm tw:text-[var(--muted)]">Sudah punya akun? <a class="tw:font-bold tw:text-[var(--brand)]" href="{{ route('login') }}">Masuk di sini</a><br><a class="tw:font-bold tw:text-[var(--brand)]" href="{{ route('home') }}">← Kembali ke beranda</a></p>
    </div>
  </main>
</div>
<script src="{{ asset('assets/js/app.js') }}"></script>
<script>
  document.querySelectorAll('[data-toggle]').forEach(button => button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.toggle);
    input.type = input.type === 'password' ? 'text' : 'password';
  }));
</script>
</body>
</html>
