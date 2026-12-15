<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <meta name="mockup-usage-url" content="{{ route('mockup-usage.consume') }}">
  <meta name="theme-color" content="#1e0310">
  <title>Dashboard — UIGenesis</title>
  <meta name="description" content="Dashboard UIGenesis: atur palet warna dan hasilkan mockup UI website.">
  <link rel="icon" type="image/svg+xml" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link id="mockFont" rel="stylesheet" href="">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
</head>
<body class="app-theme tw:min-h-screen tw:bg-fixed tw:font-[family-name:Inter,system-ui,sans-serif] tw:text-white tw:antialiased tw:[color-scheme:dark] tw:[--brand:#c42a55] tw:[--brand-2:#9c1d40] tw:[--brand-3:#f0a5ba] tw:[--brand-soft:rgba(240,165,186,.14)] tw:bg-[radial-gradient(1100px_620px_at_50%_-8%,rgba(196,42,85,.55),transparent_65%),radial-gradient(800px_520px_at_100%_38%,rgba(156,29,64,.38),transparent_70%),radial-gradient(800px_520px_at_0%_72%,rgba(116,20,47,.5),transparent_70%),linear-gradient(180deg,#33061a_0%,#1b020e_100%)]">
<svg width="0" height="0" class="tw:absolute" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="ugTile" x1="8" y1="2" x2="56" y2="62" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e8467f"/><stop offset=".5" stop-color="#9c1d40"/><stop offset="1" stop-color="#40091f"/></linearGradient>
    <linearGradient id="ugGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="ugInk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f6cdd8"/></linearGradient>
    <linearGradient id="ugRose" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6cdd8"/><stop offset="1" stop-color="#c42a55"/></linearGradient>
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

