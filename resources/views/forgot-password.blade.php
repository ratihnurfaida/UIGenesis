{{-- Menampilkan formulir permintaan reset kata sandi. --}}<!doctype html>
<html lang="id" class="tw:bg-[var(--primary)] tw:scroll-smooth">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#F8FAFC">
  <title>Lupa kata sandi — UIGenesis</title>
  <link rel="icon" type="image/svg+xml" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/mobile-ux.css') }}?v={{ filemtime(public_path('assets/css/mobile-ux.css')) }}">
</head>
<body class="auth-theme">
@include('partials.uigenesis-mark')

<div class="auth tw:grid tw:min-h-screen tw:grid-cols-[minmax(0,.88fr)_minmax(0,1.12fr)] tw:max-[900px]:grid-cols-1">
  <aside class="auth-art tw:border-r tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:backdrop-blur-[18px]">
    <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-xl tw:font-semibold tw:tracking-[-.02em] tw:text-[var(--text-primary)]" aria-label="UIGenesis, beranda"><svg class="tw:size-9 tw:flex-none tw:drop-shadow-none" viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg><span>UIGenesis</span></a>
    <div>
      <div class="auth-swatches tw:overflow-hidden tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:shadow-sm"><i class="tw:bg-[#3730a3]"></i><i class="tw:bg-[#4f46e5]"></i><i class="tw:bg-[#818cf8]"></i><i class="tw:bg-[#c7d2fe]"></i><i class="tw:bg-[#eef2ff]"></i></div>
      <h2 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:tracking-[-.03em] tw:text-[var(--text-primary)]">Atur ulang kata sandi akun Anda.</h2>
      <p class="tw:text-[var(--text-secondary)]">Kami akan mengirim tautan pemulihan ke email yang terdaftar.</p>
    </div>
    <p class="auth-quote tw:text-[var(--text-secondary)]">Jaga akses ke ruang kreatif UIGenesis Anda.</p>
  </aside>
  <main class="auth-form-wrap tw:relative tw:grid tw:place-items-center tw:bg-transparent tw:px-7 tw:py-9 tw:lg:px-[5vw]">
    <div class="auth-form tw:w-full tw:max-w-[480px] tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-8 tw:shadow-sm tw:backdrop-blur-[10px] tw:max-[520px]:p-5">
      <a class="auth-mobile-brand" href="{{ route('home') }}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg>UIGenesis</a>
      <h1 class="tw:mb-2 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-[28px] tw:font-semibold tw:tracking-[-.03em] tw:text-[var(--text-primary)]">Lupa kata sandi?</h1>
      <p class="tw:mb-6 tw:text-[var(--text-secondary)]">Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat kata sandi baru.</p>
      @if (session('status'))<div class="demo-box tw:mb-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-secondary)]" role="status">{{ session('status') }}@if (config('mail.default') === 'log')<br><small>Mode lokal tidak mengirim email. Cari tautan “Atur ulang kata sandi UIGenesis” di storage/logs/laravel.log.</small>@endif</div>@endif
      <form class="tw:grid tw:gap-4" method="POST" action="{{ route('password.email') }}">
        @csrf
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Email</span>
          <div class="input-group tw:[&_svg]:text-[var(--text-secondary)]"><i data-icon="mail"></i><input class="tw:box-border tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
          @error('email')<small class="form-error tw:text-[13px] tw:font-semibold tw:text-[var(--error)]">{{ $message }}</small>@enderror
        </label>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[14px] tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-[26px] tw:py-[15px] tw:text-[15px] tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" type="submit">Kirim tautan reset</button>
      </form>
      <p class="auth-foot tw:mt-6 tw:text-center tw:text-sm tw:text-[var(--text-secondary)]"><a class="tw:font-bold tw:text-[var(--primary)] hover:tw:underline" href="{{ route('login') }}">← Kembali ke halaman masuk</a></p>
    </div>
  </main>
</div>
<script src="{{ asset('assets/js/app.js') }}"></script>
</body>
</html>
