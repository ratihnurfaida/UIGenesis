<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <meta name="mockup-usage-url" content="{{ route('mockup-usage.consume') }}">
  <title>Dashboard — UIGenesis</title>
  <meta name="description" content="Dashboard UIGenesis: atur palet warna dan hasilkan mockup UI website.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link id="mockFont" rel="stylesheet" href="">
  <link rel="stylesheet" href="{{ asset('assets/css/style.css') }}?v={{ filemtime(public_path('assets/css/style.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
</head>
<body>
<div class="app">
  <!-- ============ SIDEBAR ============ -->
  <aside class="sidebar tw:sticky tw:top-0 tw:flex tw:h-screen tw:min-w-0 tw:flex-col tw:gap-[26px] tw:overflow-hidden tw:bg-[linear-gradient(180deg,#dceafa_0%,#d8eaf0_38%,#dcecdf_70%,#f0ecd7_100%)] tw:px-4 tw:py-[22px] tw:text-[#342d48]" id="sidebar">
    <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:text-[19px] tw:font-extrabold tw:tracking-[-.02em] tw:[&_b]:text-[var(--brand)]"><span class="tw:grid tw:size-[34px] tw:place-items-center tw:rounded-[10px] tw:bg-[conic-gradient(from_200deg,var(--brand),var(--brand-2),var(--brand-3),var(--brand))] tw:font-[var(--font)] tw:text-[23px] tw:font-extrabold tw:leading-none tw:text-white" aria-hidden="true">G</span><span>UI<b>Genesis</b></span></a>

    <div>
      <div class="side-label tw:mb-2 tw:px-3 tw:text-[11px] tw:font-extrabold tw:uppercase tw:tracking-[.14em] tw:text-[#817994]">Menu</div>
      <nav class="side-nav tw:grid tw:gap-1" id="sideNav">
        <a href="#overview" data-view="overview" class="active tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-[#49425d] tw:transition hover:tw:bg-white/70 tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80"><i data-icon="home"></i>Ringkasan</a>
        <a href="#generator" data-view="generator" class="tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-[#49425d] tw:transition hover:tw:bg-white/70 tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80"><i data-icon="wand"></i>Generator UI</a>
        <a href="#projects" data-view="projects" class="tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-[#49425d] tw:transition hover:tw:bg-white/70 tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80"><i data-icon="folder"></i>Proyek Saya<span class="count tw:ml-auto tw:rounded-full tw:bg-black/5 tw:px-2 tw:py-0.5 tw:text-[11px] tw:text-[#514966]" id="projCount">{{ count($projects) }}</span></a>
        <a href="#settings" data-view="settings" class="tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-[#49425d] tw:transition hover:tw:bg-white/70 tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80"><i data-icon="gear"></i>Pengaturan</a>
      </nav>
    </div>

    <div class="side-promo tw:mt-auto tw:rounded-2xl tw:border tw:border-solid tw:border-white/60 tw:bg-[linear-gradient(120deg,#efb9d7_0%,#e4bce7_50%,#cbb9eb_100%)] tw:p-[18px] tw:text-[#292044] tw:shadow-lg">
      <b class="tw:mb-1 tw:block tw:text-[15px] tw:text-[#483477]">{{ ucfirst($usage['plan']) }}{{ $usage['plan'] === 'free' ? '' : ' aktif' }}</b>
      <p class="tw:mb-3 tw:text-xs tw:text-[#625a78]" id="sidebarQuotaText">@if($usage['limit'] === null) Nikmati mockup tanpa batas dan semua template.@else Paket gratis: {{ max(0, $usage['limit'] - $usage['used']) }} dari {{ $usage['limit'] }} mockup tersisa.@endif</p>
      <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px] tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe]" id="sidebarUpgradeBtn" type="button" aria-haspopup="dialog" aria-controls="upgradeModal" style="width:100%">Lihat Paket</button>
    </div>

    <div class="side-user tw:flex tw:items-center tw:gap-2.5 tw:rounded-[14px] tw:border tw:border-solid tw:border-[rgba(137,116,180,.13)] tw:bg-white/70 tw:p-2.5">
      <button class="tw:cursor-pointer tw:rounded-lg tw:border-0 tw:bg-transparent tw:p-1.5 tw:text-[#77718a] hover:tw:bg-[#7548f5]/10 hover:tw:text-[#5e39c8] tw:[&_svg]:size-[18px]" id="logoutIcon" type="button" title="Keluar" aria-label="Keluar" aria-haspopup="dialog" aria-controls="logoutConfirmModal"><i data-icon="logout"></i></button>
      <div class="avatar tw:grid tw:size-[38px] tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[linear-gradient(135deg,var(--brand),var(--brand-3))] tw:font-extrabold tw:text-white" id="userAvatar">D</div>
      <div class="who tw:min-w-0 tw:flex-1"><b class="tw:block tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-sm tw:text-[#211b32]" id="userName">{{ $user['name'] }}</b><span class="tw:block tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-xs tw:text-[#77718a]" id="userEmail">{{ $user['email'] }}</span></div>
    </div>
  </aside>
  <div class="overlay" id="overlay"></div>

  <!-- ============ MAIN ============ -->
  <div class="main">
    <header class="topbar tw:sticky tw:top-0 tw:z-20 tw:flex tw:items-center tw:justify-between tw:gap-4 tw:border-b tw:border-solid tw:border-[var(--line)] tw:bg-white/85 tw:px-7 tw:py-4 tw:backdrop-blur-[10px] tw:max-[640px]:px-4 tw:max-[640px]:py-3">
      <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
        <button class="tw:inline-grid tw:size-[38px] tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:[&_svg]:size-[18px] menu-btn" id="menuBtn" aria-label="Sembunyikan sidebar" aria-controls="sidebar" aria-expanded="true" hidden><i data-icon="menu"></i></button>
        <div style="min-width:0">
          <h1 class="tw:text-xl" id="viewTitle">Ringkasan</h1>
          <p class="tw:text-[13px] tw:text-[var(--muted)]" id="viewSub">Pantau aktivitas desain Anda.</p>
        </div>
      </div>
    </header>

    <main class="content tw:min-w-0 tw:p-4 tw:md:p-7">
      <!-- ============ OVERVIEW ============ -->
      <section class="view active" id="view-overview">
        <div class="welcome tw:mb-5 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-6 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:border-l-4 tw:border-l-[var(--brand)] tw:bg-white tw:px-7 tw:py-6 tw:text-[var(--ink)] tw:shadow-sm">
          <div>
            <h2 class="tw:mb-1 tw:text-2xl tw:font-bold" id="welcomeText">Halo!</h2>
            <p class="tw:text-[var(--muted)]">Mulai eksplorasi palet warna baru dan ubah jadi mockup website dalam hitungan detik.</p>
          </div>
          <a href="#generator" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:border-[var(--line)] tw:bg-white tw:shadow-none"><i data-icon="sparkles"></i>Buka Generator</a>
        </div>

        <div class="stats tw:mb-5 tw:grid tw:grid-cols-1 tw:gap-4 tw:sm:grid-cols-2 tw:xl:grid-cols-4">
          <div class="stat tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-5 tw:shadow-sm"><div class="top tw:flex tw:items-center tw:justify-between tw:text-[13px] tw:font-semibold tw:text-[#747386]">Total Proyek<span class="tw:grid tw:size-9 tw:place-items-center tw:rounded-xl tw:bg-[#efeaff] tw:text-[#6d4aff] tw:[&>svg]:size-[18px]"><i data-icon="folder"></i></span></div><strong class="tw:mt-2 tw:block tw:text-3xl tw:font-bold tw:tracking-tight tw:text-[#1d1b27]" id="stProjects">0</strong><small class="tw:text-xs tw:text-[var(--muted)]" id="stProjectsNote">+0 minggu ini</small></div>
          <div class="stat tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-5 tw:shadow-sm"><div class="top tw:flex tw:items-center tw:justify-between tw:text-[13px] tw:font-semibold tw:text-[#747386]">Palet Dibuat<span class="tw:grid tw:size-9 tw:place-items-center tw:rounded-xl tw:bg-[#e5f8f5] tw:text-[#00a891] tw:[&>svg]:size-[18px]"><i data-icon="palette"></i></span></div><strong class="tw:mt-2 tw:block tw:text-3xl tw:font-bold tw:tracking-tight tw:text-[#1d1b27]" id="stPalettes">0</strong><small class="tw:text-xs tw:text-[var(--muted)]">Generate &amp; preset</small></div>
          <div class="stat tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-5 tw:shadow-sm"><div class="top tw:flex tw:items-center tw:justify-between tw:text-[13px] tw:font-semibold tw:text-[#747386]">Mockup Dilihat<span class="tw:grid tw:size-9 tw:place-items-center tw:rounded-xl tw:bg-[#fff0eb] tw:text-[#ff7a59] tw:[&>svg]:size-[18px]"><i data-icon="layout"></i></span></div><strong class="tw:mt-2 tw:block tw:text-3xl tw:font-bold tw:tracking-tight tw:text-[#1d1b27]" id="stMockups">0</strong><small class="tw:text-xs tw:text-[var(--muted)]">Ganti template</small></div>
          <div class="stat tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-5 tw:shadow-sm"><div class="top tw:flex tw:items-center tw:justify-between tw:text-[13px] tw:font-semibold tw:text-[#747386]">Ekspor<span class="tw:grid tw:size-9 tw:place-items-center tw:rounded-xl tw:bg-[#fff6df] tw:text-[#c98a00] tw:[&>svg]:size-[18px]"><i data-icon="download"></i></span></div><strong class="tw:mt-2 tw:block tw:text-3xl tw:font-bold tw:tracking-tight tw:text-[#1d1b27]" id="stExports">0</strong><small class="tw:text-xs tw:text-[var(--muted)]">HTML &amp; kode warna</small></div>
        </div>

        <div class="grid-2 tw:grid tw:grid-cols-1 tw:gap-4 tw:lg:grid-cols-[1.5fr_1fr]">
          <div class="card tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[22px]">
            <div class="card-head tw:mb-[18px] tw:flex tw:items-center tw:justify-between tw:gap-2.5"><h3>Proyek Terbaru</h3><a href="#projects">Lihat semua</a></div>
            <div class="recent" id="recentList"></div>
          </div>
          <div class="card tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[22px]">
            <div class="card-head tw:mb-[18px] tw:flex tw:items-center tw:justify-between tw:gap-2.5"><h3>Proyek per Kategori</h3></div>
            <div class="bars" id="typeBars"></div>
            <div class="card-head tw:mt-[26px] tw:mb-3 tw:flex tw:items-center tw:justify-between tw:gap-2.5"><h3>Palet Cepat</h3><a href="#generator">Generator</a></div>
            <div class="preset-list tw:grid tw:grid-cols-4 tw:gap-2" id="quickPresets"></div>
          </div>
        </div>
      </section>

      <!-- ============ GENERATOR ============ -->
      <section class="view" id="view-generator">
        <div class="flow-steps tw:mb-5 tw:flex tw:items-center tw:gap-2.5 tw:overflow-x-auto tw:rounded-2xl tw:border tw:border-solid tw:border-[rgba(185,160,230,.28)] tw:bg-[#f1e9fb] tw:px-[18px] tw:py-3.5" id="flowSteps" aria-label="Alur pembuatan mockup">
          <span data-flow="form" class="active tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--muted)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:bg-[#f0f0f6] tw:text-[var(--muted)]">1</b> Kebutuhan</span><i></i>
          <span data-flow="palette" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--muted)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:bg-[#f0f0f6] tw:text-[var(--muted)]">2</b> Pilih palet</span><i></i>
          <span data-flow="design" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--muted)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:bg-[#f0f0f6] tw:text-[var(--muted)]">3</b> Ringkasan</span><i></i>
          <span data-flow="mockup" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--muted)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:bg-[#f0f0f6] tw:text-[var(--muted)]">4</b> Mockup</span><i></i>
          <span data-flow="edit" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--muted)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:bg-[#f0f0f6] tw:text-[var(--muted)]">5</b> Edit</span><i></i>
          <span data-flow="finished" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--muted)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:bg-[#f0f0f6] tw:text-[var(--muted)]">6</b> Simpan</span>
        </div>
        <p class="muted" id="mockupQuota" data-used="{{ $usage['used'] }}" data-limit="{{ $usage['limit'] ?? '' }}" data-plan="{{ $usage['plan'] }}" hidden>@if($usage['limit'] === null) Paket Pro: mockup tanpa batas.@else Mockup gratis tersisa: {{ max(0, $usage['limit'] - $usage['used']) }} dari {{ $usage['limit'] }}.@endif</p>
        <p id="draftSaveStatus" class="tw:mb-3 tw:text-xs tw:text-[var(--muted)] data-[state=saving]:text-amber-600 data-[state=saved]:text-emerald-700 data-[state=error]:text-red-600" hidden role="status" aria-live="polite"></p>
        <div class="gen stage-form tw:grid tw:grid-cols-[340px_minmax(0,1fr)] tw:items-start tw:gap-5" id="generatorFlow">
          <div class="gen-panel tw:sticky tw:top-[92px] tw:grid tw:max-h-[calc(100vh-112px)] tw:gap-4 tw:overflow-y-auto tw:pr-1">
            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]" id="methodSection">
              <div class="method-intro"><span class="method-eyebrow">MULAI PROYEK</span><h4>Pilih cara membuat desain</h4><p class="muted">Pilih template atau buat desain dengan AI.</p></div>
              <div class="creation-method-grid">
                <button class="creation-method-card method-template-card" type="button" data-generation-mode="template">
                  <span class="creation-method-top"><span class="creation-method-icon"><i data-icon="layout"></i></span></span>
                  <span class="creation-method-copy"><strong>Pilih Template</strong></span>
                  <span class="creation-method-art template-method-art" aria-hidden="true">
                    <span class="preview-window">
                      <span class="preview-browser-bar"><i></i><i></i><i></i><small>kamerakita.id</small></span>
                      <span class="preview-page-body"><img src="{{ asset('assets/images/preview-template-camera.jpg') }}" alt="Contoh situs kamera dari template siap pakai" loading="lazy"><span class="preview-copy"><small>TEMPLATE SIAP PAKAI</small><strong>Abadikan momen terbaik</strong><em>Jelajahi kamera</em></span></span>
                    </span>
                  </span>
                  <span class="creation-method-action">Jelajahi template <span aria-hidden="true">→</span></span>
                </button>
                <button class="creation-method-card method-ai-card" type="button" data-generation-mode="ai">
                  <span class="creation-method-top"><span class="creation-method-icon"><i data-icon="sparkles"></i></span></span>
                  <span class="creation-method-copy"><strong>Generate dengan AI</strong></span>
                  <span class="creation-method-art ai-method-art" aria-hidden="true">
                    <span class="preview-window">
                      <span class="preview-browser-bar"><i></i><i></i><i></i><small>ruangrasa.id</small></span>
                      <span class="preview-page-body"><img src="{{ asset('assets/images/preview-ai-food.jpg') }}" alt="Contoh hasil situs kuliner yang disusun AI dari kebutuhan pengguna" loading="lazy"><span class="preview-copy"><small>CONTOH HASIL AI · KULINER</small><strong>Rasa yang bikin rindu</strong><em>Lihat menu</em></span></span>
                    </span>
                  </span>
                  <span class="creation-method-action">Mulai dengan AI <span aria-hidden="true">→</span></span>
                </button>
              </div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]" id="templateSection" hidden>
              <div class="template-choice-heading tw:flex tw:items-start tw:justify-between tw:gap-3.5"><div><h4 class="tw:mb-1">Jelajahi contoh situs</h4><p class="muted tw:max-w-[520px]">Pilih tampilan yang paling dekat dengan kebutuhanmu. Isi dan warnanya bisa disesuaikan setelah dipilih.</p></div><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="backToMethodBtn" type="button">Kembali</button></div>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Nama brand</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="templateBrandInput" maxlength="32" placeholder="Contoh: TokoKita"></label>
              <div class="template-gallery-tools tw:my-4 tw:grid tw:grid-cols-[minmax(220px,300px)_1fr_auto] tw:items-center tw:gap-3 tw:max-[960px]:grid-cols-1"><label class="template-search tw:m-0"><span class="sr-only">Cari template</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)] tw:min-h-[42px]" id="templateSearchInput" type="search" placeholder="Cari toko, kafe, portofolio…"></label><div class="template-filter-list tw:flex tw:flex-wrap tw:gap-[7px]" id="templateFilterList" aria-label="Filter template"></div><span class="template-result-count tw:whitespace-nowrap tw:text-xs tw:text-[var(--muted)] tw:max-[960px]:justify-self-end" id="templateResultCount"></span></div>
              <div class="template-choice-grid tw:grid tw:grid-cols-2 tw:gap-[18px] tw:max-[960px]:grid-cols-1" id="templateChoiceGrid"></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]" id="briefSection">
              <h4 id="briefTitle">Formulir Kebutuhan Aplikasi</h4>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px] method-back-link" id="backToMethodFromBriefBtn" type="button">← Ganti cara membuat</button>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Nama aplikasi</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="appNameInput" maxlength="40" placeholder="Contoh: TokoKita"></label>
              <div class="tw:grid tw:gap-1.5 logo-upload-field">
                <span>Logo <small>(opsional)</small></span>
                <div class="logo-upload-row">
                  <label class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" for="appLogoInput"><i data-icon="upload"></i>Pilih logo</label>
                  <input id="appLogoInput" type="file" accept="image/png,image/jpeg,image/webp" hidden>
                  <small class="muted">PNG, JPG, atau WebP · maks. 4 MB</small>
                </div>
                <div class="logo-upload-preview" id="appLogoPreview" hidden>
                  <img id="appLogoPreviewImage" alt="Pratinjau logo">
                  <span class="muted">Logo siap digunakan</span>
                  <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" type="button" id="removeAppLogoBtn">Hapus</button>
                </div>
              </div>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Kategori aplikasi</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="appCategory" required><option value="" selected disabled>Pilih kategori aplikasi</option><option value="commerce">E-commerce</option><option value="productivity">Produktivitas</option><option value="education">Edukasi</option><option value="food">Kuliner</option><option value="portfolio">Portofolio</option><option value="content">Konten &amp; komunitas</option></select></label>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Gaya desain</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="appStyle" required><option value="" selected disabled>Pilih gaya desain</option><option value="modern">Modern &amp; bersih</option><option value="playful">Ceria &amp; ekspresif</option><option value="elegant">Elegan &amp; premium</option><option value="natural">Natural &amp; hangat</option><option value="minimal">Minimal &amp; profesional</option></select></label>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Struktur situs</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="siteStructure" required><option value="multi_page" selected>Halaman terpisah</option><option value="single_page">Satu halaman (scroll)</option></select><small class="muted" id="siteStructureHint">Setiap halaman dibuka terpisah melalui navigasi.</small></label>
              <fieldset class="tw:grid tw:gap-1.5 option-field"><legend>Halaman atau bagian yang dibutuhkan</legend><small class="muted" id="pageOptionsPrompt">Pilih kategori aplikasi terlebih dahulu untuk melihat pilihan halaman.</small><div class="option-check-grid" id="pageOptions"></div><div class="custom-page-builder" id="customPageBuilder" hidden><div class="custom-page-heading"><span class="custom-page-plus" aria-hidden="true">+</span><div><strong>Tambah halaman atau bagian sendiri</strong><small class="muted">Buat halaman atau bagian lain sesuai kebutuhan aplikasi Anda.</small></div></div><div class="custom-page-input-row"><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="customPageInput" type="text" maxlength="80" placeholder="Contoh: Harga, FAQ, Tim kami" aria-label="Nama halaman atau bagian custom"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="addCustomPageBtn" type="button">Tambah</button></div><small class="muted">Maksimal 12 halaman atau bagian termasuk pilihan di atas.</small><small class="custom-page-message" id="customPageMessage" role="status" aria-live="polite"></small></div></fieldset>
              <fieldset class="tw:grid tw:gap-1.5 option-field"><legend>Fitur untuk halaman yang dipilih</legend><small class="muted" id="featureOptionsPrompt">Pilih kategori dan halaman terlebih dahulu untuk melihat fitur yang sesuai.</small><div class="option-check-grid" id="featureOptions"></div></fieldset>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0] tw:w-full" id="recommendBtn" type="button" data-endpoint="{{ route('ai.palette') }}"><i data-icon="sparkles"></i>Generate Rekomendasi Palet</button>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]" id="recommendationSection" hidden>
              <h4>Rekomendasi Palet Warna</h4>
              <p class="muted" id="recommendationNote">Pilih satu palet untuk melanjutkan.</p>
              <div class="recommendation-list tw:my-[18px] tw:grid tw:grid-cols-3 tw:gap-3 tw:max-[960px]:grid-cols-2 tw:max-[640px]:grid-cols-1" id="recommendationList"></div>
              <div class="built-in-palette-section tw:mt-[22px] tw:mb-[18px] tw:border-t tw:border-solid tw:border-[var(--line)] tw:pt-5">
                <div class="built-in-palette-heading tw:flex tw:items-center tw:justify-between tw:gap-3"><div><h5 class="tw:mb-1 tw:text-sm">Galeri Palet UIGenesis</h5><p class="muted tw:m-0" id="builtInPaletteNote">Palet pilihan yang disesuaikan dengan gaya desain Anda.</p></div><span class="palette-source-badge tw:flex-none tw:rounded-full tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:px-2.5 tw:py-[7px] tw:text-[10px] tw:font-bold tw:text-[var(--muted)]">Palet pilihan</span></div>
                <div class="recommendation-list built-in-palette-list tw:mt-3 tw:grid tw:grid-cols-3 tw:gap-3 tw:max-[960px]:grid-cols-2 tw:max-[640px]:grid-cols-1" id="builtInPaletteGallery"></div>
                <div class="community-palette-editor tw:mt-3.5 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:max-[640px]:p-[13px]" id="communityPaletteEditor" hidden></div>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:w-full" id="backToBriefBtn" type="button">Ubah kebutuhan aplikasi</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--ink)] tw:text-white hover:tw:bg-[#26263a] tw:w-full" id="prepareDesignBtn" type="button" data-save-endpoint="{{ route('palettes.store') }}" disabled>Lanjut ke Ringkasan</button>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]" id="designSection" hidden>
              <h4>Periksa Ringkasan Kebutuhan</h4>
              <p class="muted">Pastikan informasi dan palet sudah sesuai sebelum membuat mockup. Anda bisa kembali untuk mengganti palet.</p>
              <div class="tw:mt-[18px]" id="designSummary"></div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:w-full" id="backToPaletteBtn" type="button">Kembali pilih palet</button>
              <div class="mockup-progress tw:grid tw:gap-2.5 tw:my-[18px] tw:mb-3.5 tw:rounded-[14px] tw:border tw:border-solid tw:border-[color-mix(in_srgb,var(--brand)_22%,var(--line))] tw:bg-[color-mix(in_srgb,var(--brand)_5%,white)] tw:px-[17px] tw:py-[15px]" id="mockupProgress" hidden role="status" aria-live="polite">
                <div class="mockup-progress-head tw:flex tw:items-center tw:justify-between tw:gap-3"><strong class="tw:text-[13px] tw:text-[var(--ink)]" id="mockupProgressLabel">AI sedang menyusun desain</strong><span class="tw:rounded-full tw:bg-white tw:px-2.5 tw:py-1 tw:text-xs tw:font-extrabold tw:tabular-nums tw:text-[var(--brand)]" id="mockupProgressElapsed">00:00</span></div>
                <div class="mockup-progress-track tw:h-[7px] tw:overflow-hidden tw:rounded-full tw:bg-[color-mix(in_srgb,var(--brand)_14%,white)]"><span></span></div>
                <small class="tw:text-[11px] tw:text-[var(--muted)]">Proses AI berjalan. Waktu tampil dihitung sejak generate dimulai.</small>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--ink)] tw:text-white hover:tw:bg-[#26263a] tw:w-full" id="buildAppBtn" type="button" data-ai-endpoint="{{ route('ai.mockup') }}">Generate Desain</button>
            </div>

            <div id="editControls" hidden>
            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]">
              <h4>Edit Desain</h4>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Nama brand / website</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="brandInput" maxlength="32" value="Nusantara"></label>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]">
              <h4>Jenis Website <small id="typeLabel">Landing Page</small></h4>
              <div class="type-grid tw:grid tw:grid-cols-3 tw:gap-2" id="typeGrid"></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]">
              <h4>Palet Warna <small>Klik kotak untuk ubah</small></h4>
              <div class="swatches tw:grid tw:gap-2" id="swatches"></div>
              <div class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]">
                <span>Harmoni warna</span>
                <select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="harmonySelect"></select>
              </div>
              <div class="seg" id="modeSeg">
                <button data-mode="light" class="active">☀ Terang</button>
                <button data-mode="dark">☾ Gelap</button>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--ink)] tw:text-white hover:tw:bg-[#26263a] tw:w-full" id="generateBtn"><i data-icon="shuffle"></i>Generate Palet <kbd style="opacity:.6;font-size:11px;margin-left:4px">Spasi</kbd></button>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]">
              <h4>Preset Palet</h4>
              <div class="preset-list tw:grid tw:grid-cols-4 tw:gap-2" id="presetList"></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]">
              <h4>Gaya Visual</h4>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Font</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="fontSelect"></select></label>
              <div class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Sudut komponen</span><div class="seg" id="radiusSeg"></div></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[18px] tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--muted)]">
              <h4>Cek Kontras <small>WCAG 2.1</small></h4>
              <div class="contrast tw:grid tw:gap-2" id="contrastList"></div>
            </div>
            </div>
          </div>

        <div class="preview-wrap tw:grid tw:min-w-0 tw:gap-3.5" id="mockupSection" hidden>
          <div class="preview-toolbar tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2.5">
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="chooseAnotherTemplateBtn" type="button" hidden>← Pilih template lain</button>
            <div class="seg tw:auto-cols-auto tw:[&_svg]:size-4" id="deviceSeg">
              <button data-device="desktop" class="active tw:flex tw:items-center tw:gap-1.5 tw:px-3 tw:py-2" aria-label="Desktop"><i data-icon="desktop"></i><span class="hide-sm">Desktop</span></button>
              <button data-device="tablet" class="tw:flex tw:items-center tw:gap-1.5 tw:px-3 tw:py-2" aria-label="Tablet"><i data-icon="tablet"></i><span class="hide-sm">Tablet</span></button>
              <button data-device="mobile" class="tw:flex tw:items-center tw:gap-1.5 tw:px-3 tw:py-2" aria-label="Mobile"><i data-icon="mobile"></i><span class="hide-sm">Mobile</span></button>
            </div>
            <div class="acts tw:flex tw:flex-wrap tw:gap-2">
              <label class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px] canvas-color-tool" id="canvasColorTool" hidden>Warna utama<input type="color" id="canvasColorInput" aria-label="Ubah warna utama mockup"></label>
              <span class="muted" id="canvasEditHint" hidden>Klik teks pada mockup untuk mengubahnya</span>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="codeBtn" hidden><i data-icon="code"></i>Kode Warna</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="exportBtn" hidden><i data-icon="download"></i>Ekspor Kode</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="openBtn" title="Buka di tab baru" hidden><i data-icon="open"></i></button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="saveBtn" hidden><i data-icon="save"></i>Simpan Proyek</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="editMockupBtn" hidden><i data-icon="wand"></i>Edit di Mockup</button>
            </div>
          </div>
          <div class="stage tw:grid tw:min-h-[600px] tw:grid-cols-[minmax(0,1fr)] tw:items-start tw:gap-4 tw:overflow-hidden tw:rounded-[20px] tw:p-6 tw:max-[640px]:min-h-[420px] tw:max-[640px]:p-2.5">
            <div class="device tw:flex tw:max-h-[1100px] tw:w-full tw:flex-col tw:overflow-hidden tw:rounded-[14px] tw:bg-white tw:shadow-xl tw:transition-[width] tw:duration-300" id="device" data-device="desktop">
              <div class="device-bar"><i></i><i></i><i></i><span class="url" id="deviceUrl">nusantara.id</span></div>
              <div class="device-screen"><div class="mk" id="mockup"></div></div>
            </div>
            <aside class="canvas-inspector tw:sticky tw:top-3 tw:grid tw:max-h-[calc(100vh-150px)] tw:content-start tw:gap-3 tw:overflow-auto tw:rounded-[18px] tw:border tw:border-solid tw:border-[#e3e2ed] tw:bg-white tw:p-[18px] tw:shadow-[0_14px_34px_rgba(24,22,48,.10)]" id="canvasInspector" hidden aria-label="Properti elemen terpilih">
              <div class="canvas-inspector-head tw:flex tw:items-center tw:justify-between tw:gap-2 tw:border-b tw:border-solid tw:border-[#eeedf4] tw:pb-3.5"><div class="canvas-inspector-title tw:flex tw:min-w-0 tw:items-center tw:gap-[11px]"><span class="canvas-inspector-icon tw:grid tw:size-[38px] tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[var(--brand-soft)] tw:text-[var(--brand)]">✦</span><div class="tw:grid tw:min-w-0 tw:gap-[3px]"><small class="tw:text-[10px] tw:font-extrabold tw:tracking-[.12em] tw:text-[var(--brand)]">PROPERTI</small><strong class="tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-sm" id="canvasSelectedLabel">Pilih elemen</strong></div></div><button class="tw:inline-grid tw:size-[38px] tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:[&_svg]:size-[18px]" id="clearCanvasSelectionBtn" type="button" aria-label="Lepas pilihan">×</button></div>
              <p class="canvas-inspector-help tw:m-0 tw:text-xs tw:leading-[1.55] tw:text-[var(--muted)]">Pilih elemen pada pratinjau untuk mengubah tampilannya.</p>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[#eeedf4] tw:bg-[#fcfcfe] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[#292736]">Konten</h4><label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Teks</span><textarea class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="canvasTextInput" rows="3" placeholder="Pilih elemen teks"></textarea></label></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[#eeedf4] tw:bg-[#fcfcfe] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[#292736]">Warna</h4><div class="canvas-inspector-colors tw:grid tw:grid-cols-2 tw:gap-2.5"><label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Warna teks</span><input id="canvasTextColorInput" type="color" value="#222222"></label><label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Warna latar</span><input id="canvasFillColorInput" type="color" value="#ffffff"></label></div></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[#eeedf4] tw:bg-[#fcfcfe] tw:p-[13px]" id="canvasImageSourceField" hidden><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[#292736]">Gambar</h4><label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>URL gambar</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="canvasImageSourceInput" type="url" placeholder="https://…"></label><label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Unggah file</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)] canvas-file-input" id="canvasImageFileInput" type="file" accept="image/png,image/jpeg,image/webp"></label><small class="muted">PNG, JPG, WebP · maksimal 4 MB</small></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[#eeedf4] tw:bg-[#fcfcfe] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[#292736]">CSS</h4><label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Gaya elemen</span><textarea class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)] code-input" id="canvasCssInput" rows="5" spellcheck="false" placeholder="padding: 16px; border-radius: 12px;"></textarea></label></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[#eeedf4] tw:bg-[#fcfcfe] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[#292736]">HTML</h4><label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Struktur elemen</span><textarea class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)] code-input" id="canvasHtmlInput" rows="7" spellcheck="false" placeholder="Pilih elemen pada mockup"></textarea></label><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="applyCanvasHtmlBtn" type="button">Terapkan perubahan</button></section>
              <p class="canvas-inspector-foot tw:m-0 tw:pt-1 tw:text-xs tw:leading-[1.55] tw:text-[var(--muted)]">Seret teks, gambar, atau kartu langsung pada pratinjau.</p>
            </aside>
          </div>
        </div>
        </div>
      </section>

      <!-- ============ PROJECTS ============ -->
      <section class="view" id="view-projects">
        <div class="proj-toolbar tw:mb-[18px] tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3">
          <div class="input-group tw:w-full tw:max-w-[320px]"><i data-icon="search"></i><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="projSearch" placeholder="Cari proyek…"></div>
          <div class="tw:flex tw:gap-2.5">
            <select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)] tw:w-auto" id="projFilter"><option value="">Semua jenis</option></select>
            <a href="#generator" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" id="newProjBtn"><i data-icon="plus"></i>Proyek Baru</a>
          </div>
        </div>
        <section class="card tw:mb-[18px] tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-[22px]" id="draftProjectCard" hidden>
          <div class="card-head tw:mb-2.5 tw:flex tw:items-center tw:justify-between tw:gap-2.5"><h3>Draft belum disimpan</h3><span class="tag">Draft</span></div>
          <div id="draftProjectList"></div>
        </section>
        <div class="proj-grid tw:grid tw:grid-cols-[repeat(auto-fill,minmax(250px,1fr))] tw:gap-4" id="projGrid"></div>
      </section>

      <!-- ============ SETTINGS ============ -->
      <section class="view" id="view-settings">
        <div class="tw:mb-6 tw:max-w-3xl"><span class="tw:text-[11px] tw:font-extrabold tw:uppercase tw:tracking-[.12em] tw:text-[var(--brand)]">AKUN &amp; PREFERENSI</span><h2 class="tw:mb-1 tw:mt-1 tw:text-2xl tw:font-bold tw:tracking-tight">Pengaturan akun</h2><p class="tw:text-sm tw:text-[var(--muted)]">Kelola informasi profil, keamanan, dan cara kerja UIGenesis.</p></div>
        <div class="settings tw:grid tw:w-full tw:max-w-5xl tw:grid-cols-2 tw:gap-4">
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-5 tw:shadow-sm">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--line)] tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[#f3f1fa] tw:text-[var(--brand)]"><i data-icon="user"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:text-base tw:font-bold">Profil</h3><p class="tw:text-[13px] tw:text-[var(--muted)]">Informasi yang digunakan untuk akun Anda.</p></div></div>
            <form id="profileForm" class="tw:grid tw:gap-4">
              <label class="tw:grid tw:gap-1.5 tw:min-w-0"><span>Nama lengkap</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="setName" required></label>
              <label class="tw:grid tw:gap-1.5 tw:min-w-0"><span>Email</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="setEmail" type="email" disabled></label>
              <div class="tw:grid tw:grid-cols-[1fr_auto] tw:items-center tw:gap-x-3 tw:gap-y-1 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:p-3"><span class="tw:text-xs tw:text-[var(--muted)]">Paket saat ini</span><strong id="setPlanBadge" class="tw:col-start-2 tw:row-span-2 tw:row-start-1 tw:rounded-full tw:bg-[#f3f1fa] tw:px-3 tw:py-1 tw:text-xs tw:text-[var(--brand)]">Free</strong><small id="setPlanHint" class="tw:text-xs tw:text-[var(--muted)]">5 mockup gratis</small></div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" type="submit">Simpan Perubahan</button>
            </form>
          </div>
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-5 tw:shadow-sm">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--line)] tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[#f3f1fa] tw:text-[var(--brand)]"><i data-icon="desktop"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:text-base tw:font-bold">Preferensi pratinjau</h3><p class="tw:text-[13px] tw:text-[var(--muted)]">Tentukan ukuran awal mockup saat dibuka.</p></div></div>
            <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Perangkat default</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="settingsDefaultDevice"><option value="desktop">Desktop</option><option value="tablet">Tablet</option><option value="mobile">Mobile</option></select></label>
            <p class="tw:-mt-1 tw:text-xs tw:leading-relaxed tw:text-[var(--muted)]">Anda tetap bisa mengganti ukuran perangkat dari toolbar pratinjau.</p>
          </div>
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-5 tw:shadow-sm">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--line)] tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[#f3f1fa] tw:text-[var(--brand)]"><i data-icon="lock"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:text-base tw:font-bold">Keamanan</h3><p class="tw:text-[13px] tw:text-[var(--muted)]">Jaga akses ke akun UIGenesis Anda.</p></div></div>
            <div class="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--line)] tw:py-3"><div class="tw:grid tw:gap-1"><strong class="tw:text-[13px]">Kata sandi</strong><small class="tw:text-xs tw:text-[var(--muted)]">Atur ulang melalui email akun.</small></div><a class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" href="{{ route('password.request') }}">Atur ulang</a></div>
            <div class="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:py-3"><div class="tw:grid tw:gap-1"><strong class="tw:text-[13px]">Sesi akun</strong><small class="tw:text-xs tw:text-[var(--muted)]">Keluar dari sesi yang sedang digunakan.</small></div><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px]" id="settingsLogoutBtn" type="button">Keluar</button></div>
          </div>
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-5 tw:shadow-sm">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--line)] tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[#f3f1fa] tw:text-[var(--brand)]"><i data-icon="folder"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:text-base tw:font-bold">Data &amp; penyimpanan</h3><p class="tw:text-[13px] tw:text-[var(--muted)]">Unduh salinan proyek atau hapus data proyek Anda.</p></div></div>
            <div class="tw:grid tw:grid-cols-2 tw:gap-3"><div class="tw:flex tw:items-center tw:justify-between tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:p-3"><span class="tw:text-xs tw:text-[var(--muted)]">Proyek tersimpan</span><strong id="settingsProjectCount" class="tw:text-lg">0</strong></div><div class="tw:flex tw:items-center tw:justify-between tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:p-3"><span class="tw:text-xs tw:text-[var(--muted)]">Draft</span><strong id="settingsDraftCount" class="tw:text-lg">0</strong></div></div>
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:w-full" id="exportDataBtn"><i data-icon="download"></i>Unduh data proyek (JSON)</button>
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[#ffd6d2] tw:bg-[#fff1f0] tw:text-[var(--bad)] hover:tw:bg-[#ffe4e1] tw:w-full" id="resetBtn"><i data-icon="trash"></i>Hapus semua proyek</button>
            <p class="tw:-mt-1 tw:text-xs tw:leading-relaxed tw:text-[var(--muted)]">Penghapusan proyek tidak menghapus akun atau draft yang belum disimpan.</p>
          </div>
        </div>
      </section>
    </main>
  </div>
</div>

<div class="modal-backdrop" id="logoutConfirmModal" role="dialog" aria-modal="true" aria-labelledby="logoutConfirmTitle" aria-describedby="logoutConfirmDescription">
  <div class="modal" style="width:min(420px,100%)">
    <div class="modal-head"><h3 id="logoutConfirmTitle">Konfirmasi Keluar</h3><button class="tw:inline-grid tw:size-[38px] tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:[&_svg]:size-[18px]" type="button" data-close aria-label="Tutup konfirmasi"><i data-icon="x"></i></button></div>
    <p class="muted" id="logoutConfirmDescription" style="margin:0 0 22px">Anda akan keluar dari akun UIGenesis. Apakah Anda yakin ingin melanjutkan?</p>
    <form method="POST" action="{{ route('logout') }}" class="modal-foot">
      @csrf
      <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe]" id="cancelLogoutBtn" type="button" data-close>Batal</button>
      <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[#ffd6d2] tw:bg-[#fff1f0] tw:text-[var(--bad)] hover:tw:bg-[#ffe4e1]" type="submit"><i data-icon="logout"></i>Ya, keluar</button>
    </form>
  </div>
</div>

<div class="modal-backdrop" id="exportModal" role="dialog" aria-modal="true" aria-labelledby="exportTitle">
  <div class="modal" style="width:min(760px,100%)">
    <div class="modal-head"><h3 id="exportTitle">Ekspor Kode</h3><button class="tw:inline-grid tw:size-[38px] tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:[&_svg]:size-[18px]" type="button" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <p class="muted" style="margin:0 0 18px">Pilih format proyek untuk mengunduh ZIP dan melanjutkan pengembangan di editor kode.</p>
    <div class="export-framework-grid" id="exportFrameworkOptions">
      <article class="export-framework-card"><strong>HTML + CSS</strong><p class="muted">Situs statis tanpa dependency.</p><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" type="button" data-framework="html">Unduh ZIP</button></article>
      <article class="export-framework-card"><strong>React + Vite</strong><p class="muted">Jalankan dengan npm install dan npm run dev.</p><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" type="button" data-framework="react">Unduh ZIP</button></article>
      <article class="export-framework-card"><strong>Next.js</strong><p class="muted">Struktur App Router siap dikembangkan.</p><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" type="button" data-framework="next">Unduh ZIP</button></article>
      <article class="export-framework-card"><strong>Laravel + Blade</strong><p class="muted">Paket view Blade, route, dan aset.</p><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" type="button" data-framework="laravel">Unduh ZIP</button></article>
    </div>
    <p class="muted" style="margin:16px 0 0">Untuk GitHub, ekstrak ZIP di VS Code lalu push ke repository Anda.</p>
  </div>
</div>

<!-- ============ CODE MODAL ============ -->
<div class="modal-backdrop" id="codeModal" role="dialog" aria-modal="true" aria-labelledby="codeTitle">
  <div class="modal">
    <div class="modal-head"><h3 id="codeTitle">Kode Palet Warna</h3><button class="tw:inline-grid tw:size-[38px] tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:[&_svg]:size-[18px]" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <div class="seg" id="codeSeg">
      <button data-fmt="css" class="active">CSS Variables</button>
      <button data-fmt="tailwind">Tailwind</button>
      <button data-fmt="json">JSON</button>
    </div>
    <div class="code-box" id="codeBox"></div>
    <div class="modal-foot"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe]" data-close>Tutup</button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" id="copyCodeBtn"><i data-icon="copy"></i>Salin Kode</button></div>
  </div>
