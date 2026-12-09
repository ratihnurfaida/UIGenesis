<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lupa Password — UIGenesis</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/style.css') }}">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
</head>
<body>
<div class="auth tw:grid tw:min-h-screen tw:grid-cols-[minmax(0,.88fr)_minmax(0,1.12fr)]">
  <aside class="auth-art">
    <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:text-[19px] tw:font-extrabold tw:tracking-[-.02em] tw:[&_b]:text-[var(--brand)]"><span class="tw:grid tw:size-[34px] tw:place-items-center tw:rounded-[10px] tw:bg-[conic-gradient(from_200deg,var(--brand),var(--brand-2),var(--brand-3),var(--brand))] tw:font-[var(--font)] tw:text-[23px] tw:font-extrabold tw:leading-none tw:text-white" aria-hidden="true">G</span><span>UI<b style="color:#b9a8ff">Genesis</b></span></a>
    <div>
      <div class="auth-swatches"><i style="background:#6d4aff"></i><i style="background:#00c2a8"></i><i style="background:#ff7a59"></i><i style="background:#fbfaff"></i><i style="background:#1b1530"></i></div>
      <h2>Atur ulang password akun Anda.</h2>
      <p>Kami akan mengirim tautan pemulihan ke email yang terdaftar.</p>
    </div>
    <p class="auth-quote">Jaga akses ke ruang kreatif UIGenesis Anda.</p>
  </aside>
  <main class="auth-form-wrap tw:relative tw:grid tw:place-items-center tw:bg-white tw:px-7 tw:py-9 tw:lg:px-[5vw]">
    <div class="auth-form tw:w-full tw:max-w-[480px]">
      <h1 class="tw:mb-2 tw:text-[28px]">Lupa Password?</h1>
      <p class="tw:mb-6 tw:text-[var(--muted)]">Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat password baru.</p>
      @if (session('status'))<div class="demo-box" role="status" style="margin:0 0 18px;color:var(--ink-2)">{{ session('status') }}@if (config('mail.default') === 'log')<br><small>Mode lokal tidak mengirim email. Cari tautan “Atur ulang password UIGenesis” di storage/logs/laravel.log.</small>@endif</div>@endif
      <form class="tw:grid tw:gap-4" method="POST" action="{{ route('password.email') }}">
        @csrf
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Email</span>
          <div class="input-group"><i data-icon="mail"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
          @error('email')<small class="form-error">{{ $message }}</small>@enderror
        </label>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0] tw:rounded-[14px] tw:px-[26px] tw:py-[15px] tw:text-[15px] tw:w-full" type="submit">Kirim tautan reset</button>
      </form>
      <p class="auth-foot tw:mt-6 tw:text-center tw:text-sm tw:text-[var(--muted)]"><a class="tw:font-bold tw:text-[var(--brand)]" href="{{ route('login') }}">← Kembali ke halaman masuk</a></p>
    </div>
  </main>
</div>
<script src="{{ asset('assets/js/app.js') }}"></script>
</body>
</html>
