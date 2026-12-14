<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#1e0310">
  <title>Buat Akun — UIGenesis</title>
  <meta name="description" content="Buat akun UIGenesis untuk menyimpan palet warna dan mengembangkan ide desain menjadi mockup UI.">
  <link rel="icon" type="image/svg+xml" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
</head>
<body class="auth-theme tw:min-h-screen tw:bg-fixed tw:font-[family-name:Inter,system-ui,sans-serif] tw:text-white tw:antialiased tw:[color-scheme:dark] tw:[--brand:#c42a55] tw:[--brand-2:#9c1d40] tw:[--brand-3:#f0a5ba] tw:bg-[radial-gradient(1100px_620px_at_50%_-8%,rgba(196,42,85,.55),transparent_65%),radial-gradient(800px_520px_at_100%_38%,rgba(156,29,64,.38),transparent_70%),radial-gradient(800px_520px_at_0%_72%,rgba(116,20,47,.5),transparent_70%),linear-gradient(180deg,#33061a_0%,#1b020e_100%)]">
<svg width="0" height="0" class="tw:absolute" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="ugTile" x1="8" y1="2" x2="56" y2="62" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e8467f"/><stop offset=".5" stop-color="#9c1d40"/><stop offset="1" stop-color="#40091f"/></linearGradient>
    <linearGradient id="ugGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="ugInk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f6cdd8"/></linearGradient>
    <clipPath id="ugClip"><rect x="2" y="2" width="60" height="60" rx="17"/></clipPath>
    <symbol id="ug-mark" viewBox="0 0 64 64">
      <rect x="2" y="2" width="60" height="60" rx="17" fill="url(#ugTile)"/>
      <g clip-path="url(#ugClip)"><ellipse cx="32" cy="2" rx="40" ry="28" fill="url(#ugGloss)"/></g>
      <rect x="2.6" y="2.6" width="58.8" height="58.8" rx="16.4" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/>
      <path d="M41.2 18.9A16 16 0 1 0 48 32H35" fill="none" stroke="url(#ugInk)" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M50 12.6 51.5 16.5 55.4 18 51.5 19.5 50 23.4 48.5 19.5 44.6 18 48.5 16.5Z" fill="#fff"/>
    </symbol>
  </defs>
</svg>

<div class="auth tw:grid tw:min-h-screen tw:grid-cols-[minmax(0,.88fr)_minmax(0,1.12fr)] tw:max-[900px]:grid-cols-1">
  <aside class="auth-art tw:border-r tw:border-solid tw:border-white/[.08] tw:bg-[linear-gradient(180deg,rgba(27,2,14,.72),rgba(27,2,14,.5))] tw:text-white tw:backdrop-blur-[18px]">
    <div class="auth-brand-row">
      <a class="auth-back-link tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:text-white hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12]" href="{{ route('home') }}" aria-label="Kembali ke landing page" title="Kembali ke landing page">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
      </a>
      <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-xl tw:font-semibold tw:tracking-[-.02em] tw:text-white" aria-label="UIGenesis, beranda"><svg class="tw:size-9 tw:flex-none tw:drop-shadow-[0_6px_14px_rgba(196,42,85,.55)]" viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg><span>UIGenesis</span></a>
    </div>
    <div>
      <div class="auth-swatches tw:overflow-hidden tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_30px_60px_-30px_rgba(0,0,0,.7)]"><i class="tw:bg-[#7a1737]"></i><i class="tw:bg-[#a52d52]"></i><i class="tw:bg-[#d75f82]"></i><i class="tw:bg-[#f2b3c5]"></i><i class="tw:bg-[#fbe9ee]"></i></div>
      <h2 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:tracking-[-.03em] tw:text-white">Mulai buat mockup website sesuai kebutuhanmu.</h2>
      <p class="tw:text-white/70">Pilih template siap pakai atau isi kebutuhan aplikasi agar AI menyusun mockup untukmu.</p>
    </div>
    <p class="auth-quote tw:text-white/60">Sesuaikan warna, font, dan tampilan mockup sebelum menyimpan atau mengekspor hasilnya.</p>
  </aside>

  <main class="auth-form-wrap tw:relative tw:grid tw:place-items-center tw:bg-transparent tw:px-7 tw:py-9 tw:lg:px-[5vw]">
    <div class="auth-form tw:w-full tw:max-w-[480px] tw:rounded-[22px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-8 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_30px_60px_-30px_rgba(0,0,0,.7)] tw:backdrop-blur-[10px] tw:max-[520px]:p-5">
      <h1 class="tw:mb-2 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-[28px] tw:font-semibold tw:tracking-[-.03em] tw:text-white">Buat akun gratis</h1>
      <p class="tw:mb-6 tw:text-white/70">Daftar dengan email aktif. Kamu perlu memverifikasi email sebelum masuk.</p>

      <form class="tw:grid tw:gap-4" method="POST" action="{{ route('register.store') }}">
        @csrf
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Username</span>
          <div class="input-group tw:[&_svg]:text-white/50"><i data-icon="user"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" name="username" type="text" value="{{ old('username') }}" placeholder="Contoh: Nadia Putri Fatimah" autocomplete="username" maxlength="80" required></div>
          @error('username')<small class="form-error tw:text-[#ff9aa8]">{{ $message }}</small>@enderror
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Email</span>
          <div class="input-group tw:[&_svg]:text-white/50"><i data-icon="mail"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
          @error('email')<small class="form-error tw:text-[#ff9aa8]">{{ $message }}</small>@enderror
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Password</span>
          <div class="input-group tw:[&_svg]:text-white/50"><i data-icon="key"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:py-[11px] tw:pr-11 tw:pl-3.5 tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="password" name="password" type="password" placeholder="Minimal 8 karakter" autocomplete="new-password" minlength="8" required><button type="button" class="pw-toggle tw:text-white/60 hover:tw:text-white" data-toggle="password" aria-label="Tampilkan password"><i data-icon="eye"></i></button></div>
          <small class="tw:text-xs tw:text-white/60">Gunakan minimal 8 karakter agar akunmu lebih aman.</small>
          @error('password')<small class="form-error tw:text-[#ff9aa8]">{{ $message }}</small>@enderror
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Konfirmasi password</span>
          <div class="input-group tw:[&_svg]:text-white/50"><i data-icon="key"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:py-[11px] tw:pr-11 tw:pl-3.5 tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="password_confirmation" name="password_confirmation" type="password" placeholder="Ulangi password" autocomplete="new-password" minlength="8" required><button type="button" class="pw-toggle tw:text-white/60 hover:tw:text-white" data-toggle="password_confirmation" aria-label="Tampilkan konfirmasi password"><i data-icon="eye"></i></button></div>
        </label>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[14px] tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-[26px] tw:py-[15px] tw:text-[15px] tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" type="submit">Buat Akun</button>
      </form>

      <p class="auth-foot tw:mt-6 tw:text-center tw:text-sm tw:text-white/70">Sudah punya akun? <a class="tw:font-bold tw:text-[#f6cdd8] hover:tw:underline" href="{{ route('login') }}">Masuk di sini</a><br><a class="tw:font-bold tw:text-[#f6cdd8] hover:tw:underline" href="{{ route('home') }}">← Kembali ke beranda</a></p>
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
