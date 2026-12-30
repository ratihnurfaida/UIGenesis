{{-- Menampilkan formulir pendaftaran pengguna. --}}<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#F8FAFC">
  <title>Buat Akun — UIGenesis</title>
  <meta name="description" content="Buat akun UIGenesis untuk menyimpan palet warna dan mengembangkan ide desain menjadi mockup UI.">
  <link rel="icon" type="image/svg+xml" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/mobile-ux.css') }}?v={{ filemtime(public_path('assets/css/mobile-ux.css')) }}">
</head>
<body class="auth-theme">
@include('partials.uigenesis-mark')

<div class="auth tw:grid tw:min-h-screen tw:grid-cols-[minmax(0,.88fr)_minmax(0,1.12fr)] tw:max-[900px]:grid-cols-1">
  <aside class="auth-art tw:border-r tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:backdrop-blur-[18px]">
    <div class="auth-brand-row">
      <a class="auth-back-link tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)]" href="{{ route('home') }}" aria-label="Kembali ke landing page" title="Kembali ke landing page">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
      </a>
      <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-xl tw:font-semibold tw:tracking-[-.02em] tw:text-[var(--text-primary)]" aria-label="UIGenesis, beranda"><svg class="tw:size-9 tw:flex-none tw:drop-shadow-none" viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg><span>UIGenesis</span></a>
    </div>
    <div>
      <div class="auth-swatches tw:overflow-hidden tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:shadow-sm"><i class="tw:bg-[#3730a3]"></i><i class="tw:bg-[#4f46e5]"></i><i class="tw:bg-[#818cf8]"></i><i class="tw:bg-[#c7d2fe]"></i><i class="tw:bg-[#eef2ff]"></i></div>
      <h2 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:tracking-[-.03em] tw:text-[var(--text-primary)]">Mulai buat mockup website sesuai kebutuhan Anda.</h2>
      <p class="tw:text-[var(--text-secondary)]">Pilih template siap pakai atau isi kebutuhan aplikasi agar AI menyusun mockup untuk Anda.</p>
    </div>
    <p class="auth-quote tw:text-[var(--text-secondary)]">Sesuaikan warna, font, dan tampilan mockup sebelum menyimpan atau mengekspor hasilnya.</p>
  </aside>

  <main class="auth-form-wrap tw:relative tw:grid tw:place-items-center tw:bg-transparent tw:px-7 tw:py-9 tw:lg:px-[5vw]">
    <div class="auth-form tw:w-full tw:max-w-[480px] tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-8 tw:shadow-sm tw:backdrop-blur-[10px] tw:max-[520px]:p-5">
      <a class="auth-mobile-brand" href="{{ route('home') }}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg>UIGenesis</a>
      <h1 class="tw:mb-2 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-[28px] tw:font-semibold tw:tracking-[-.03em] tw:text-[var(--text-primary)]">Buat akun gratis</h1>
      <p class="tw:mb-6 tw:text-[var(--text-secondary)]">Daftar dengan email aktif. Anda perlu memverifikasi email sebelum masuk.</p>

      <form class="tw:grid tw:gap-4" method="POST" action="{{ route('register.store') }}">
        @csrf
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Nama pengguna</span>
          <div class="input-group tw:[&_svg]:text-[var(--text-secondary)]"><i data-icon="user"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" name="username" type="text" value="{{ old('username') }}" placeholder="Contoh: Nadia Putri Fatimah" autocomplete="username" maxlength="80" required></div>
          @error('username')<small class="form-error tw:text-[var(--error)]">{{ $message }}</small>@enderror
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Email</span>
          <div class="input-group tw:[&_svg]:text-[var(--text-secondary)]"><i data-icon="mail"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
          @error('email')<small class="form-error tw:text-[var(--error)]">{{ $message }}</small>@enderror
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Kata sandi</span>
          <div class="input-group tw:[&_svg]:text-[var(--text-secondary)]"><i data-icon="key"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:py-[11px] tw:pr-11 tw:pl-3.5 tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="password" name="password" type="password" placeholder="Minimal 8 karakter" autocomplete="new-password" minlength="8" required><button type="button" class="pw-toggle tw:text-[var(--text-secondary)] hover:tw:text-[var(--text-primary)]" data-toggle="password" aria-label="Tampilkan kata sandi"><i data-icon="eye"></i></button></div>
          <small class="tw:text-xs tw:text-[var(--text-secondary)]">Gunakan minimal 8 karakter.</small>
          @error('password')<small class="form-error tw:text-[var(--error)]">{{ $message }}</small>@enderror
        </label>
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Konfirmasi kata sandi</span>
          <div class="input-group tw:[&_svg]:text-[var(--text-secondary)]"><i data-icon="key"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:py-[11px] tw:pr-11 tw:pl-3.5 tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="password_confirmation" name="password_confirmation" type="password" placeholder="Ulangi kata sandi" autocomplete="new-password" minlength="8" required><button type="button" class="pw-toggle tw:text-[var(--text-secondary)] hover:tw:text-[var(--text-primary)]" data-toggle="password_confirmation" aria-label="Tampilkan konfirmasi kata sandi"><i data-icon="eye"></i></button></div>
        </label>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[14px] tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-[26px] tw:py-[15px] tw:text-[15px] tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" type="submit">Buat Akun</button>
      </form>

      <p class="auth-foot tw:mt-6 tw:text-center tw:text-sm tw:text-[var(--text-secondary)]">Sudah punya akun? <a class="tw:font-bold tw:text-[var(--primary)] hover:tw:underline" href="{{ route('login') }}">Masuk di sini</a><br><a class="tw:font-bold tw:text-[var(--primary)] hover:tw:underline" href="{{ route('home') }}">← Kembali ke beranda</a></p>
    </div>
  </main>
</div>
<script src="{{ asset('assets/js/app.js') }}"></script>
<script>
  document.querySelectorAll('[data-toggle]').forEach(button => button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.toggle);
    input.type = input.type === 'password' ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(input.type === 'text'));
    button.setAttribute('aria-label', (input.type === 'text' ? 'Sembunyikan ' : 'Tampilkan ') + (button.dataset.toggle === 'password' ? 'kata sandi' : 'konfirmasi kata sandi'));
  }));
</script>
</body>
</html>