</div>

<!-- ============ SAVE MODAL ============ -->
<div class="modal-backdrop" id="saveModal" role="dialog" aria-modal="true" aria-labelledby="saveTitle">
  <div class="modal" style="width:min(440px,100%)">
    <div class="modal-head"><h3 id="saveTitle">Simpan Proyek</h3><button class="tw:inline-grid tw:size-[38px] tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:[&_svg]:size-[18px]" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <form id="saveForm" style="display:grid;gap:16px">
      <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--ink-2)]"><span>Nama proyek</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-3.5 tw:py-[11px] tw:outline-none tw:transition focus:tw:border-[var(--brand)] focus:tw:ring-4 focus:tw:ring-[rgba(109,74,255,.14)]" id="saveName" required maxlength="60"></label>
      <label style="display:flex;gap:8px;align-items:center;font-size:14px" id="saveAsNewWrap"><input type="checkbox" id="saveAsNew"> Simpan sebagai proyek baru</label>
      <div class="modal-foot"><button type="button" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe]" data-close>Batal</button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" type="submit"><i data-icon="save"></i>Simpan</button></div>
    </form>
  </div>
</div>

<div class="modal-backdrop" id="upgradeModal" role="dialog" aria-modal="true" aria-labelledby="upgradeTitle">
  <div class="modal" style="width:min(760px,100%)">
    <div class="modal-head"><h3 id="upgradeTitle">Paket Pro UIGenesis</h3><button class="tw:inline-grid tw:size-[38px] tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:[&_svg]:size-[18px]" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px;margin-top:12px">
      <section style="border:1px solid var(--line);border-radius:16px;padding:20px;display:flex;flex-direction:column">
        <h4 style="margin:0 0 6px">Pro</h4>
        <p style="font-size:26px;font-weight:800;margin:4px 0 14px">Rp49.000 <span class="muted" style="font-size:14px;font-weight:500">/ bulan</span></p>
        <ul class="muted" style="margin:0 0 20px;padding-left:20px;line-height:1.8">
          <li>Mockup tanpa batas</li>
          <li>Akses ke semua 5 template website</li>
          <li>Ekspor HTML tanpa batas</li>
          <li>Simpan proyek dan palet warna</li>
        </ul>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" type="button" data-buy-plan="Pro" style="margin-top:auto">Pilih Pro</button>
      </section>
      <section style="border:1px solid var(--line);border-radius:16px;padding:20px;display:flex;flex-direction:column">
        <h4 style="margin:0 0 6px">Studio <span class="muted" style="font-size:12px;font-weight:500">(rancangan)</span></h4>
        <p style="font-size:26px;font-weight:800;margin:4px 0 14px">Rp149.000 <span class="muted" style="font-size:14px;font-weight:500">/ bulan</span></p>
        <ul class="muted" style="margin:0 0 20px;padding-left:20px;line-height:1.8">
          <li>Semua fitur Pro</li>
          <li>Ruang kerja bersama untuk tim</li>
          <li>Berbagi dan kolaborasi pada proyek</li>
        </ul>
        <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]" type="button" data-buy-plan="Studio" style="margin-top:auto">Pilih Studio</button>
      </section>
    </div>
    <p class="muted" id="planPurchaseNotice" role="status" hidden style="margin:16px 0 0">Pembelian belum tersedia. Pembayaran belum terhubung ke aplikasi.</p>
    <div class="modal-foot"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe]" data-close>Tutup</button></div>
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
<script src="{{ asset('assets/js/app.js') }}"></script>
<script src="{{ asset('assets/js/mockups.js') }}?v={{ filemtime(public_path('assets/js/mockups.js')) }}"></script>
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