<div class="app tw:grid tw:min-h-screen tw:grid-cols-[250px_minmax(0,1fr)] tw:bg-transparent tw:transition-[grid-template-columns] tw:duration-[240ms] max-[960px]:tw:grid-cols-1">
  <!-- ============ SIDEBAR ============ -->
  <aside class="sidebar tw:sticky tw:top-0 tw:flex tw:h-screen tw:min-w-0 tw:flex-col tw:gap-[26px] tw:overflow-hidden tw:border-r tw:border-solid tw:border-white/[.08] tw:bg-[linear-gradient(180deg,rgba(27,2,14,.78),rgba(27,2,14,.55))] tw:px-4 tw:py-[22px] tw:text-white tw:backdrop-blur-[18px]" id="sidebar">
    <div class="tw:flex tw:items-center tw:justify-between tw:gap-2">
      <a href="{{ route('home') }}" class="tw:flex tw:min-w-0 tw:items-center tw:gap-2.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-xl tw:font-semibold tw:tracking-[-.02em] tw:text-white" aria-label="UIGenesis, beranda"><svg class="tw:size-9 tw:flex-none tw:drop-shadow-[0_6px_14px_rgba(196,42,85,.55)]" viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg><span>UIGenesis</span></a>
      <a href="{{ route('home') }}" class="tw:inline-grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.06] tw:text-white/70 tw:transition hover:tw:border-white/25 hover:tw:bg-white/10 hover:tw:text-white tw:[&_svg]:size-[17px]" title="Kembali ke landing page" aria-label="Kembali ke landing page"><i data-icon="arrow-left"></i></a>
    </div>

    <div>
      <div class="side-label tw:mb-2 tw:px-3 tw:text-[11px] tw:font-extrabold tw:uppercase tw:tracking-[.14em] tw:text-white/50">Menu</div>
      <nav class="side-nav tw:grid tw:gap-1" id="sideNav">
        <a href="#overview" data-view="overview" class="active tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:border tw:border-solid tw:border-transparent tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-white/75 tw:transition hover:tw:bg-white/10 hover:tw:text-white tw:[&.active]:border-[#f6cdd8]/35 tw:[&.active]:bg-white/[.14] tw:[&.active]:text-white tw:[&.active]:shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_10px_24px_-14px_rgba(214,51,106,.9)] tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80 tw:[&.active_svg]:text-[#f6cdd8] tw:[&.active_svg]:opacity-100"><i data-icon="home"></i>Ringkasan</a>
        <a href="#projects" data-view="projects" class="tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:border tw:border-solid tw:border-transparent tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-white/75 tw:transition hover:tw:bg-white/10 hover:tw:text-white tw:[&.active]:border-[#f6cdd8]/35 tw:[&.active]:bg-white/[.14] tw:[&.active]:text-white tw:[&.active]:shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_10px_24px_-14px_rgba(214,51,106,.9)] tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80 tw:[&.active_svg]:text-[#f6cdd8] tw:[&.active_svg]:opacity-100"><i data-icon="folder"></i>Proyek Saya<span class="count tw:ml-auto tw:rounded-full tw:bg-white/[.12] tw:px-2 tw:py-0.5 tw:text-[11px] tw:text-white" id="projCount">{{ count($projects) }}</span></a>
        <a href="#settings" data-view="settings" class="tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:border tw:border-solid tw:border-transparent tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-white/75 tw:transition hover:tw:bg-white/10 hover:tw:text-white tw:[&.active]:border-[#f6cdd8]/35 tw:[&.active]:bg-white/[.14] tw:[&.active]:text-white tw:[&.active]:shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_10px_24px_-14px_rgba(214,51,106,.9)] tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80 tw:[&.active_svg]:text-[#f6cdd8] tw:[&.active_svg]:opacity-100"><i data-icon="gear"></i>Pengaturan</a>
      </nav>
    </div>

    <div class="tw:mt-auto tw:grid tw:w-full tw:min-w-0 tw:box-border tw:gap-3">
    <div class="side-promo tw:w-full tw:min-w-0 tw:box-border tw:rounded-2xl tw:border tw:border-solid tw:border-[#f6cdd8]/30 tw:bg-[linear-gradient(135deg,rgba(214,51,106,.38),rgba(116,20,47,.6))] tw:p-[18px] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_24px_40px_-24px_rgba(0,0,0,.7)]">
      <b class="tw:mb-1 tw:block tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-[15px] tw:text-white">{{ ucfirst($usage['plan']) }}{{ $usage['plan'] === 'free' ? '' : ' aktif' }}</b>
      <p class="tw:mb-3 tw:text-xs tw:text-white/70" id="sidebarQuotaText">@if($usage['limit'] === null) Nikmati mockup tanpa batas dan semua template.@else Paket gratis: {{ max(0, $usage['limit'] - $usage['used']) }} dari {{ $usage['limit'] }} mockup tersisa.@endif</p>
      <button class="tw:mx-auto tw:mt-2 tw:flex tw:box-border tw:w-[82%] tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:px-3 tw:py-2 tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.18] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="sidebarUpgradeBtn" type="button" aria-haspopup="dialog" aria-controls="upgradeModal">Lihat Paket</button>
    </div>

    <details class="side-user tw:relative tw:w-full tw:min-w-0 tw:box-border tw:rounded-[14px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-2.5 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)]">
      <summary class="tw:flex tw:w-full tw:min-w-0 tw:cursor-pointer tw:list-none tw:items-center tw:gap-2.5 tw:rounded-lg tw:outline-none focus-visible:tw:ring-2 focus-visible:tw:ring-[#f6cdd8]">
        <div class="avatar tw:grid tw:size-[38px] tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:font-extrabold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35)]" id="userAvatar">D</div>
        <div class="who tw:min-w-0 tw:flex-1"><b class="tw:block tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-sm tw:text-white" id="userName">{{ $user['name'] }}</b><span class="tw:block tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-xs tw:text-white/60" id="userEmail">{{ $user['email'] }}</span></div>
        <span class="tw:ml-auto tw:shrink-0 tw:text-white/55" aria-hidden="true">⌃</span>
      </summary>
      <div class="tw:absolute tw:bottom-full tw:left-0 tw:right-0 tw:z-30 tw:mb-2 tw:rounded-xl tw:border tw:border-white/15 tw:bg-[#250514] tw:p-1.5 tw:shadow-xl">
        <button class="tw:flex tw:w-full tw:cursor-pointer tw:items-center tw:gap-2 tw:rounded-lg tw:border-0 tw:bg-transparent tw:px-3 tw:py-2.5 tw:text-left tw:text-sm tw:font-semibold tw:text-white/85 hover:tw:bg-white/10 hover:tw:text-white" id="logoutIcon" type="button" title="Keluar akun" aria-label="Keluar akun" aria-haspopup="dialog" aria-controls="logoutConfirmModal"><i data-icon="logout" class="tw:size-4"></i>Keluar akun</button>
      </div>
    </details>
    </div>
  </aside>
  <div class="overlay" id="overlay"></div>

  <!-- ============ MAIN ============ -->
  <div class="main tw:flex tw:min-w-0 tw:flex-col tw:bg-transparent">
    <header class="topbar tw:sticky tw:top-0 tw:z-20 tw:flex tw:items-center tw:justify-between tw:gap-4 tw:border-b tw:border-solid tw:border-white/[.08] tw:bg-[rgba(27,2,14,.55)] tw:px-7 tw:py-4 tw:backdrop-blur-[18px] tw:max-[640px]:px-4 tw:max-[640px]:py-3">
      <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
        <button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:text-white tw:[&_svg]:size-[18px] menu-btn" id="menuBtn" aria-label="Sembunyikan sidebar" aria-controls="sidebar" aria-expanded="true" hidden><i data-icon="menu"></i></button>
        <div class="tw:min-w-0">
          <h1 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-xl tw:font-semibold tw:tracking-[-.02em] tw:text-white" id="viewTitle">Ringkasan</h1>
          <p class="tw:text-[13px] tw:text-white/60" id="viewSub">Pantau aktivitas desain Anda.</p>
        </div>
      </div>
    </header>

    <main class="content tw:min-w-0 tw:bg-transparent tw:p-4 tw:md:p-7">
      <!-- ============ OVERVIEW ============ -->
      <section class="view active" id="view-overview">
        <div class="welcome tw:mb-5 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-6 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:border-l-4 tw:border-l-[#f0a5ba] tw:bg-white/[.07] tw:px-7 tw:py-6 tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]">
          <div>
            <h2 class="tw:mb-1 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-2xl tw:font-semibold tw:tracking-[-.02em] tw:text-white" id="welcomeText">Halo!</h2>
            <p class="tw:text-white/70">Mulai eksplorasi palet warna baru dan ubah jadi mockup website dalam hitungan detik.</p>
          </div>
          <a href="#generator" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0"><i data-icon="sparkles"></i>Buka Generator</a>
        </div>

        <div class="stats tw:mb-5 tw:grid tw:grid-cols-1 tw:gap-4 tw:sm:grid-cols-2 tw:xl:grid-cols-4">
          <div class="stat tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-5 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]"><div class="top tw:flex tw:items-center tw:justify-between tw:text-[13px] tw:font-semibold tw:text-white/70">Total Proyek<span class="tw:grid tw:size-9 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-[#f6cdd8] tw:[&>svg]:size-[18px]"><i data-icon="folder"></i></span></div><strong class="tw:mt-2 tw:block tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-3xl tw:font-semibold tw:tracking-tight tw:text-white" id="stProjects">0</strong><small class="tw:text-xs tw:text-white/60" id="stProjectsNote">+0 minggu ini</small></div>
          <div class="stat tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-5 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]"><div class="top tw:flex tw:items-center tw:justify-between tw:text-[13px] tw:font-semibold tw:text-white/70">Palet Dibuat<span class="tw:grid tw:size-9 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-[#f6cdd8] tw:[&>svg]:size-[18px]"><i data-icon="palette"></i></span></div><strong class="tw:mt-2 tw:block tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-3xl tw:font-semibold tw:tracking-tight tw:text-white" id="stPalettes">0</strong><small class="tw:text-xs tw:text-white/60">Generate &amp; preset</small></div>
          <div class="stat tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-5 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]"><div class="top tw:flex tw:items-center tw:justify-between tw:text-[13px] tw:font-semibold tw:text-white/70">Mockup Dilihat<span class="tw:grid tw:size-9 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-[#f6cdd8] tw:[&>svg]:size-[18px]"><i data-icon="layout"></i></span></div><strong class="tw:mt-2 tw:block tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-3xl tw:font-semibold tw:tracking-tight tw:text-white" id="stMockups">0</strong><small class="tw:text-xs tw:text-white/60">Ganti template</small></div>
          <div class="stat tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-5 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]"><div class="top tw:flex tw:items-center tw:justify-between tw:text-[13px] tw:font-semibold tw:text-white/70">Ekspor<span class="tw:grid tw:size-9 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-[#f6cdd8] tw:[&>svg]:size-[18px]"><i data-icon="download"></i></span></div><strong class="tw:mt-2 tw:block tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-3xl tw:font-semibold tw:tracking-tight tw:text-white" id="stExports">0</strong><small class="tw:text-xs tw:text-white/60">HTML &amp; kode warna</small></div>
        </div>

        <div class="grid-2 tw:grid tw:grid-cols-1 tw:gap-4 tw:lg:grid-cols-[1.5fr_1fr]">
          <div class="card tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[22px] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]">
            <div class="card-head tw:mb-[18px] tw:flex tw:items-center tw:justify-between tw:gap-2.5"><h3 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-white">Proyek Terbaru</h3><a href="#projects" class="tw:text-[13px] tw:font-semibold tw:text-[#f6cdd8] hover:tw:underline">Lihat semua</a></div>
            <div class="recent" id="recentList"></div>
          </div>
          <div class="card tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[22px] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]">
            <div class="card-head tw:mb-[18px] tw:flex tw:items-center tw:justify-between tw:gap-2.5"><h3 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-white">Proyek per Kategori</h3></div>
            <div class="bars" id="typeBars"></div>
            <div class="card-head tw:mt-[26px] tw:mb-3 tw:flex tw:items-center tw:justify-between tw:gap-2.5"><h3 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-white">Palet Cepat</h3><a href="#generator" class="tw:text-[13px] tw:font-semibold tw:text-[#f6cdd8] hover:tw:underline">Generator</a></div>
            <div class="preset-list tw:grid tw:grid-cols-4 tw:gap-2" id="quickPresets"></div>
          </div>
        </div>
      </section>

      <!-- ============ GENERATOR ============ -->
      <section class="view" id="view-generator">
        <div class="flow-steps tw:mb-5 tw:flex tw:items-center tw:gap-2.5 tw:overflow-x-auto tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-[18px] tw:py-3.5 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)]" id="flowSteps" aria-label="Alur pembuatan mockup">
          <span data-flow="form" class="active tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-white/55 tw:[&.active]:text-white tw:[&.done]:text-white"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-white/70 tw:[.active>&]:border-transparent tw:[.active>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.done>&]:text-white">1</b> Kebutuhan</span><i></i>
          <span data-flow="palette" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-white/55 tw:[&.active]:text-white tw:[&.done]:text-white"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-white/70 tw:[.active>&]:border-transparent tw:[.active>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.done>&]:text-white">2</b> Pilih palet</span><i></i>
          <span data-flow="design" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-white/55 tw:[&.active]:text-white tw:[&.done]:text-white"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-white/70 tw:[.active>&]:border-transparent tw:[.active>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.done>&]:text-white">3</b> Ringkasan</span><i></i>
          <span data-flow="mockup" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-white/55 tw:[&.active]:text-white tw:[&.done]:text-white"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-white/70 tw:[.active>&]:border-transparent tw:[.active>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.done>&]:text-white">4</b> Mockup</span><i></i>
          <span data-flow="edit" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-white/55 tw:[&.active]:text-white tw:[&.done]:text-white"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-white/70 tw:[.active>&]:border-transparent tw:[.active>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.done>&]:text-white">5</b> Edit</span><i></i>
          <span data-flow="finished" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-white/55 tw:[&.active]:text-white tw:[&.done]:text-white"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-white/70 tw:[.active>&]:border-transparent tw:[.active>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[.done>&]:text-white">6</b> Simpan</span>
        </div>
        <p class="muted tw:text-white/60" id="mockupQuota" data-used="{{ $usage['used'] }}" data-limit="{{ $usage['limit'] ?? '' }}" data-plan="{{ $usage['plan'] }}" hidden>@if($usage['limit'] === null) Paket Pro: mockup tanpa batas.@else Mockup gratis tersisa: {{ max(0, $usage['limit'] - $usage['used']) }} dari {{ $usage['limit'] }}.@endif</p>
        <p id="draftSaveStatus" class="tw:mb-3 tw:text-xs tw:text-white/60 data-[state=saving]:text-amber-300 data-[state=saved]:text-emerald-300 data-[state=error]:text-red-300" hidden role="status" aria-live="polite"></p>
        <div class="gen stage-form tw:grid tw:grid-cols-[340px_minmax(0,1fr)] tw:items-start tw:gap-5" id="generatorFlow">
          <div class="gen-panel tw:sticky tw:top-[92px] tw:grid tw:max-h-[calc(100vh-112px)] tw:gap-4 tw:overflow-y-auto tw:pr-1">
            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60 tw:[&::before]:hidden tw:[&::after]:hidden" id="methodSection">
              <div class="method-intro"><span class="method-eyebrow tw:text-[11px] tw:font-extrabold tw:tracking-[.14em] tw:text-[#f6cdd8]!">MULAI PROYEK</span><h4>Pilih cara membuat desain</h4><p class="muted tw:text-white/60">Pilih template atau buat desain dengan AI.</p></div>
              <div class="creation-method-grid tw:grid tw:gap-4 tw:[grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
                <button class="creation-method-card method-template-card group tw:flex! tw:flex-col! tw:overflow-hidden tw:rounded-[22px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07]! tw:[background-image:none]! tw:p-0! tw:text-left tw:text-white! tw:cursor-pointer tw:backdrop-blur-[10px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_30px_60px_-30px_rgba(0,0,0,.7)] tw:transition tw:duration-200 tw:[&::before]:hidden tw:[&::after]:hidden hover:tw:-translate-y-1 hover:tw:border-[#f6cdd8]/55 hover:tw:bg-white/[.11]! hover:tw:shadow-[inset_0_1px_0_rgba(255,255,255,.3),0_40px_70px_-30px_rgba(196,42,85,.55)]" type="button" data-generation-mode="template">
                  <span class="tw:relative tw:block tw:border-b tw:border-solid tw:border-white/10 tw:bg-[radial-gradient(120%_90%_at_50%_0%,rgba(214,51,106,.28),rgba(27,2,14,.25))] tw:px-4 tw:pb-3 tw:pt-5"><svg class="tw:block tw:h-auto tw:w-full" viewBox="0 0 320 180" aria-hidden="true" focusable="false">
              <!-- kiri: landing -->
              <g>
                <rect x="16" y="38" width="88" height="118" rx="9" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".2"/>
                <rect x="25" y="47" width="30" height="5" rx="2.5" fill="#fff" fill-opacity=".55"/>
                <rect x="25" y="59" width="70" height="38" rx="6" fill="url(#ugRose)" fill-opacity=".75"/>
                <rect x="25" y="104" width="56" height="4" rx="2" fill="#fff" fill-opacity=".4"/>
                <rect x="25" y="113" width="40" height="4" rx="2" fill="#fff" fill-opacity=".25"/>
                <rect x="25" y="125" width="32" height="23" rx="5" fill="#fff" fill-opacity=".14"/>
                <rect x="63" y="125" width="32" height="23" rx="5" fill="#fff" fill-opacity=".14"/>
              </g>
              <!-- tengah: terpilih -->
              <g class="tw:transition-transform tw:duration-300 tw:[transform-box:fill-box] group-hover:tw:-translate-y-1">
                <rect x="112" y="22" width="96" height="134" rx="10" fill="#fff" fill-opacity=".16" stroke="#f6cdd8" stroke-opacity=".9" stroke-width="1.4"/>
                <rect x="122" y="32" width="30" height="5" rx="2.5" fill="#fff"/>
                <rect x="122" y="46" width="52" height="7" rx="3.5" fill="#fff" fill-opacity=".9"/>
                <rect x="122" y="58" width="40" height="7" rx="3.5" fill="#fff" fill-opacity=".9"/>
                <rect x="122" y="72" width="62" height="4" rx="2" fill="#fff" fill-opacity=".45"/>
                <rect x="122" y="80" width="48" height="4" rx="2" fill="#fff" fill-opacity=".3"/>
                <rect x="122" y="92" width="34" height="13" rx="6.5" fill="#e8467f"/>
                <rect x="122" y="113" width="26" height="33" rx="5" fill="#fff" fill-opacity=".2"/>
                <rect x="153" y="113" width="26" height="33" rx="5" fill="#fff" fill-opacity=".2"/>
                <rect x="184" y="113" width="16" height="33" rx="5" fill="#fff" fill-opacity=".2"/>
                <path d="M186 98v17l4.2-3.6 3.2 6.2 3-1.5-3.1-6.1 5.6-.4Z" fill="#fff" stroke="#520d28" stroke-width="1.2" stroke-linejoin="round"/>
              </g>
              <!-- kanan: dashboard -->
              <g>
                <rect x="216" y="38" width="88" height="118" rx="9" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".2"/>
                <rect x="224" y="46" width="16" height="102" rx="5" fill="#fff" fill-opacity=".14"/>
                <rect x="247" y="48" width="48" height="6" rx="3" fill="#fff" fill-opacity=".5"/>
                <rect x="247" y="62" width="22" height="20" rx="5" fill="#fff" fill-opacity=".16"/>
                <rect x="273" y="62" width="22" height="20" rx="5" fill="#fff" fill-opacity=".16"/>
                <rect x="247" y="122" width="8" height="26" rx="2" fill="#f6cdd8" fill-opacity=".8"/>
                <rect x="259" y="108" width="8" height="40" rx="2" fill="#e8467f" fill-opacity=".9"/>
                <rect x="271" y="116" width="8" height="32" rx="2" fill="#f6cdd8" fill-opacity=".8"/>
                <rect x="283" y="96" width="8" height="52" rx="2" fill="#e8467f" fill-opacity=".9"/>
              </g>
              <!-- palet -->
              <g><circle cx="140" cy="170" r="3.6" fill="#f6cdd8"/><circle cx="153" cy="170" r="3.6" fill="#e8467f"/><circle cx="166" cy="170" r="3.6" fill="#9c1d40"/><circle cx="179" cy="170" r="3.6" fill="#520d28" stroke="#fff" stroke-opacity=".4" stroke-width=".8"/></g>
            </svg><span class="tw:absolute tw:left-3 tw:top-3 tw:rounded-full tw:border tw:border-solid tw:border-white/20 tw:bg-[rgba(27,2,14,.55)] tw:px-2.5 tw:py-1 tw:text-[11px] tw:font-bold tw:tracking-wide tw:text-[#f6cdd8]">Template siap pakai</span></span>
                  <span class="tw:flex tw:flex-col tw:gap-2 tw:p-5"><b class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-lg tw:font-bold tw:text-white">Pilih template</b><span class="tw:text-sm tw:leading-relaxed tw:text-white/70">Mulai dari desain yang sudah tertata, lalu sesuaikan warnanya.</span><span class="tw:mt-1 tw:flex tw:items-center tw:justify-between tw:text-sm tw:font-bold tw:text-[#f6cdd8]"><span>Jelajahi template</span><span class="tw:grid tw:size-8 tw:place-items-center tw:rounded-full tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35)] tw:transition group-hover:tw:translate-x-1" aria-hidden="true">→</span></span></span>
                </button>
                <button class="creation-method-card method-ai-card group tw:flex! tw:flex-col! tw:overflow-hidden tw:rounded-[22px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07]! tw:[background-image:none]! tw:p-0! tw:text-left tw:text-white! tw:cursor-pointer tw:backdrop-blur-[10px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_30px_60px_-30px_rgba(0,0,0,.7)] tw:transition tw:duration-200 tw:[&::before]:hidden tw:[&::after]:hidden hover:tw:-translate-y-1 hover:tw:border-[#f6cdd8]/55 hover:tw:bg-white/[.11]! hover:tw:shadow-[inset_0_1px_0_rgba(255,255,255,.3),0_40px_70px_-30px_rgba(196,42,85,.55)]" type="button" data-generation-mode="ai">
                  <span class="tw:relative tw:block tw:border-b tw:border-solid tw:border-white/10 tw:bg-[radial-gradient(120%_90%_at_50%_0%,rgba(214,51,106,.28),rgba(27,2,14,.25))] tw:px-4 tw:pb-3 tw:pt-5"><svg class="tw:block tw:h-auto tw:w-full" viewBox="0 0 320 180" aria-hidden="true" focusable="false">
              <!-- kotak prompt -->
              <rect x="22" y="40" width="276" height="42" rx="12" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-opacity=".28"/>
              <path d="M42 52l2.6 7.4L52 62l-7.4 2.6L42 72l-2.6-7.4L32 62l7.4-2.6Z" fill="#f6cdd8"/>
              <text x="62" y="65" fill="#fff" fill-opacity=".92" font-size="12" font-family="Inter,sans-serif" font-weight="600">Toko kopi dengan menu online<tspan dx="2" fill="#f6cdd8">|</tspan></text>
              <!-- penghubung -->
              <path d="M160 82v12" stroke="#f6cdd8" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="2 3" stroke-linecap="round"/>
              <!-- hasil -->
              <g class="tw:transition-transform tw:duration-300 group-hover:tw:-translate-y-1">
                <rect x="70" y="96" width="180" height="76" rx="10" fill="#fff" fill-opacity=".16" stroke="#f6cdd8" stroke-opacity=".7"/>
                <circle cx="81" cy="105" r="2.2" fill="#fff" fill-opacity=".6"/><circle cx="89" cy="105" r="2.2" fill="#fff" fill-opacity=".6"/><circle cx="97" cy="105" r="2.2" fill="#fff" fill-opacity=".6"/>
                <rect x="80" y="116" width="56" height="7" rx="3.5" fill="#fff" fill-opacity=".9"/>
                <rect x="80" y="127" width="42" height="7" rx="3.5" fill="#fff" fill-opacity=".9"/>
                <rect x="80" y="141" width="30" height="12" rx="6" fill="#e8467f"/>
                <rect x="156" y="114" width="84" height="48" rx="7" fill="url(#ugRose)" fill-opacity=".8"/>
                <rect x="80" y="158" width="20" height="5" rx="2.5" fill="#fff" fill-opacity=".3"/><rect x="104" y="158" width="20" height="5" rx="2.5" fill="#fff" fill-opacity=".3"/>
              </g>
              <!-- kilau -->
              <path d="M44 110l2.2 6 6 2.2-6 2.2L44 126l-2.2-5.6-6-2.2 6-2.2Z" fill="#f6cdd8" fill-opacity=".85"/>
              <path d="M276 128l1.8 4.8 4.8 1.8-4.8 1.8-1.8 4.8-1.8-4.8-4.8-1.8 4.8-1.8Z" fill="#fff" fill-opacity=".8"/>
            </svg><span class="tw:absolute tw:left-3 tw:top-3 tw:rounded-full tw:border tw:border-solid tw:border-white/20 tw:bg-[rgba(27,2,14,.55)] tw:px-2.5 tw:py-1 tw:text-[11px] tw:font-bold tw:tracking-wide tw:text-[#f6cdd8]">Didukung AI</span></span>
                  <span class="tw:flex tw:flex-col tw:gap-2 tw:p-5"><b class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-lg tw:font-bold tw:text-white">Generate dengan AI</b><span class="tw:text-sm tw:leading-relaxed tw:text-white/70">Ceritakan kebutuhan Anda, AI menyusun mockup website-nya.</span><span class="tw:mt-1 tw:flex tw:items-center tw:justify-between tw:text-sm tw:font-bold tw:text-[#f6cdd8]"><span>Mulai dengan AI</span><span class="tw:grid tw:size-8 tw:place-items-center tw:rounded-full tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35)] tw:transition group-hover:tw:translate-x-1" aria-hidden="true">→</span></span></span>
                </button>
              </div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60" id="templateSection" hidden>
              <div class="template-choice-heading tw:flex tw:items-start tw:justify-between tw:gap-3.5"><div><h4 class="tw:mb-1">Jelajahi contoh situs</h4><p class="muted tw:max-w-[520px] tw:text-white/60">Pilih tampilan yang paling dekat dengan kebutuhanmu. Isi dan warnanya bisa disesuaikan setelah dipilih.</p></div><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="backToMethodBtn" type="button">Kembali</button></div>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Nama brand</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="templateBrandInput" maxlength="32" placeholder="Contoh: TokoKita"></label>
              <div class="template-gallery-tools tw:my-4 tw:grid tw:grid-cols-[minmax(220px,300px)_1fr_auto] tw:items-center tw:gap-3 tw:max-[960px]:grid-cols-1"><label class="template-search tw:m-0"><span class="sr-only">Cari template</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20 tw:min-h-[42px]" id="templateSearchInput" type="search" placeholder="Cari toko, kafe, portofolio…"></label><div class="template-filter-list tw:flex tw:flex-wrap tw:gap-[7px] tw:[&>*]:rounded-full tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-white/15 tw:[&>*]:bg-white/[.07] tw:[&>*]:text-white/75 tw:[&>.active]:border-transparent tw:[&>.active]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[&>.active]:text-white" id="templateFilterList" aria-label="Filter template"></div><span class="template-result-count tw:whitespace-nowrap tw:text-xs tw:text-white/60 tw:max-[960px]:justify-self-end" id="templateResultCount"></span></div>
              <div class="template-choice-grid tw:grid tw:grid-cols-2 tw:gap-[18px] tw:max-[960px]:grid-cols-1 tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-white/15 tw:[&>*]:bg-white/[.07] tw:[&>*]:text-white" id="templateChoiceGrid"></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60 tw:[&_option]:bg-[#33061a] tw:[&_option]:text-white tw:[&_legend]:text-white/85" id="briefSection">
              <h4 id="briefTitle">Formulir Kebutuhan Aplikasi</h4>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 method-back-link" id="backToMethodFromBriefBtn" type="button">← Ganti cara membuat</button>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Nama aplikasi</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="appNameInput" maxlength="40" placeholder="Contoh: TokoKita"></label>
              <div class="tw:grid tw:gap-1.5 logo-upload-field">
                <span class="tw:text-[13px] tw:font-bold tw:text-white/85">Logo <small>(opsional)</small></span>
                <div class="logo-upload-row">
                  <label class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" for="appLogoInput"><i data-icon="upload"></i>Pilih logo</label>
                  <input id="appLogoInput" type="file" accept="image/png,image/jpeg,image/webp" hidden>
                  <small class="muted tw:text-white/60">PNG, JPG, atau WebP · maks. 4 MB</small>
                </div>
                <div class="logo-upload-preview" id="appLogoPreview" hidden>
                  <img id="appLogoPreviewImage" alt="Pratinjau logo">
                  <span class="muted tw:text-white/60">Logo siap digunakan</span>
                  <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="button" id="removeAppLogoBtn">Hapus</button>
                </div>
              </div>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Kategori aplikasi</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="appCategory" required><option value="" selected disabled>Pilih kategori aplikasi</option><option value="commerce">E-commerce</option><option value="productivity">Produktivitas</option><option value="education">Edukasi</option><option value="food">Kuliner</option><option value="portfolio">Portofolio</option><option value="content">Konten &amp; komunitas</option></select></label>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Gaya desain</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="appStyle" required><option value="" selected disabled>Pilih gaya desain</option><option value="modern">Modern &amp; bersih</option><option value="playful">Ceria &amp; ekspresif</option><option value="elegant">Elegan &amp; premium</option><option value="natural">Natural &amp; hangat</option><option value="minimal">Minimal &amp; profesional</option></select></label>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Struktur situs</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="siteStructure" required><option value="multi_page" selected>Halaman terpisah</option><option value="single_page">Satu halaman (scroll)</option></select><small class="muted tw:text-white/60" id="siteStructureHint">Setiap halaman dibuka terpisah melalui navigasi.</small></label>
              <fieldset class="tw:grid tw:gap-1.5 option-field"><legend>Halaman atau bagian yang dibutuhkan</legend><small class="muted tw:text-white/60" id="pageOptionsPrompt">Pilih kategori aplikasi terlebih dahulu untuk melihat pilihan halaman.</small><div class="option-check-grid" id="pageOptions"></div><div class="custom-page-builder" id="customPageBuilder" hidden><div class="custom-page-heading"><span class="custom-page-plus" aria-hidden="true">+</span><div><strong>Tambah halaman atau bagian sendiri</strong><small class="muted tw:text-white/60">Buat halaman atau bagian lain sesuai kebutuhan aplikasi Anda.</small></div></div><div class="custom-page-input-row"><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="customPageInput" type="text" maxlength="80" placeholder="Contoh: Harga, FAQ, Tim kami" aria-label="Nama halaman atau bagian custom"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="addCustomPageBtn" type="button">Tambah</button></div><small class="muted tw:text-white/60">Maksimal 12 halaman atau bagian termasuk pilihan di atas.</small><small class="custom-page-message" id="customPageMessage" role="status" aria-live="polite"></small></div></fieldset>
              <fieldset class="tw:grid tw:gap-1.5 option-field"><legend>Fitur untuk halaman yang dipilih</legend><small class="muted tw:text-white/60" id="featureOptionsPrompt">Pilih kategori dan halaman terlebih dahulu untuk melihat fitur yang sesuai.</small><div class="option-check-grid" id="featureOptions"></div></fieldset>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="recommendBtn" type="button" data-endpoint="{{ route('ai.palette') }}"><i data-icon="sparkles"></i>Generate Rekomendasi Palet</button>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60" id="recommendationSection" hidden>
              <h4>Rekomendasi Palet Warna</h4>
              <p class="muted tw:text-white/60" id="recommendationNote">Pilih satu palet untuk melanjutkan.</p>
              <div class="recommendation-list tw:my-[18px] tw:grid tw:grid-cols-3 tw:gap-3 tw:max-[960px]:grid-cols-2 tw:max-[640px]:grid-cols-1 tw:[&>.active]:border-[#f6cdd8] tw:[&>.selected]:border-[#f6cdd8]" id="recommendationList"></div>
              <div class="built-in-palette-section tw:mt-[22px] tw:mb-[18px] tw:border-t tw:border-solid tw:border-white/15 tw:pt-5">
                <div class="built-in-palette-heading tw:flex tw:items-center tw:justify-between tw:gap-3"><div><h5 class="tw:mb-1 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-sm tw:text-white">Galeri Palet UIGenesis</h5><p class="muted tw:m-0 tw:text-white/60" id="builtInPaletteNote">Palet pilihan yang disesuaikan dengan gaya desain Anda.</p></div><span class="palette-source-badge tw:flex-none tw:rounded-full tw:border tw:border-solid tw:border-[#f0a5ba]/30 tw:bg-[#f0a5ba]/15 tw:px-2.5 tw:py-[7px] tw:text-[10px] tw:font-bold tw:text-[#f6cdd8]">Palet pilihan</span></div>
                <div class="recommendation-list built-in-palette-list tw:mt-3 tw:grid tw:grid-cols-3 tw:gap-3 tw:max-[960px]:grid-cols-2 tw:max-[640px]:grid-cols-1 tw:[&>.active]:border-[#f6cdd8] tw:[&>.selected]:border-[#f6cdd8]" id="builtInPaletteGallery"></div>
                <div class="community-palette-editor tw:mt-3.5 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:max-[640px]:p-[13px]" id="communityPaletteEditor" hidden></div>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="backToBriefBtn" type="button">Ubah kebutuhan aplikasi</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&:disabled]:cursor-not-allowed tw:[&:disabled]:opacity-45 tw:[&:disabled]:shadow-none tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="prepareDesignBtn" type="button" data-save-endpoint="{{ route('palettes.store') }}" disabled>Lanjut ke Ringkasan</button>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60" id="designSection" hidden>
              <h4>Periksa Ringkasan Kebutuhan</h4>
              <p class="muted tw:text-white/60">Pastikan informasi dan palet sudah sesuai sebelum membuat mockup. Anda bisa kembali untuk mengganti palet.</p>
              <div class="tw:mt-[18px]" id="designSummary"></div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="backToPaletteBtn" type="button">Kembali pilih palet</button>
              <div class="mockup-progress tw:grid tw:gap-2.5 tw:my-[18px] tw:mb-3.5 tw:rounded-[14px] tw:border tw:border-solid tw:border-[#f6cdd8]/30 tw:bg-white/[.06] tw:px-[17px] tw:py-[15px]" id="mockupProgress" hidden role="status" aria-live="polite">
                <div class="mockup-progress-head tw:flex tw:items-center tw:justify-between tw:gap-3"><strong class="tw:text-[13px] tw:text-white" id="mockupProgressLabel">AI sedang menyusun desain</strong><span class="tw:rounded-full tw:bg-white/10 tw:px-2.5 tw:py-1 tw:text-xs tw:font-extrabold tw:tabular-nums tw:text-[#f6cdd8]" id="mockupProgressElapsed">00:00</span></div>
                <div class="mockup-progress-track tw:h-[7px] tw:overflow-hidden tw:rounded-full tw:bg-white/[.12] tw:[&>span]:bg-[linear-gradient(90deg,#d6336a,#f0a5ba)]"><span></span></div>
                <small class="tw:text-[11px] tw:text-white/60">Proses AI berjalan. Waktu tampil dihitung sejak generate dimulai.</small>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&:disabled]:cursor-not-allowed tw:[&:disabled]:opacity-45 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="buildAppBtn" type="button" data-ai-endpoint="{{ route('ai.mockup') }}">Generate Desain</button>
            </div>

            <div id="editControls" hidden>
            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60">
              <h4>Edit Desain</h4>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Nama brand / website</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="brandInput" maxlength="32" value="Nusantara"></label>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60">
              <h4>Jenis Website <small id="typeLabel">Landing Page</small></h4>
              <div class="type-grid tw:grid tw:grid-cols-3 tw:gap-2 tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-white/15 tw:[&>*]:bg-white/[.07] tw:[&>*]:text-white tw:[&>.active]:border-[#f6cdd8] tw:[&>.active]:bg-white/[.14] tw:[&>.on]:border-[#f6cdd8] tw:[&>.on]:bg-white/[.14]" id="typeGrid"></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60 tw:[&_option]:bg-[#33061a] tw:[&_option]:text-white">
              <h4>Palet Warna <small>Klik kotak untuk ubah</small></h4>
              <div class="swatches tw:grid tw:gap-2" id="swatches"></div>
              <div class="tw:grid tw:gap-1.5">
                <span class="tw:text-[13px] tw:font-bold tw:text-white/85">Harmoni warna</span>
                <select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="harmonySelect"></select>
              </div>
              <div class="seg tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:[&_button]:text-white/70 tw:[&_button.active]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[&_button.active]:text-white" id="modeSeg">
                <button data-mode="light" class="active">☀ Terang</button>
                <button data-mode="dark">☾ Gelap</button>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="generateBtn"><i data-icon="shuffle"></i>Generate Palet <kbd class="tw:ml-1 tw:text-[11px] tw:opacity-60">Spasi</kbd></button>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60">
              <h4>Preset Palet</h4>
              <div class="preset-list tw:grid tw:grid-cols-4 tw:gap-2 tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-white/15 tw:[&>*]:bg-white/[.07]" id="presetList"></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60 tw:[&_option]:bg-[#33061a] tw:[&_option]:text-white">
              <h4>Gaya Visual</h4>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Font</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="fontSelect"></select></label>
              <div class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Sudut komponen</span><div class="seg tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:[&_button]:text-white/70 tw:[&_button.active]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[&_button.active]:text-white" id="radiusSeg"></div></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[18px] tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-white tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-white/60">
              <h4>Cek Kontras <small>WCAG 2.1</small></h4>
              <div class="contrast tw:grid tw:gap-2 tw:[&>*]:rounded-[10px] tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-white/15 tw:[&>*]:bg-white/[.06] tw:[&>*]:text-white/80" id="contrastList"></div>
            </div>
            </div>
          </div>

        <div class="preview-wrap tw:grid tw:min-w-0 tw:gap-3.5" id="mockupSection" hidden>
          <div class="preview-toolbar tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2.5">
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12]" id="editTemplateSettingsBtn" type="button" hidden>Ubah nama</button>
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12]" id="editTemplatePaletteBtn" type="button" hidden>Ubah palet</button>
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="chooseAnotherTemplateBtn" type="button" hidden>← Pilih template lain</button>
            <div class="seg tw:auto-cols-auto tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:[&_svg]:size-4 tw:[&_button]:text-white/70 tw:[&_button.active]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[&_button.active]:text-white" id="deviceSeg">
              <button data-device="desktop" class="active tw:flex tw:items-center tw:gap-1.5 tw:px-3 tw:py-2" aria-label="Desktop"><i data-icon="desktop"></i><span class="hide-sm">Desktop</span></button>
              <button data-device="tablet" class="tw:flex tw:items-center tw:gap-1.5 tw:px-3 tw:py-2" aria-label="Tablet"><i data-icon="tablet"></i><span class="hide-sm">Tablet</span></button>
              <button data-device="mobile" class="tw:flex tw:items-center tw:gap-1.5 tw:px-3 tw:py-2" aria-label="Mobile"><i data-icon="mobile"></i><span class="hide-sm">Mobile</span></button>
            </div>
            <div class="acts tw:flex tw:flex-wrap tw:gap-2">
              <label class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 canvas-color-tool" id="canvasColorTool" hidden>Warna utama<input type="color" id="canvasColorInput" aria-label="Ubah warna utama mockup"></label>
              <span class="muted tw:text-white/60" id="canvasEditHint" hidden>Klik teks pada mockup untuk mengubahnya</span>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="codeBtn" hidden><i data-icon="code"></i>Kode Warna</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="exportBtn" hidden><i data-icon="download"></i>Ekspor Kode</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="openBtn" title="Buka di tab baru" hidden><i data-icon="open"></i></button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="saveBtn" hidden><i data-icon="save"></i>Simpan Proyek</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[#f6cdd8]/35 tw:bg-[#61223b] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[#fff4f7] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/70 hover:tw:bg-[#742846] disabled:tw:cursor-wait disabled:tw:opacity-60 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="regenerateAiPageBtn" type="button" title="Generate ulang memakai 1 kuota mockup" hidden><i data-icon="wand"></i>Generate ulang halaman ini</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="editMockupBtn" hidden><i data-icon="wand"></i>Edit di Mockup</button>
            </div>
          </div>
          <div class="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3 tw:rounded-xl tw:border tw:border-solid tw:border-[#f6cdd8]/25 tw:bg-white/[.06] tw:px-4 tw:py-3" id="mockupStreamStatus" hidden role="status" aria-live="polite"><span class="tw:text-sm tw:font-semibold tw:text-white" id="mockupStreamLabel">Menyiapkan halaman…</span><span class="tw:flex tw:shrink-0 tw:items-center tw:gap-2 tw:text-xs tw:font-bold tw:tabular-nums tw:text-[#f6cdd8]"><span id="mockupStreamCount"></span><span id="mockupStreamElapsed">00:00</span></span><button class="tw:rounded-lg tw:border tw:border-solid tw:border-white/20 tw:bg-white/[.08] tw:px-3 tw:py-2 tw:text-xs tw:font-bold tw:text-white tw:cursor-pointer" id="mockupRetryBtn" type="button" hidden>Kembali ke ringkasan untuk mencoba lagi</button></div>
          <div class="stage tw:relative tw:grid tw:min-h-[600px] tw:grid-cols-[minmax(0,1fr)] tw:items-start tw:gap-4 tw:overflow-hidden tw:rounded-[20px] tw:border tw:border-solid tw:border-white/15 tw:bg-black/20 tw:p-6 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.1)] tw:max-[640px]:min-h-[420px] tw:max-[640px]:p-2.5">
            <div id="mockupLoadingSkeleton" class="tw:absolute tw:inset-0 tw:z-20 tw:grid tw:content-start tw:gap-5 tw:bg-[#21101a] tw:p-6 tw:max-[640px]:p-3" hidden role="status" aria-live="polite" aria-label="Mockup sedang dibuat">
              <div class="tw:flex tw:items-center tw:justify-between tw:gap-3"><span class="tw:flex tw:items-center tw:gap-2 tw:text-sm tw:font-bold tw:text-[#fff4f7]"><i class="tw:size-3 tw:animate-pulse tw:rounded-full tw:bg-[#d6336a]"></i>Mockup sedang disiapkan</span><span id="mockupSkeletonElapsed" class="tw:rounded-full tw:bg-white/10 tw:px-2.5 tw:py-1 tw:text-xs tw:font-bold tw:tabular-nums tw:text-[#f6cdd8]">00:00</span></div>
              <div class="tw:grid tw:min-h-[500px] tw:grid-cols-[1.2fr_.8fr] tw:items-center tw:gap-6 tw:rounded-2xl tw:border tw:border-white/10 tw:bg-white/[.04] tw:p-8 tw:max-[640px]:min-h-[360px] tw:max-[640px]:grid-cols-1 tw:max-[640px]:p-4">
                <div class="tw:grid tw:gap-4"><span class="tw:h-4 tw:w-1/3 tw:animate-pulse tw:rounded tw:bg-white/10"></span><span class="tw:h-12 tw:w-4/5 tw:animate-pulse tw:rounded-lg tw:bg-white/15"></span><span class="tw:h-4 tw:w-3/5 tw:animate-pulse tw:rounded tw:bg-white/10"></span><span class="tw:mt-3 tw:h-11 tw:w-36 tw:animate-pulse tw:rounded-xl tw:bg-[#922846]/60"></span></div>
                <div class="tw:h-64 tw:animate-pulse tw:rounded-2xl tw:bg-[linear-gradient(120deg,#3b1a2a,#6b3048,#3b1a2a)] tw:bg-[length:200%_100%]"></div>
              </div>
              <span class="tw:h-5 tw:w-44 tw:animate-pulse tw:rounded tw:bg-white/10"></span><div class="tw:grid tw:grid-cols-3 tw:gap-3 tw:max-[640px]:grid-cols-1"><span class="tw:h-24 tw:animate-pulse tw:rounded-xl tw:bg-white/[.07]"></span><span class="tw:h-24 tw:animate-pulse tw:rounded-xl tw:bg-white/[.07]"></span><span class="tw:h-24 tw:animate-pulse tw:rounded-xl tw:bg-white/[.07]"></span></div>
            </div>
            <div class="device tw:flex tw:max-h-[1100px] tw:w-full tw:flex-col tw:overflow-hidden tw:rounded-[14px] tw:bg-white tw:text-[#1d1b27] tw:shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)] tw:transition-[width] tw:duration-300" id="device" data-device="desktop">
              <div class="device-bar"><i></i><i></i><i></i><span class="url" id="deviceUrl">nusantara.id</span></div>
              <div class="device-screen"><div class="mk" id="mockup"></div></div>
            </div>
            <aside class="canvas-inspector tw:sticky tw:top-3 tw:grid tw:min-w-0 tw:max-h-[calc(100vh-150px)] tw:content-start tw:gap-3 tw:overflow-auto tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-[linear-gradient(180deg,#4a0b25,#2a0615)] tw:p-[18px] tw:text-white tw:shadow-[0_24px_60px_-20px_rgba(0,0,0,.8)] tw:[&_option]:bg-[#33061a]" id="canvasInspector" hidden aria-label="Properti elemen terpilih">
              <div class="canvas-inspector-head tw:flex tw:min-w-0 tw:items-center tw:justify-between tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/10 tw:bg-white/[.035] tw:px-3 tw:py-2.5"><div class="canvas-inspector-title tw:flex tw:min-w-0 tw:items-center tw:gap-2.5"><span class="canvas-inspector-icon tw:grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:text-white">✦</span><div class="tw:grid tw:min-w-0 tw:gap-[3px]"><small class="tw:text-[10px] tw:font-extrabold tw:tracking-[.12em] tw:text-[#f6cdd8]">PROPERTI</small><strong class="tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-sm tw:text-white" id="canvasSelectedLabel">Pilih elemen</strong></div></div><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:text-white tw:[&_svg]:size-[18px]" id="clearCanvasSelectionBtn" type="button" aria-label="Lepas pilihan">×</button></div>
              <p class="canvas-inspector-help tw:m-0 tw:text-xs tw:leading-[1.55] tw:text-white/60">Pilih elemen pada pratinjau untuk mengubah tampilannya.</p>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.06] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-white">Konten</h4><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Teks</span><textarea class="tw:box-border tw:min-w-0 tw:max-w-full tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/60 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="canvasTextInput" rows="3" placeholder="Pilih elemen teks"></textarea></label></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.06] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-white">Warna</h4><div class="canvas-inspector-colors tw:grid tw:grid-cols-2 tw:gap-2.5"><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Warna teks</span><input id="canvasTextColorInput" type="color" value="#222222"></label><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Warna latar</span><input id="canvasFillColorInput" type="color" value="#ffffff"></label></div></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.06] tw:p-[13px]" id="canvasImageSourceField" hidden><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-white">Gambar</h4><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>URL gambar</span><input class="tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="canvasImageSourceInput" type="url" placeholder="https://…"></label><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Unggah file</span><input class="tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20 canvas-file-input" id="canvasImageFileInput" type="file" accept="image/png,image/jpeg,image/webp"></label><small class="muted tw:text-white/60">PNG, JPG, WebP · maksimal 4 MB</small></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.06] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-white">CSS</h4><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Gaya elemen</span><textarea class="tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-black/30 tw:px-3.5 tw:py-[11px] tw:font-[family-name:JetBrains_Mono,monospace] tw:text-[#fbe9ee] tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20 code-input" id="canvasCssInput" rows="5" spellcheck="false" placeholder="padding: 16px; border-radius: 12px;"></textarea></label></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.06] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-white">HTML</h4><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Struktur elemen</span><textarea class="tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-black/30 tw:px-3.5 tw:py-[11px] tw:font-[family-name:JetBrains_Mono,monospace] tw:text-[#fbe9ee] tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20 code-input" id="canvasHtmlInput" rows="7" spellcheck="false" placeholder="Pilih elemen pada mockup"></textarea></label><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="applyCanvasHtmlBtn" type="button">Terapkan perubahan</button></section>
              <p class="canvas-inspector-foot tw:m-0 tw:pt-1 tw:text-xs tw:leading-[1.55] tw:text-white/60">Seret teks, gambar, atau kartu langsung pada pratinjau.</p>
            </aside>
          </div>
        </div>
        </div>
      </section>

      <!-- ============ PROJECTS ============ -->
      <section class="view" id="view-projects">
        <div class="proj-toolbar tw:mb-[18px] tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3">
          <div class="input-group tw:w-full tw:max-w-[320px]"><i data-icon="search"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&::placeholder]:text-white/40 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="projSearch" placeholder="Cari proyek…"></div>
          <div class="tw:flex tw:gap-2.5">
            <select class="tw:w-auto tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&_option]:bg-[#33061a] focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="projFilter"><option value="">Semua jenis</option></select>
            <a href="#generator" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="newProjBtn"><i data-icon="plus"></i>Proyek Baru</a>
          </div>
        </div>
        <section class="card tw:mb-[18px] tw:rounded-[18px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-[22px] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)]" id="draftProjectCard" hidden>
          <div class="card-head tw:mb-2.5 tw:flex tw:items-center tw:justify-between tw:gap-2.5"><h3 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-white">Draft belum disimpan</h3><span class="tag tw:rounded-full tw:border tw:border-solid tw:border-[#f0a5ba]/30 tw:bg-[#f0a5ba]/15 tw:px-2.5 tw:py-1 tw:text-xs tw:font-semibold tw:text-[#f6cdd8]">Draft</span></div>
          <div id="draftProjectList"></div>
        </section>
        <div class="proj-grid tw:grid tw:grid-cols-[repeat(auto-fill,minmax(250px,1fr))] tw:gap-4 tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-white/15 tw:[&>*]:bg-white/[.07] tw:[&>*]:text-white tw:[&>*]:shadow-[inset_0_1px_0_rgba(255,255,255,.14)]" id="projGrid"></div>
      </section>

      <!-- ============ SETTINGS ============ -->
      <section class="view" id="view-settings">
        <div class="tw:mb-6 tw:max-w-3xl"><span class="tw:text-[11px] tw:font-extrabold tw:uppercase tw:tracking-[.12em] tw:text-[#f6cdd8]">AKUN &amp; PREFERENSI</span><h2 class="tw:mb-1 tw:mt-1 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-2xl tw:font-semibold tw:tracking-[-.02em] tw:text-white">Pengaturan akun</h2><p class="tw:text-sm tw:text-white/60">Kelola informasi profil, keamanan, dan cara kerja UIGenesis.</p></div>
        <div class="settings tw:grid tw:w-full tw:max-w-5xl tw:grid-cols-2 tw:gap-4">
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-5 tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-white/15 tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-[#f6cdd8]"><i data-icon="user"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-base tw:font-semibold tw:text-white">Profil</h3><p class="tw:text-[13px] tw:text-white/60">Informasi yang digunakan untuk akun Anda.</p></div></div>
            <form id="profileForm" class="tw:grid tw:gap-4">
              <label class="tw:grid tw:gap-1.5 tw:min-w-0 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Nama lengkap</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="setName" required></label>
              <label class="tw:grid tw:gap-1.5 tw:min-w-0 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Email</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition tw:[&:disabled]:opacity-60 focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="setEmail" type="email" disabled></label>
              <div class="tw:grid tw:grid-cols-[1fr_auto] tw:items-center tw:gap-x-3 tw:gap-y-1 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:p-3"><span class="tw:text-xs tw:text-white/60">Paket saat ini</span><strong id="setPlanBadge" class="tw:col-start-2 tw:row-span-2 tw:row-start-1 tw:rounded-full tw:border tw:border-solid tw:border-[#f0a5ba]/30 tw:bg-[#f0a5ba]/15 tw:px-3 tw:py-1 tw:text-xs tw:text-[#f6cdd8]">Free</strong><small id="setPlanHint" class="tw:text-xs tw:text-white/60">5 mockup gratis</small></div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="submit">Simpan Perubahan</button>
            </form>
          </div>
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-5 tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)] tw:[&_option]:bg-[#33061a]">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-white/15 tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-[#f6cdd8]"><i data-icon="desktop"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-base tw:font-semibold tw:text-white">Preferensi pratinjau</h3><p class="tw:text-[13px] tw:text-white/60">Tentukan ukuran awal mockup saat dibuka.</p></div></div>
            <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Perangkat default</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="settingsDefaultDevice"><option value="desktop">Desktop</option><option value="tablet">Tablet</option><option value="mobile">Mobile</option></select></label>
            <p class="tw:-mt-1 tw:text-xs tw:leading-relaxed tw:text-white/60">Anda tetap bisa mengganti ukuran perangkat dari toolbar pratinjau.</p>
          </div>
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-5 tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-white/15 tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-[#f6cdd8]"><i data-icon="lock"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-base tw:font-semibold tw:text-white">Keamanan</h3><p class="tw:text-[13px] tw:text-white/60">Jaga akses ke akun UIGenesis Anda.</p></div></div>
            <div class="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:border-b tw:border-solid tw:border-white/15 tw:py-3"><div class="tw:grid tw:gap-1"><strong class="tw:text-[13px] tw:text-white">Kata sandi</strong><small class="tw:text-xs tw:text-white/60">Atur ulang melalui email akun.</small></div><a class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" href="{{ route('password.request') }}">Atur ulang</a></div>
          </div>
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-5 tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_24px_50px_-32px_rgba(0,0,0,.75)]">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-white/15 tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/10 tw:text-[#f6cdd8]"><i data-icon="folder"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-base tw:font-semibold tw:text-white">Data &amp; penyimpanan</h3><p class="tw:text-[13px] tw:text-white/60">Unduh salinan proyek atau hapus data proyek Anda.</p></div></div>
            <div class="tw:grid tw:grid-cols-2 tw:gap-3"><div class="tw:flex tw:items-center tw:justify-between tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:p-3"><span class="tw:text-xs tw:text-white/60">Proyek tersimpan</span><strong id="settingsProjectCount" class="tw:text-lg tw:text-white">0</strong></div><div class="tw:flex tw:items-center tw:justify-between tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:p-3"><span class="tw:text-xs tw:text-white/60">Draft</span><strong id="settingsDraftCount" class="tw:text-lg tw:text-white">0</strong></div></div>
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="exportDataBtn"><i data-icon="download"></i>Unduh data proyek (JSON)</button>
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[#ff9aa8]/40 tw:bg-[#ff788c]/[.12] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[#ff9aa8] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:bg-[#ff788c]/20 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="resetBtn"><i data-icon="trash"></i>Hapus semua proyek</button>
            <p class="tw:-mt-1 tw:text-xs tw:leading-relaxed tw:text-white/60">Penghapusan proyek tidak menghapus akun atau draft yang belum disimpan.</p>
          </div>
        </div>
      </section>
    </main>
  </div>
</div>

<div class="modal-backdrop tw:bg-[rgba(15,1,8,.72)] tw:backdrop-blur-[8px]" id="logoutConfirmModal" role="dialog" aria-modal="true" aria-labelledby="logoutConfirmTitle" aria-describedby="logoutConfirmDescription">
  <div class="modal tw:w-[min(420px,100%)] tw:rounded-[22px] tw:border tw:border-solid tw:border-white/15 tw:bg-[linear-gradient(180deg,#4a0b25,#2a0615)] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_50px_100px_-30px_rgba(0,0,0,.85)]">
    <div class="modal-head"><h3 id="logoutConfirmTitle" class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-white">Konfirmasi Keluar</h3><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:text-white tw:[&_svg]:size-[18px]" type="button" data-close aria-label="Tutup konfirmasi"><i data-icon="x"></i></button></div>
    <p class="muted tw:mb-[22px] tw:text-white/60" id="logoutConfirmDescription">Anda akan keluar dari akun UIGenesis. Apakah Anda yakin ingin melanjutkan?</p>
    <form method="POST" action="{{ route('logout') }}" class="modal-foot">
      @csrf
      <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="cancelLogoutBtn" type="button" data-close>Batal</button>
      <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[#ff9aa8]/40 tw:bg-[#ff788c]/[.12] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[#ff9aa8] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:bg-[#ff788c]/20 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="submit"><i data-icon="logout"></i>Ya, keluar</button>
    </form>
  </div>
</div>

<div class="modal-backdrop tw:bg-[rgba(15,1,8,.72)] tw:backdrop-blur-[8px]" id="exportModal" role="dialog" aria-modal="true" aria-labelledby="exportTitle">
  <div class="modal tw:w-[min(760px,100%)] tw:rounded-[22px] tw:border tw:border-solid tw:border-white/15 tw:bg-[linear-gradient(180deg,#4a0b25,#2a0615)] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_50px_100px_-30px_rgba(0,0,0,.85)]">
    <div class="modal-head"><h3 id="exportTitle" class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-white">Ekspor Kode</h3><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:text-white tw:[&_svg]:size-[18px]" type="button" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <p class="muted tw:mb-[18px] tw:text-white/60">Pilih format proyek untuk mengunduh ZIP dan melanjutkan pengembangan di editor kode.</p>
    <div class="export-framework-grid tw:grid tw:grid-cols-2 tw:gap-3 tw:max-[640px]:grid-cols-1" id="exportFrameworkOptions">
      <article class="export-framework-card tw:grid tw:min-w-0 tw:content-start tw:gap-2 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-4 tw:text-white"><strong class="tw:text-base tw:leading-6">HTML + CSS</strong><p class="muted tw:m-0 tw:min-h-10 tw:text-white/70">Situs statis tanpa dependency.</p><button class="tw:inline-flex tw:w-fit tw:min-h-10 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-4 tw:py-2 tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:brightness-110" type="button" data-framework="html">Unduh ZIP</button></article>
      <article class="export-framework-card tw:grid tw:min-w-0 tw:content-start tw:gap-2 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-4 tw:text-white"><strong class="tw:text-base tw:leading-6">React + Vite</strong><p class="muted tw:m-0 tw:min-h-10 tw:text-white/70">Aplikasi React + Vite menampilkan pratinjau mockup lengkap.</p><button class="tw:inline-flex tw:w-fit tw:min-h-10 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-4 tw:py-2 tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:brightness-110" type="button" data-framework="react">Unduh ZIP</button></article>
      <article class="export-framework-card tw:grid tw:min-w-0 tw:content-start tw:gap-2 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-4 tw:text-white"><strong class="tw:text-base tw:leading-6">Next.js</strong><p class="muted tw:m-0 tw:min-h-10 tw:text-white/70">App Router siap menjalankan pratinjau mockup lengkap.</p><button class="tw:inline-flex tw:w-fit tw:min-h-10 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-4 tw:py-2 tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:brightness-110" type="button" data-framework="next">Unduh ZIP</button></article>
      <article class="export-framework-card tw:grid tw:min-w-0 tw:content-start tw:gap-2 tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:p-4 tw:text-white"><strong class="tw:text-base tw:leading-6">Laravel + Blade</strong><p class="muted tw:m-0 tw:min-h-10 tw:text-white/70">Route Laravel dan pratinjau mockup HTML.</p><button class="tw:inline-flex tw:w-fit tw:min-h-10 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-4 tw:py-2 tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:brightness-110" type="button" data-framework="laravel">Unduh ZIP</button></article>
    </div>
    <p class="muted tw:mt-4 tw:text-white/60">Untuk GitHub, ekstrak ZIP di VS Code lalu push ke repository Anda.</p>
  </div>
</div>

<!-- ============ CODE MODAL ============ -->
<div class="modal-backdrop tw:bg-[rgba(15,1,8,.72)] tw:backdrop-blur-[8px]" id="codeModal" role="dialog" aria-modal="true" aria-labelledby="codeTitle">
  <div class="modal tw:rounded-[22px] tw:border tw:border-solid tw:border-white/15 tw:bg-[linear-gradient(180deg,#4a0b25,#2a0615)] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_50px_100px_-30px_rgba(0,0,0,.85)]">
    <div class="modal-head"><h3 id="codeTitle" class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-white">Kode Palet Warna</h3><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:text-white tw:[&_svg]:size-[18px]" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <div class="seg tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:[&_button]:text-white/70 tw:[&_button.active]:bg-[linear-gradient(180deg,#d6336a,#9c1d40)] tw:[&_button.active]:text-white" id="codeSeg">
      <button data-fmt="css" class="active">CSS Variables</button>
      <button data-fmt="tailwind">Tailwind</button>
      <button data-fmt="json">JSON</button>
    </div>
    <div class="code-box tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-black/35 tw:font-[family-name:JetBrains_Mono,monospace] tw:text-[#fbe9ee]" id="codeBox"></div>
    <div class="modal-foot"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" data-close>Tutup</button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="copyCodeBtn"><i data-icon="copy"></i>Salin Kode</button></div>
  </div>
</div>

<!-- ============ SAVE MODAL ============ -->
<div class="modal-backdrop tw:bg-[rgba(15,1,8,.72)] tw:backdrop-blur-[8px]" id="saveModal" role="dialog" aria-modal="true" aria-labelledby="saveTitle">
  <div class="modal tw:w-[min(440px,100%)] tw:rounded-[22px] tw:border tw:border-solid tw:border-white/15 tw:bg-[linear-gradient(180deg,#4a0b25,#2a0615)] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_50px_100px_-30px_rgba(0,0,0,.85)]">
    <div class="modal-head"><h3 id="saveTitle" class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-white">Simpan Proyek</h3><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:text-white tw:[&_svg]:size-[18px]" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <form id="saveForm" class="tw:grid tw:gap-4">
      <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-white/85"><span>Nama proyek</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-3.5 tw:py-[11px] tw:text-white tw:outline-none tw:transition focus:tw:border-[#f0a5ba] focus:tw:ring-4 focus:tw:ring-[#f0a5ba]/20" id="saveName" required maxlength="60"></label>
      <label class="tw:flex tw:items-center tw:gap-2 tw:text-sm tw:accent-[#c42a55]" id="saveAsNewWrap"><input type="checkbox" id="saveAsNew"> Simpan sebagai proyek baru</label>
      <div class="modal-foot"><button type="button" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" data-close>Batal</button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="submit"><i data-icon="save"></i>Simpan</button></div>
    </form>
  </div>
</div>

<div class="modal-backdrop tw:bg-[rgba(15,1,8,.72)] tw:backdrop-blur-[8px]" id="upgradeModal" role="dialog" aria-modal="true" aria-labelledby="upgradeTitle">
  <div class="modal tw:w-[min(760px,100%)] tw:rounded-[22px] tw:border tw:border-solid tw:border-white/15 tw:bg-[linear-gradient(180deg,#4a0b25,#2a0615)] tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_50px_100px_-30px_rgba(0,0,0,.85)]">
    <div class="modal-head"><h3 id="upgradeTitle" class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-white">Paket Pro UIGenesis</h3><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:text-white tw:[&_svg]:size-[18px]" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <div class="tw:mt-3 tw:grid tw:grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] tw:gap-4">
      <section class="tw:flex tw:flex-col tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.06] tw:p-5 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)]">
        <h4 class="tw:mb-1.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-white">Pro</h4>
        <p class="tw:my-1 tw:mb-3.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-[26px] tw:font-bold tw:text-white">Rp49.000 <span class="muted tw:text-sm tw:font-medium tw:text-white/60">/ bulan</span></p>
        <ul class="muted tw:mb-5 tw:list-disc tw:pl-5 tw:leading-[1.8] tw:text-white/70">
          <li>Mockup tanpa batas</li>
          <li>Akses ke semua 5 template website</li>
          <li>Ekspor HTML tanpa batas</li>
          <li>Simpan proyek dan palet warna</li>
        </ul>
        <button class="tw:mt-auto tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="button" data-buy-plan="Pro">Pilih Pro</button>
      </section>
      <section class="tw:flex tw:flex-col tw:rounded-2xl tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.06] tw:p-5 tw:shadow-[inset_0_1px_0_rgba(255,255,255,.14)]">
        <h4 class="tw:mb-1.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-white">Studio <span class="muted tw:text-xs tw:font-medium tw:text-white/60">(rancangan)</span></h4>
        <p class="tw:my-1 tw:mb-3.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-[26px] tw:font-bold tw:text-white">Rp149.000 <span class="muted tw:text-sm tw:font-medium tw:text-white/60">/ bulan</span></p>
        <ul class="muted tw:mb-5 tw:list-disc tw:pl-5 tw:leading-[1.8] tw:text-white/70">
          <li>Semua fitur Pro</li>
          <li>Ruang kerja bersama untuk tim</li>
          <li>Berbagi dan kolaborasi pada proyek</li>
        </ul>
        <button class="tw:mt-auto tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[linear-gradient(180deg,#d6336a_0%,#9c1d40_55%,#74142f_100%)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_10px_24px_-10px_rgba(214,51,106,.9)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="button" data-buy-plan="Studio">Pilih Studio</button>
      </section>
    </div>
    <p class="muted tw:mt-4 tw:text-white/60" id="planPurchaseNotice" role="status" hidden>Pembelian belum tersedia. Pembayaran belum terhubung ke aplikasi.</p>
    <div class="modal-foot tw:mt-4"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-white/15 tw:bg-white/[.07] tw:px-4 tw:py-2 tw:text-[13px] tw:font-bold tw:text-white tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[#f6cdd8]/50 hover:tw:bg-white/[.12] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" data-close>Tutup</button></div>
  </div>
</div>

<script>
  window.UIGENESIS_USER = @json($user);
  window.UIGENESIS_USER_ID = @json($userId);
  window.UIGENESIS_PROJECTS = @json($projects);
  window.UIGENESIS_DRAFTS = @json($drafts);
  window.UIGENESIS_STATS = @json($stats);
  window.UIGENESIS_ENDPOINTS = {
    projects: @json(route('projects.store')),
    projectBase: @json(url('/projects')),
    exportProject: @json(url('/projects')),
    legacyImport: @json(route('projects.import-legacy')),
    draft: @json(route('user-draft.update')),
    draftDelete: @json(url('/user-draft')),
    imageUpload: @json(route('user-assets.images.store')),
    profile: @json(route('profile.update')),
    activity: @json(route('activity.store')),
    exportAll: @json(route('projects.destroy-all'))
  };
</script>
<script src="{{ asset('assets/js/app.js') }}?v={{ filemtime(public_path('assets/js/app.js')) }}"></script>
<script src="{{ asset('assets/js/mockups.js') }}?v={{ filemtime(public_path('assets/js/mockups.js')) }}"></script>
<script>
  // Menu "Dari Template" / "Dengan AI" + pilihan dari landing page langsung ke jalurnya
  (function () {
    const PENDING_KEY = 'uig_pending_generation_mode';
    const starters = [...document.querySelectorAll('[data-generation-start]')];
    const sideStarters = starters.filter(el => el.closest('#sideNav'));
    let lastMode = null;

    function markActive(mode) {
      if (location.hash !== '#generator') return;
      sideStarters.forEach(el => el.classList.toggle('active', !!mode && el.dataset.generationStart === mode));
    }

    function startMode(mode) {
      lastMode = mode;
      if (location.hash !== '#generator') location.hash = '#generator';
      setTimeout(() => {
        const card = document.querySelector('[data-generation-mode="' + mode + '"]');
        if (card) card.click();
        markActive(mode);
      }, 80);
    }

    starters.forEach(el => el.addEventListener('click', () => startMode(el.dataset.generationStart)));
    window.addEventListener('hashchange', () => setTimeout(() => markActive(lastMode), 0));

    // pilihan tertunda dari landing page (dicari di localStorage, apa pun prefix Store-nya)
    function takePending() {
      let found = null;
      try {
        Object.keys(localStorage).forEach(key => {
          if (key === PENDING_KEY || key.endsWith(PENDING_KEY)) {
            let value = localStorage.getItem(key);
            try { value = JSON.parse(value); } catch (e) {}
            if (value === 'template' || value === 'ai') found = value;
            localStorage.removeItem(key);
          }
        });
      } catch (e) {}
      return found;
    }

    window.addEventListener('load', () => setTimeout(() => {
      const pending = takePending();
      if (pending) startMode(pending);
    }, 150));
  })();
</script>
<script src="{{ asset('assets/js/prototype-pages/home.js') }}"></script>
<script src="{{ asset('assets/js/prototype-pages/product.js') }}"></script>
<script src="{{ asset('assets/js/prototype-pages/detail.js') }}"></script>
<script src="{{ asset('assets/js/prototype-pages/cart.js') }}"></script>
<script src="{{ asset('assets/js/prototype-pages/checkout.js') }}"></script>
<script src="{{ asset('assets/js/prototype-pages/profile.js') }}"></script>
<script src="{{ asset('assets/js/prototype-pages/dashboard.js') }}"></script>
<script src="{{ asset('assets/js/prototype-pages/generic.js') }}"></script>
<script src="{{ asset('assets/js/dashboard.js') }}?v={{ filemtime(public_path('assets/js/dashboard.js')) }}"></script>
</body>
</html>
