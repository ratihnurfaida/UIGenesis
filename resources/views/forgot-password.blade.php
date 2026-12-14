<!doctype html>
<html lang="id" class="tw:bg-[#1b020e] tw:scroll-smooth">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#1e0310">
  <title>Lupa Password — UIGenesis</title>
  <link rel="icon" type="image/svg+xml" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
</head>
<body class="tw:min-h-screen tw:bg-fixed tw:font-[family-name:Inter,system-ui,sans-serif] tw:text-white tw:antialiased tw:[color-scheme:dark] tw:[--brand:#c42a55] tw:[--brand-2:#9c1d40] tw:[--brand-3:#f0a5ba] tw:bg-[radial-gradient(1100px_620px_at_50%_-8%,rgba(196,42,85,.55),transparent_65%),radial-gradient(800px_520px_at_100%_38%,rgba(156,29,64,.38),transparent_70%),radial-gradient(800px_520px_at_0%_72%,rgba(116,20,47,.5),transparent_70%),linear-gradient(180deg,#33061a_0%,#1b020e_100%)]">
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

<div class="tw:grid tw:min-h-screen tw:grid-cols-[minmax(0,.88fr)_minmax(0,1.12fr)] tw:max-[900px]:grid-cols-1">
  <aside class="tw:flex tw:flex-col tw:justify-between tw:gap-10 tw:p-10 tw:max-[900px]:gap-6 tw:max-[900px]:p-6 tw:[&_h2]:mb-3 tw:[&_h2]:mt-7 tw:[&_h2]:text-[34px] tw:[&_h2]:leading-[1.1] tw:max-[900px]:[&_h2]:text-[26px] tw:[&_p]:max-w-[400px] tw:border-r tw:border-solid tw:border-white/[.08] tw:bg-[linear-gradient(180deg,rgba(27,2,14,.72),rgba(27,2,14,.5))] tw:text-white tw:backdrop-blur-[18px]">
    <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-xl tw:font-semibold tw:tracking-[-.02em] tw:text-white" aria-label="UIGenesis, beranda"><svg class="tw:size-9 tw:flex-none tw:drop-shadow-[0_6px_14px_rgba(196,42,85,.55)]" viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg><span>UIGenesis</span></a>
    <div>
      <div class="tw:flex tw:h-[130px] tw:[&>i]:flex-1 tw:max-[900px]:h-[80px] tw:overflow-hidden tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_30px_60px_-30px_rgba(0,0,0,.7)]"><i class="tw:bg-[#7a1737]"></i><i class="tw:bg-[#a52d52]"></i><i class="tw:bg-[#d75f82]"></i><i class="tw:bg-[#f2b3c5]"></i><i class="tw:bg-[#fbe9ee]"></i></div>
      <h2 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:tracking-[-.03em] tw:text-white">Atur ulang password akun Anda.</h2>
      <p class="tw:text-white/70">Kami akan mengirim tautan pemulihan ke email yang terdaftar.</p>
    </div>
    <p class="tw:text-sm tw:text-white/60">Jaga akses ke ruang kreatif UIGenesis Anda.</p>
  </aside>
  <main class="tw:relative tw:grid tw:place-items-center tw:bg-transparent tw:px-7 tw:py-9 tw:lg:px-[5vw]">
    <div class="tw:w-full tw:max-w-[480px] tw:rounded-[22px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-8 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_30px_60px_-30px_rgba(0,0,0,.7)] tw:backdrop-blur-[10px] tw:max-[520px]:p-5">
      <h1 class="tw:mb-2 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-[28px] tw:font-semibold tw:tracking-[-.03em] tw:text-white">Lupa Password?</h1>
      <p class="tw:mb-6 tw:text-white/70">Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat password baru.</p>
      @if (session('status'))<div class="tw:mb-[18px] tw:mt-0 tw:block tw:rounded-xl tw:p-3.5 tw:text-sm tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:text-white/85" role="status">{{ session('status') }}@if (config('mail.default') === 'log')<br><small>Mode lokal tidak mengirim email. Cari tautan “Atur ulang password UIGenesis” di storage/logs/laravel.log.</small>@endif</div>@endif
      <form class="tw:grid tw:gap-4" method="POST" action="{{ route('password.email') }}">
        @csrf
        <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Email</span>
          <div class="tw:relative tw:[&>svg]:pointer-events-none tw:[&>svg]:absolute tw:[&>svg]:left-3.5 tw:[&>svg]:top-1/2 tw:[&>svg]:size-[18px] tw:[&>svg]:-translate-y-1/2 tw:[&>input]:pl-[42px]! tw:[&>input]:pr-11! tw:[&_svg]:text-white/50"><i data-icon="mail"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
          @error('email')<small class="tw:text-[13px] tw:font-semibold tw:text-[#ff9aa8]">{{ $message }}</small>@enderror
        </label>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[14px] tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-[26px] tw:py-[15px] tw:text-[15px] tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" type="submit">Kirim tautan reset</button>
      </form>
      <p class="tw:mt-6 tw:text-center tw:text-sm tw:text-white/70"><a class="tw:font-bold tw:text-[#f6cdd8] hover:tw:underline" href="{{ route('login') }}">← Kembali ke halaman masuk</a></p>
    </div>
  </main>
</div>
<script src="{{ asset('assets/js/app.js') }}"></script>
</body>
</html>
