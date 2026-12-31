{{-- Menampilkan workspace dan dashboard pengguna. --}}<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <meta name="theme-color" content="#F8FAFC">
  <title>Dashboard — UIGenesis</title>
  <meta name="description" content="Dashboard UIGenesis: atur palet warna dan hasilkan mockup UI website.">
  <link rel="icon" type="image/svg+xml" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link id="mockFont" rel="stylesheet" href="">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/editor-targets.css') }}?v={{ filemtime(public_path('assets/css/editor-targets.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/creation-flow.css') }}?v={{ filemtime(public_path('assets/css/creation-flow.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/palette-system.css') }}?v={{ filemtime(public_path('assets/css/palette-system.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/editor-history.css') }}?v={{ filemtime(public_path('assets/css/editor-history.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/editor-responsive.css') }}?v={{ filemtime(public_path('assets/css/editor-responsive.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/subscription-ui.css') }}?v={{ filemtime(public_path('assets/css/subscription-ui.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/editor-workspace.css') }}?v={{ filemtime(public_path('assets/css/editor-workspace.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/design-preview.css') }}?v={{ filemtime(public_path('assets/css/design-preview.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/mobile-ux.css') }}?v={{ filemtime(public_path('assets/css/mobile-ux.css')) }}">
</head>
<body class="app-theme">
@include('partials.uigenesis-mark')

<div class="app tw:grid tw:min-h-screen tw:grid-cols-[250px_minmax(0,1fr)] tw:bg-transparent tw:transition-[grid-template-columns] tw:duration-[240ms] max-[960px]:tw:grid-cols-1">
  <!-- ============ SIDEBAR ============ -->
  <aside aria-label="Navigasi dashboard" class="sidebar tw:sticky tw:top-0 tw:flex tw:h-screen tw:min-w-0 tw:flex-col tw:gap-[26px] tw:overflow-hidden tw:border-r tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-4 tw:py-[22px] tw:text-[var(--text-primary)] tw:backdrop-blur-[18px]" id="sidebar">
    <div class="tw:flex tw:items-center tw:justify-between tw:gap-2">
      <a href="{{ route('home') }}" class="tw:flex tw:min-w-0 tw:items-center tw:gap-2.5 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-xl tw:font-semibold tw:tracking-[-.02em] tw:text-[var(--text-primary)]" aria-label="UIGenesis, beranda"><svg class="tw:size-9 tw:flex-none tw:drop-shadow-none" viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg><span>UIGenesis</span></a>
    </div>

    <button type="button" id="closeDrawer" class="drawer-close" aria-label="Tutup menu">Tutup menu <span aria-hidden="true">×</span></button>
    <button type="button" class="workspace-primary workspace-sidebar-new" data-workspace-new><i data-icon="plus"></i> Buat Desain</button>
    <div>
      <div class="side-label tw:mb-2 tw:px-3 tw:text-[11px] tw:font-extrabold tw:uppercase tw:tracking-[.14em] tw:text-[var(--text-secondary)]">Menu</div>
      <nav class="side-nav tw:grid tw:gap-1" id="sideNav">
        <a href="#overview" data-view="overview" class="active tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:border tw:border-solid tw:border-transparent tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-[var(--text-secondary)] tw:transition hover:tw:bg-[var(--surface)] hover:tw:text-[var(--text-primary)] tw:[&.active]:border-[var(--primary)] tw:[&.active]:bg-[var(--surface)] tw:[&.active]:text-[var(--text-primary)] tw:[&.active]:shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_10px_24px_-14px_rgba(214,51,106,.9)] tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80 tw:[&.active_svg]:text-[var(--primary)] tw:[&.active_svg]:opacity-100"><i data-icon="home"></i>Ringkasan</a>
        <a href="#projects" data-view="projects" class="tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:border tw:border-solid tw:border-transparent tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-[var(--text-secondary)] tw:transition hover:tw:bg-[var(--surface)] hover:tw:text-[var(--text-primary)] tw:[&.active]:border-[var(--primary)] tw:[&.active]:bg-[var(--surface)] tw:[&.active]:text-[var(--text-primary)] tw:[&.active]:shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_10px_24px_-14px_rgba(214,51,106,.9)] tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80 tw:[&.active_svg]:text-[var(--primary)] tw:[&.active_svg]:opacity-100"><i data-icon="folder"></i>Proyek Saya<span class="count tw:ml-auto tw:rounded-full tw:bg-[var(--surface)] tw:px-2 tw:py-0.5 tw:text-[11px] tw:text-[var(--text-primary)]" id="projCount">{{ count($projects) }}</span></a>
        <a href="#settings" data-view="settings" class="tw:flex tw:items-center tw:gap-3 tw:rounded-[11px] tw:border tw:border-solid tw:border-transparent tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-[var(--text-secondary)] tw:transition hover:tw:bg-[var(--surface)] hover:tw:text-[var(--text-primary)] tw:[&.active]:border-[var(--primary)] tw:[&.active]:bg-[var(--surface)] tw:[&.active]:text-[var(--text-primary)] tw:[&.active]:shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_10px_24px_-14px_rgba(214,51,106,.9)] tw:[&_svg]:size-[19px] tw:[&_svg]:opacity-80 tw:[&.active_svg]:text-[var(--primary)] tw:[&.active_svg]:opacity-100"><i data-icon="gear"></i>Pengaturan</a>
      </nav>
    </div>

    <div class="tw:mt-auto tw:grid tw:w-full tw:min-w-0 tw:box-border tw:gap-3">
    <div class="side-promo subscription-sidebar">
      @if($simulatedSubscription)
        @php
          $start = \Illuminate\Support\Carbon::parse($simulatedSubscriptionSummary['starts_at']);
          $end = \Illuminate\Support\Carbon::parse($simulatedSubscriptionSummary['ends_at']);
          $remainingPercent = max(0, min(100, 100 * ($end->timestamp - now()->timestamp) / max(1, $end->timestamp - $start->timestamp)));
        @endphp
        <div class="subscription-sidebar-heading"><strong>Pro</strong><span class="subscription-active">Aktif</span></div>
        <p class="subscription-sidebar-days">Sisa {{ $simulatedSubscriptionSummary['remaining_days'] }} hari</p>
        <progress class="subscription-period" max="100" value="{{ $remainingPercent }}" aria-label="Sisa masa aktif langganan"></progress>
        <p>Berakhir {{ $end->locale('id')->translatedFormat('j F Y') }}</p>
      @else
        <div class="subscription-sidebar-heading"><strong>{{ $usage['plan'] === 'free' ? 'Gratis' : ucfirst($usage['plan']) }}</strong></div>
        @if($expiredSubscription)
          <p>Masa aktif Pro {{ $expiredSubscriptionSource === 'sandbox' ? 'Sandbox' : 'simulasi lokal' }} telah berakhir.</p>
        @endif
      @endif
      <p id="sidebarQuotaText">
        @if($usage['limit'] === null)
          Kuota AI tanpa batas
        @else
          Kuota AI tersisa {{ max(0, $usage['limit'] - $usage['used']) }} dari {{ $usage['limit'] }}
        @endif
      </p>
      @if($usage['limit'] !== null)
        <progress class="subscription-period" id="sidebarQuotaProgress" max="{{ $usage['limit'] }}" value="{{ max(0, $usage['limit'] - $usage['used']) }}" aria-label="Kuota AI tersisa"></progress>
      @endif
      @if($simulatedSubscription)
        <a class="subscription-sidebar-action" href="{{ route('subscription.manage') }}">Lihat Langganan</a>
        <button class="subscription-sidebar-plans" id="sidebarUpgradeBtn" type="button" aria-haspopup="dialog" aria-controls="upgradeModal">Pilihan paket</button>
      @else
        <button class="subscription-sidebar-action" id="sidebarUpgradeBtn" type="button" aria-haspopup="dialog" aria-controls="upgradeModal">Lihat Paket</button>
        <a class="subscription-sidebar-plans" href="{{ route('subscription.manage') }}">Lihat Langganan</a>
      @endif
    </div>

    <details class="side-user tw:relative tw:w-full tw:min-w-0 tw:box-border tw:rounded-[14px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-2.5 tw:shadow-sm">
      <summary class="tw:flex tw:w-full tw:min-w-0 tw:cursor-pointer tw:list-none tw:items-center tw:gap-2.5 tw:rounded-lg tw:outline-none focus-visible:tw:ring-2 focus-visible:tw:ring-[var(--primary)]">
        <div class="avatar tw:grid tw:size-[38px] tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[var(--primary)] tw:font-extrabold tw:text-[var(--text-primary)] tw:shadow-sm" id="userAvatar">D</div>
        <div class="who tw:min-w-0 tw:flex-1"><b class="tw:block tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-sm tw:text-[var(--text-primary)]" id="userName">{{ $user['name'] }}</b><span class="tw:block tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-xs tw:text-[var(--text-secondary)]" id="userEmail">{{ $user['email'] }}</span></div>
        <span class="tw:ml-auto tw:shrink-0 tw:text-[var(--text-secondary)]" aria-hidden="true">⌃</span>
      </summary>
      <div class="tw:absolute tw:bottom-full tw:left-0 tw:right-0 tw:z-30 tw:mb-2 tw:rounded-xl tw:border tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-1.5 tw:shadow-xl">
        <button class="tw:flex tw:w-full tw:cursor-pointer tw:items-center tw:gap-2 tw:rounded-lg tw:border-0 tw:bg-transparent tw:px-3 tw:py-2.5 tw:text-left tw:text-sm tw:font-semibold tw:text-[var(--text-secondary)] hover:tw:bg-[var(--surface)] hover:tw:text-[var(--text-primary)]" id="logoutIcon" type="button" title="Keluar akun" aria-label="Keluar akun" aria-haspopup="dialog" aria-controls="logoutConfirmModal"><i data-icon="logout" class="tw:size-4"></i>Keluar akun</button>
      </div>
    </details>
    </div>
  </aside>
  <div class="overlay" id="overlay" aria-hidden="true"></div>

  <!-- ============ MAIN ============ -->
  <div class="main tw:flex tw:min-w-0 tw:flex-col tw:bg-transparent">
    <header class="topbar tw:sticky tw:top-0 tw:z-20 tw:flex tw:items-center tw:justify-between tw:gap-4 tw:border-b tw:border-solid tw:border-[var(--border)] tw:bg-[rgba(27,2,14,.55)] tw:px-7 tw:py-4 tw:backdrop-blur-[18px] tw:max-[640px]:px-4 tw:max-[640px]:py-3">
      <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
        <button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:[&_svg]:size-[18px] menu-btn" id="menuBtn" aria-label="Sembunyikan sidebar" aria-controls="sidebar" aria-expanded="true" hidden><i data-icon="menu"></i></button>
        <div class="tw:min-w-0">
          <h1 class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-xl tw:font-semibold tw:tracking-[-.02em] tw:text-[var(--text-primary)]" id="viewTitle" tabindex="-1">Ringkasan</h1>
          <p class="tw:text-[13px] tw:text-[var(--text-secondary)]" id="viewSub">Pantau aktivitas desain Anda.</p>
        </div>
      </div>
    </header>

    <main class="content tw:min-w-0 tw:bg-transparent tw:p-4 tw:md:p-7">
      <!-- ============ OVERVIEW ============ -->
      <section class="view active" id="view-overview">
        @include('partials.workspace-overview')
      </section>

      <!-- ============ GENERATOR ============ -->
      <section class="view" id="view-generator">
        <div class="flow-steps tw:mb-5 tw:flex tw:items-center tw:gap-2.5 tw:overflow-x-auto tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-[18px] tw:py-3.5 tw:shadow-sm" id="flowSteps" aria-label="Alur pembuatan mockup">
          <span data-flow="form" class="active tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--text-secondary)] tw:[&.active]:text-[var(--text-primary)] tw:[&.done]:text-[var(--text-primary)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-secondary)] tw:[.active>&]:border-transparent tw:[.active>&]:bg-[var(--primary)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[var(--primary)] tw:[.done>&]:text-white">1</b> Kebutuhan</span><i></i>
          <span data-flow="palette" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--text-secondary)] tw:[&.active]:text-[var(--text-primary)] tw:[&.done]:text-[var(--text-primary)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-secondary)] tw:[.active>&]:border-transparent tw:[.active>&]:bg-[var(--primary)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[var(--primary)] tw:[.done>&]:text-white">2</b> Pilih palet</span><i></i>
          <span data-flow="design" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--text-secondary)] tw:[&.active]:text-[var(--text-primary)] tw:[&.done]:text-[var(--text-primary)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-secondary)] tw:[.active>&]:border-transparent tw:[.active>&]:bg-[var(--primary)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[var(--primary)] tw:[.done>&]:text-white">3</b> Ringkasan</span><i></i>
          <span data-flow="mockup" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--text-secondary)] tw:[&.active]:text-[var(--text-primary)] tw:[&.done]:text-[var(--text-primary)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-secondary)] tw:[.active>&]:border-transparent tw:[.active>&]:bg-[var(--primary)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[var(--primary)] tw:[.done>&]:text-white">4</b> Mockup</span><i></i>
          <span data-flow="edit" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--text-secondary)] tw:[&.active]:text-[var(--text-primary)] tw:[&.done]:text-[var(--text-primary)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-secondary)] tw:[.active>&]:border-transparent tw:[.active>&]:bg-[var(--primary)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[var(--primary)] tw:[.done>&]:text-white">5</b> Edit</span><i></i>
          <span data-flow="finished" class="tw:inline-flex tw:flex-none tw:items-center tw:gap-[7px] tw:text-xs tw:font-bold tw:text-[var(--text-secondary)] tw:[&.active]:text-[var(--text-primary)] tw:[&.done]:text-[var(--text-primary)]"><b class="tw:grid tw:size-[25px] tw:place-items-center tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-secondary)] tw:[.active>&]:border-transparent tw:[.active>&]:bg-[var(--primary)] tw:[.active>&]:text-white tw:[.done>&]:border-transparent tw:[.done>&]:bg-[var(--primary)] tw:[.done>&]:text-white">6</b> Simpan</span>
        </div>
        <p class="muted tw:text-[var(--text-secondary)]" id="mockupQuota" data-used="{{ $usage['used'] }}" data-limit="{{ $usage['limit'] }}" data-plan="{{ $usage['plan'] }}" hidden>Kuota AI {{ $usage['remaining'] }}/{{ $usage['limit'] }}</p>
        <p id="draftSaveStatus" class="tw:mb-3 tw:text-xs tw:text-[var(--text-secondary)] data-[state=saving]:text-amber-300 data-[state=saved]:text-emerald-300 data-[state=error]:text-red-300" hidden role="status" aria-live="polite"></p>
        <button id="draftReviewBtn" type="button" class="workspace-text-action" hidden>Review konflik</button>
        <dialog id="draftConflictDialog" class="workspace-dialog" aria-labelledby="draftConflictTitle">
          <h3 id="draftConflictTitle">Review konflik penyimpanan</h3>
          <p id="draftConflictDescription"></p>
          <pre id="draftConflictPreview" style="max-height: 180px; overflow: auto; white-space: pre-wrap; font-size: 13px; padding: 12px; background: var(--background); border-radius: 10px"></pre>
          <details><summary>Detail data server</summary><pre id="draftConflictDetails" style="max-height: 160px; overflow: auto; white-space: pre-wrap; font-size: 11px"></pre></details>
          <div class="workspace-dialog-options">
            <button type="button" id="draftUseServer">Gunakan versi server</button>
            <button type="button" id="draftKeepCopy">Simpan salinan lokal</button>
            <button type="button" id="draftConflictClose">Tutup</button>
          </div>
        </dialog>
        <div class="gen stage-form tw:grid tw:grid-cols-[340px_minmax(0,1fr)] tw:items-start tw:gap-5" id="generatorFlow">
          <div class="gen-panel tw:sticky tw:top-[92px] tw:grid tw:max-h-[calc(100vh-112px)] tw:gap-4 tw:overflow-y-auto tw:pr-1">
            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)] tw:[&::before]:hidden tw:[&::after]:hidden" id="methodSection">
              <div class="method-intro"><span class="method-eyebrow tw:text-[11px] tw:font-extrabold tw:tracking-[.14em] tw:text-[var(--primary)]!">MULAI PROYEK</span><h4>Pilih cara membuat desain</h4><p class="muted tw:text-[var(--text-secondary)]">Pilih template atau buat desain dengan AI.</p></div>
              <div class="creation-method-grid tw:grid tw:gap-4 tw:[grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
                <button class="creation-method-card method-template-card group tw:flex! tw:flex-col! tw:overflow-hidden tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)]! tw:[background-image:none]! tw:p-0! tw:text-left tw:text-[var(--text-primary)]! tw:cursor-pointer tw:backdrop-blur-[10px] tw:shadow-sm tw:transition tw:duration-200 tw:[&::before]:hidden tw:[&::after]:hidden hover:tw:-translate-y-1 hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)]! hover:tw:shadow-sm" type="button" data-generation-mode="template">
                  <span class="tw:relative tw:block tw:border-b tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-4 tw:pb-3 tw:pt-5"><svg class="tw:block tw:h-auto tw:w-full" viewBox="0 0 320 180" aria-hidden="true" focusable="false">
              <!-- kiri: landing -->
              <g>
                <rect x="16" y="38" width="88" height="118" rx="9" fill="#4f46e5" fill-opacity=".07" stroke="#4f46e5" stroke-opacity=".2"/>
                <rect x="25" y="47" width="30" height="5" rx="2.5" fill="#4f46e5" fill-opacity=".55"/>
                <rect x="25" y="59" width="70" height="38" rx="6" fill="url(#ugRose)" fill-opacity=".75"/>
                <rect x="25" y="104" width="56" height="4" rx="2" fill="#4f46e5" fill-opacity=".4"/>
                <rect x="25" y="113" width="40" height="4" rx="2" fill="#4f46e5" fill-opacity=".25"/>
                <rect x="25" y="125" width="32" height="23" rx="5" fill="#4f46e5" fill-opacity=".14"/>
                <rect x="63" y="125" width="32" height="23" rx="5" fill="#4f46e5" fill-opacity=".14"/>
              </g>
              <!-- tengah: terpilih -->
              <g class="tw:transition-transform tw:duration-300 tw:[transform-box:fill-box] group-hover:tw:-translate-y-1">
                <rect x="112" y="22" width="96" height="134" rx="10" fill="#4f46e5" fill-opacity=".16" stroke="#a5b4fc" stroke-opacity=".9" stroke-width="1.4"/>
                <rect x="122" y="32" width="30" height="5" rx="2.5" fill="#4f46e5"/>
                <rect x="122" y="46" width="52" height="7" rx="3.5" fill="#4f46e5" fill-opacity=".9"/>
                <rect x="122" y="58" width="40" height="7" rx="3.5" fill="#4f46e5" fill-opacity=".9"/>
                <rect x="122" y="72" width="62" height="4" rx="2" fill="#4f46e5" fill-opacity=".45"/>
                <rect x="122" y="80" width="48" height="4" rx="2" fill="#4f46e5" fill-opacity=".3"/>
                <rect x="122" y="92" width="34" height="13" rx="6.5" fill="#4f46e5"/>
                <rect x="122" y="113" width="26" height="33" rx="5" fill="#4f46e5" fill-opacity=".2"/>
                <rect x="153" y="113" width="26" height="33" rx="5" fill="#4f46e5" fill-opacity=".2"/>
                <rect x="184" y="113" width="16" height="33" rx="5" fill="#4f46e5" fill-opacity=".2"/>
                <path d="M186 98v17l4.2-3.6 3.2 6.2 3-1.5-3.1-6.1 5.6-.4Z" fill="#4f46e5" stroke="#3730a3" stroke-width="1.2" stroke-linejoin="round"/>
              </g>
              <!-- kanan: dashboard -->
              <g>
                <rect x="216" y="38" width="88" height="118" rx="9" fill="#4f46e5" fill-opacity=".07" stroke="#4f46e5" stroke-opacity=".2"/>
                <rect x="224" y="46" width="16" height="102" rx="5" fill="#4f46e5" fill-opacity=".14"/>
                <rect x="247" y="48" width="48" height="6" rx="3" fill="#4f46e5" fill-opacity=".5"/>
                <rect x="247" y="62" width="22" height="20" rx="5" fill="#4f46e5" fill-opacity=".16"/>
                <rect x="273" y="62" width="22" height="20" rx="5" fill="#4f46e5" fill-opacity=".16"/>
                <rect x="247" y="122" width="8" height="26" rx="2" fill="#a5b4fc" fill-opacity=".8"/>
                <rect x="259" y="108" width="8" height="40" rx="2" fill="#4f46e5" fill-opacity=".9"/>
                <rect x="271" y="116" width="8" height="32" rx="2" fill="#a5b4fc" fill-opacity=".8"/>
                <rect x="283" y="96" width="8" height="52" rx="2" fill="#4f46e5" fill-opacity=".9"/>
              </g>
              <!-- palet -->
              <g><circle cx="140" cy="170" r="3.6" fill="#a5b4fc"/><circle cx="153" cy="170" r="3.6" fill="#4f46e5"/><circle cx="166" cy="170" r="3.6" fill="#4338ca"/><circle cx="179" cy="170" r="3.6" fill="#3730a3" stroke="#4f46e5" stroke-opacity=".4" stroke-width=".8"/></g>
            </svg><span class="tw:absolute tw:left-3 tw:top-3 tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--primary-soft)] tw:px-2.5 tw:py-1 tw:text-[11px] tw:font-bold tw:tracking-wide tw:text-[var(--primary)]">Template siap pakai</span></span>
                  <span class="tw:flex tw:flex-col tw:gap-2 tw:p-5"><b class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-lg tw:font-bold tw:text-[var(--text-primary)]">Pilih template</b><span class="tw:text-sm tw:leading-relaxed tw:text-[var(--text-secondary)]">Mulai dari desain yang sudah tertata, lalu sesuaikan warnanya.</span><span class="tw:mt-1 tw:flex tw:items-center tw:justify-between tw:text-sm tw:font-bold tw:text-[var(--primary)]"><span>Jelajahi template</span><span class="tw:grid tw:size-8 tw:place-items-center tw:rounded-full tw:bg-[var(--primary)] tw:text-[var(--text-primary)] tw:shadow-sm tw:transition group-hover:tw:translate-x-1" aria-hidden="true">→</span></span></span>
                </button>
                <button class="creation-method-card method-ai-card group tw:flex! tw:flex-col! tw:overflow-hidden tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)]! tw:[background-image:none]! tw:p-0! tw:text-left tw:text-[var(--text-primary)]! tw:cursor-pointer tw:backdrop-blur-[10px] tw:shadow-sm tw:transition tw:duration-200 tw:[&::before]:hidden tw:[&::after]:hidden hover:tw:-translate-y-1 hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)]! hover:tw:shadow-sm" type="button" data-generation-mode="ai">
                  <span class="tw:relative tw:block tw:border-b tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-4 tw:pb-3 tw:pt-5"><svg class="tw:block tw:h-auto tw:w-full" viewBox="0 0 320 180" aria-hidden="true" focusable="false">
              <!-- kotak prompt -->
              <rect x="22" y="40" width="276" height="42" rx="12" fill="#4f46e5" fill-opacity=".12" stroke="#4f46e5" stroke-opacity=".28"/>
              <path d="M42 52l2.6 7.4L52 62l-7.4 2.6L42 72l-2.6-7.4L32 62l7.4-2.6Z" fill="#a5b4fc"/>
              <text x="62" y="65" fill="#4f46e5" fill-opacity=".92" font-size="12" font-family="Inter,sans-serif" font-weight="600">Toko kopi dengan menu online<tspan dx="2" fill="#a5b4fc">|</tspan></text>
              <!-- penghubung -->
              <path d="M160 82v12" stroke="#a5b4fc" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="2 3" stroke-linecap="round"/>
              <!-- hasil -->
              <g class="tw:transition-transform tw:duration-300 group-hover:tw:-translate-y-1">
                <rect x="70" y="96" width="180" height="76" rx="10" fill="#4f46e5" fill-opacity=".16" stroke="#a5b4fc" stroke-opacity=".7"/>
                <circle cx="81" cy="105" r="2.2" fill="#4f46e5" fill-opacity=".6"/><circle cx="89" cy="105" r="2.2" fill="#4f46e5" fill-opacity=".6"/><circle cx="97" cy="105" r="2.2" fill="#4f46e5" fill-opacity=".6"/>
                <rect x="80" y="116" width="56" height="7" rx="3.5" fill="#4f46e5" fill-opacity=".9"/>
                <rect x="80" y="127" width="42" height="7" rx="3.5" fill="#4f46e5" fill-opacity=".9"/>
                <rect x="80" y="141" width="30" height="12" rx="6" fill="#4f46e5"/>
                <rect x="156" y="114" width="84" height="48" rx="7" fill="url(#ugRose)" fill-opacity=".8"/>
                <rect x="80" y="158" width="20" height="5" rx="2.5" fill="#4f46e5" fill-opacity=".3"/><rect x="104" y="158" width="20" height="5" rx="2.5" fill="#4f46e5" fill-opacity=".3"/>
              </g>
              <!-- kilau -->
              <path d="M44 110l2.2 6 6 2.2-6 2.2L44 126l-2.2-5.6-6-2.2 6-2.2Z" fill="#a5b4fc" fill-opacity=".85"/>
              <path d="M276 128l1.8 4.8 4.8 1.8-4.8 1.8-1.8 4.8-1.8-4.8-4.8-1.8 4.8-1.8Z" fill="#4f46e5" fill-opacity=".8"/>
            </svg><span class="tw:absolute tw:left-3 tw:top-3 tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--primary-soft)] tw:px-2.5 tw:py-1 tw:text-[11px] tw:font-bold tw:tracking-wide tw:text-[var(--primary)]">Didukung AI</span></span>
                  <span class="tw:flex tw:flex-col tw:gap-2 tw:p-5"><b class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-lg tw:font-bold tw:text-[var(--text-primary)]">Buat dengan AI</b><span class="tw:text-sm tw:leading-relaxed tw:text-[var(--text-secondary)]">Ceritakan kebutuhan Anda, AI menyusun mockup website-nya.</span><span class="tw:mt-1 tw:flex tw:items-center tw:justify-between tw:text-sm tw:font-bold tw:text-[var(--primary)]"><span>Mulai dengan AI</span><span class="tw:grid tw:size-8 tw:place-items-center tw:rounded-full tw:bg-[var(--primary)] tw:text-[var(--text-primary)] tw:shadow-sm tw:transition group-hover:tw:translate-x-1" aria-hidden="true">→</span></span></span>
                </button>
              </div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)]" id="templateSection" hidden>
              <div class="template-choice-heading tw:flex tw:items-start tw:justify-between tw:gap-3.5"><div><h4 class="tw:mb-1">Jelajahi contoh situs</h4><p class="muted tw:max-w-[520px] tw:text-[var(--text-secondary)]">Pilih tampilan yang paling dekat dengan kebutuhan Anda. Isi dan warnanya bisa disesuaikan setelah dipilih.</p></div><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="backToMethodBtn" type="button">Kembali</button></div>
              <div class="template-gallery-tools tw:my-4 tw:grid tw:grid-cols-[minmax(220px,300px)_1fr_auto] tw:items-center tw:gap-3 tw:max-[960px]:grid-cols-1"><label class="template-search tw:m-0"><span class="sr-only">Cari template</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)] tw:min-h-[42px]" id="templateSearchInput" type="search" placeholder="Cari toko, kafe, portofolio…"></label><div class="template-filter-list tw:flex tw:flex-wrap tw:gap-[7px] tw:[&>*]:rounded-full tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-[var(--border)] tw:[&>*]:bg-[var(--surface)] tw:[&>*]:text-[var(--text-secondary)] tw:[&>.active]:border-transparent tw:[&>.active]:bg-[var(--primary)] tw:[&>.active]:text-[var(--text-primary)]" id="templateFilterList" aria-label="Filter template"></div><span class="template-result-count tw:whitespace-nowrap tw:text-xs tw:text-[var(--text-secondary)] tw:max-[960px]:justify-self-end" id="templateResultCount"></span></div>
              <div class="template-choice-grid tw:grid tw:grid-cols-2 tw:gap-[18px] tw:max-[960px]:grid-cols-1 tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-[var(--border)] tw:[&>*]:bg-[var(--surface)] tw:[&>*]:text-[var(--text-primary)]" id="templateChoiceGrid"></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)] tw:[&_option]:bg-[var(--surface)] tw:[&_option]:text-[var(--text-primary)] tw:[&_legend]:text-[var(--text-secondary)]" id="briefSection">
              <h4 id="briefTitle">Formulir Kebutuhan Aplikasi</h4>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 method-back-link" id="backToMethodFromBriefBtn" type="button">← Ganti cara membuat</button>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Nama aplikasi</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="appNameInput" maxlength="40" placeholder="Contoh: TokoKita"></label>
              <div class="tw:grid tw:gap-1.5 logo-upload-field">
                <span class="tw:text-[13px] tw:font-bold tw:text-[var(--text-secondary)]">Logo <small>(opsional)</small></span>
                <div class="logo-upload-row">
                  <label class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" for="appLogoInput"><i data-icon="upload"></i>Pilih logo</label>
                  <input id="appLogoInput" type="file" accept="image/png,image/jpeg,image/webp" hidden>
                  <small class="muted tw:text-[var(--text-secondary)]">PNG, JPG, atau WebP · maks. 4 MB</small>
                </div>
                <div class="logo-upload-preview" id="appLogoPreview" hidden>
                  <img id="appLogoPreviewImage" alt="Pratinjau logo">
                  <span class="muted tw:text-[var(--text-secondary)]">Logo siap digunakan</span>
                  <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="button" id="removeAppLogoBtn">Hapus</button>
                </div>
              </div>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Kategori aplikasi</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="appCategory" required><option value="" selected disabled>Pilih kategori aplikasi</option><option value="commerce">E-commerce</option><option value="productivity">Produktivitas</option><option value="education">Edukasi</option><option value="food">Kuliner</option><option value="portfolio">Portofolio</option><option value="content">Konten &amp; komunitas</option></select></label>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Gaya desain</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="appStyle" required><option value="" selected disabled>Pilih gaya desain</option><option value="modern">Modern &amp; bersih</option><option value="playful">Ceria &amp; ekspresif</option><option value="elegant">Elegan &amp; premium</option><option value="natural">Natural &amp; hangat</option><option value="minimal">Minimal &amp; profesional</option></select></label>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Struktur situs</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="siteStructure" required><option value="multi_page" selected>Halaman terpisah</option><option value="single_page">Satu halaman (scroll)</option></select><small class="muted tw:text-[var(--text-secondary)]" id="siteStructureHint">Setiap halaman dibuka terpisah melalui navigasi.</small></label>
              <fieldset class="tw:grid tw:gap-1.5 option-field"><legend id="pageOptionsLegend">Halaman yang dibutuhkan</legend><small class="muted tw:text-[var(--text-secondary)]" id="pagePolicyHint"></small><small class="muted tw:text-[var(--text-secondary)]" id="pageOptionsPrompt">Pilih kategori aplikasi terlebih dahulu untuk melihat pilihan halaman.</small><div class="option-check-grid" id="pageOptions"></div><div class="custom-page-builder" id="customPageBuilder" hidden><div class="custom-page-heading"><span class="custom-page-plus" aria-hidden="true">+</span><div><strong>Tambah halaman atau bagian sendiri</strong><small class="muted tw:text-[var(--text-secondary)]">Buat halaman atau bagian lain sesuai kebutuhan aplikasi Anda.</small></div></div><div class="custom-page-input-row"><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="customPageInput" type="text" maxlength="80" placeholder="Contoh: Harga, FAQ, Tim kami" aria-label="Nama halaman atau bagian custom"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="addCustomPageBtn" type="button">Tambah</button></div><small id="customPagePolicyHint" class="muted tw:text-[var(--text-secondary)]">Batas halaman mengikuti paket aktif.</small><small class="custom-page-message" id="customPageMessage" role="status" aria-live="polite"></small></div></fieldset>
              <fieldset class="tw:grid tw:gap-1.5 option-field"><legend>Fitur yang dibutuhkan</legend><small class="muted tw:text-[var(--text-secondary)]" id="featureOptionsPrompt">Pilih kategori dan halaman terlebih dahulu untuk melihat fitur yang sesuai.</small><div class="option-check-grid" id="featureOptions"></div></fieldset>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="recommendBtn" type="button" data-endpoint="{{ route('ai.palette') }}"><i data-icon="sparkles"></i>Buat rekomendasi palet</button>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)]" id="recommendationSection" hidden>
              <h4>Rekomendasi Palet Warna</h4>
              <p class="muted tw:text-[var(--text-secondary)]" id="recommendationNote">Pilih satu palet untuk melanjutkan.</p>
              <div class="recommendation-list tw:my-[18px] tw:grid tw:grid-cols-3 tw:gap-3 tw:max-[960px]:grid-cols-2 tw:max-[640px]:grid-cols-1 tw:[&>.active]:border-[var(--primary)] tw:[&>.selected]:border-[var(--primary)]" id="recommendationList"></div>
              <div class="built-in-palette-section tw:mt-[22px] tw:mb-[18px] tw:border-t tw:border-solid tw:border-[var(--border)] tw:pt-5">
                <div class="built-in-palette-heading tw:flex tw:items-center tw:justify-between tw:gap-3"><div><h5 class="tw:mb-1 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-sm tw:text-[var(--text-primary)]">Galeri Palet UIGenesis</h5><p class="muted tw:m-0 tw:text-[var(--text-secondary)]" id="builtInPaletteNote">Palet pilihan yang disesuaikan dengan gaya desain Anda.</p></div><span class="palette-source-badge tw:flex-none tw:rounded-full tw:border tw:border-solid tw:border-[var(--primary)] tw:bg-[var(--primary-soft)] tw:px-2.5 tw:py-[7px] tw:text-[10px] tw:font-bold tw:text-[var(--primary)]">Palet pilihan</span></div>
                <div class="recommendation-list built-in-palette-list tw:mt-3 tw:grid tw:grid-cols-3 tw:gap-3 tw:max-[960px]:grid-cols-2 tw:max-[640px]:grid-cols-1 tw:[&>.active]:border-[var(--primary)] tw:[&>.selected]:border-[var(--primary)]" id="builtInPaletteGallery"></div>
                <div class="community-palette-editor tw:mt-3.5 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:max-[640px]:p-[13px]" id="communityPaletteEditor" hidden></div>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="backToBriefBtn" type="button">Ubah kebutuhan aplikasi</button>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&:disabled]:cursor-not-allowed tw:[&:disabled]:opacity-45 tw:[&:disabled]:shadow-none tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="prepareDesignBtn" type="button" data-save-endpoint="{{ route('palettes.store') }}" disabled>Lanjut ke Ringkasan</button>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)]" id="designSection" hidden>
              <h4>Periksa Ringkasan Kebutuhan</h4>
              <p class="muted tw:text-[var(--text-secondary)]">Pastikan informasi dan palet sudah sesuai sebelum membuat mockup. Anda bisa kembali untuk mengganti palet.</p>
              <div class="tw:mt-[18px]" id="designSummary"></div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="backToPaletteBtn" type="button">Kembali pilih palet</button>
              <div class="mockup-progress tw:grid tw:gap-2.5 tw:my-[18px] tw:mb-3.5 tw:rounded-[14px] tw:border tw:border-solid tw:border-[var(--primary)] tw:bg-[var(--surface)] tw:px-[17px] tw:py-[15px]" id="mockupProgress" hidden role="status" aria-live="polite">
                <div class="mockup-progress-head tw:flex tw:items-center tw:justify-between tw:gap-3"><strong class="tw:text-[13px] tw:text-[var(--text-primary)]" id="mockupProgressLabel">AI sedang menyusun desain</strong><span class="tw:rounded-full tw:bg-[var(--surface)] tw:px-2.5 tw:py-1 tw:text-xs tw:font-extrabold tw:tabular-nums tw:text-[var(--primary)]" id="mockupProgressElapsed">00:00</span></div>
                <div class="mockup-progress-track tw:h-[7px] tw:overflow-hidden tw:rounded-full tw:bg-[var(--surface)] tw:[&>span]:bg-[linear-gradient(90deg,#d6336a,#f0a5ba)]"><span></span></div>
                <small class="tw:text-[11px] tw:text-[var(--text-secondary)]">Proses AI berjalan. Waktu tampil dihitung sejak generate dimulai.</small>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&:disabled]:cursor-not-allowed tw:[&:disabled]:opacity-45 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="buildAppBtn" type="button" data-ai-endpoint="{{ route('ai.mockup') }}">Buat desain</button>
            </div>

            <div id="editControls" hidden>
            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)]">
              <h4>Edit Desain</h4>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Nama brand / website</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="brandInput" maxlength="32" value="Nusantara"></label>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)]">
              <h4>Jenis Website <small id="typeLabel">Landing Page</small></h4>
              <div class="type-grid tw:grid tw:grid-cols-3 tw:gap-2 tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-[var(--border)] tw:[&>*]:bg-[var(--surface)] tw:[&>*]:text-[var(--text-primary)] tw:[&>.active]:border-[var(--primary)] tw:[&>.active]:bg-[var(--surface)] tw:[&>.on]:border-[var(--primary)] tw:[&>.on]:bg-[var(--surface)]" id="typeGrid"></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)] tw:[&_option]:bg-[var(--surface)] tw:[&_option]:text-[var(--text-primary)]">
              <h4>Palet Warna <small>Klik kotak untuk ubah</small></h4>
              <div class="swatches tw:grid tw:gap-2" id="swatches"></div>
              <div class="tw:grid tw:gap-1.5">
                <span class="tw:text-[13px] tw:font-bold tw:text-[var(--text-secondary)]">Harmoni warna</span>
                <select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="harmonySelect"></select>
              </div>
              <div class="seg tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:[&_button]:text-[var(--text-secondary)] tw:[&_button.active]:bg-[var(--primary)] tw:[&_button.active]:text-[var(--text-primary)]" id="modeSeg">
                <button data-mode="light" class="active">☀ Terang</button>
                <button data-mode="dark">☾ Gelap</button>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="generateBtn"><i data-icon="shuffle"></i>Buat palet <kbd class="tw:ml-1 tw:text-[11px] tw:opacity-60">Spasi</kbd></button>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)]">
              <h4>Preset Palet</h4>
              <div class="preset-list tw:grid tw:grid-cols-4 tw:gap-2 tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-[var(--border)] tw:[&>*]:bg-[var(--surface)]" id="presetList"></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)] tw:[&_option]:bg-[var(--surface)] tw:[&_option]:text-[var(--text-primary)]">
              <h4>Gaya Visual</h4>
              <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Font</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="fontSelect"></select></label>
              <div class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Sudut komponen</span><div class="seg tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:[&_button]:text-[var(--text-secondary)] tw:[&_button.active]:bg-[var(--primary)] tw:[&_button.active]:text-[var(--text-primary)]" id="radiusSeg"></div></div>
            </div>

            <div class="panel-sec tw:grid tw:gap-3.5 tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:shadow-sm tw:[&_h4]:flex tw:[&_h4]:items-center tw:[&_h4]:justify-between tw:[&_h4]:text-sm tw:[&_h4]:text-[var(--text-primary)] tw:[&_h4_small]:text-xs tw:[&_h4_small]:font-semibold tw:[&_h4_small]:text-[var(--text-secondary)]">
              <h4>Cek Kontras <small>WCAG 2.2</small></h4>
              <div class="contrast tw:grid tw:gap-2 tw:[&>*]:rounded-[10px] tw:[&>*]:border tw:[&>*]:border-solid tw:[&>*]:border-[var(--border)] tw:[&>*]:bg-[var(--surface)] tw:[&>*]:text-[var(--text-secondary)]" id="contrastList"></div>
            </div>
            </div>
          </div>

        <div class="preview-wrap tw:grid tw:min-w-0 tw:gap-3.5" id="mockupSection" hidden>
          <header class="final-preview-header" hidden>
            <div class="final-preview-identity">
              <button type="button" id="previewBack" class="preview-icon-button" aria-label="Kembali ke dashboard" title="Kembali ke dashboard">←</button>
              <div class="preview-project-info">
                <h2 id="previewProjectName">Proyek</h2>
              <div class="preview-meta"><span id="previewMethod"></span><span class="preview-meta-divider" aria-hidden="true">·</span><span id="previewSaveStatus" role="status" aria-live="polite"></span><button type="button" id="previewReview" hidden>Review konflik</button></div>
              </div>
            </div>
            <div class="preview-header-actions">
              <button type="button" id="previewExport"><i data-icon="download"></i>Ekspor Kode</button>
              <button type="button" id="previewSave" class="preview-primary"><i data-icon="save"></i>Simpan Proyek</button>
            </div>
          </header>
          <div class="final-preview-toolbar" hidden>
            <nav id="previewPageNav" aria-label="Navigasi halaman pratinjau"></nav>
            <div class="preview-canvas-actions">
              <div class="preview-devices" role="group" aria-label="Ukuran perangkat">
                <button type="button" data-preview-device="desktop" aria-label="Desktop" title="Desktop"><i data-icon="desktop"></i></button>
                <button type="button" data-preview-device="tablet" aria-label="Tablet" title="Tablet"><i data-icon="tablet"></i></button>
                <button type="button" data-preview-device="mobile" aria-label="Mobile" title="Mobile"><i data-icon="mobile"></i></button>
              </div>
              <button type="button" id="previewEdit" class="preview-primary"><i data-icon="wand"></i><span>Edit Desain</span></button>
              <button type="button" id="previewPlay"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m8 5 12 7-12 7z"/></svg>Coba Prototype</button>
              <details class="preview-more" id="previewMore">
                <summary class="preview-icon-button" aria-label="Tindakan tambahan" title="Tindakan tambahan">⋯</summary>
                <div class="preview-more-menu">
                  <button type="button" id="previewRegenerate" hidden>Buat ulang halaman ini</button>
                  <button type="button" id="previewRename" hidden>Ubah nama proyek</button>
                  <button type="button" id="previewTemplate" hidden>Pilih template lain</button>
                  <button type="button" id="previewContrast" hidden>Periksa kontras</button>
                </div>
              </details>
            </div>
          </div>
          <div class="preview-toolbar tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2.5">
          <div class="editor-workspace-heading" hidden>
            <button type="button" id="workspaceBack" aria-label="Kembali ke dashboard" title="Kembali ke dashboard">←</button>
            <strong id="workspaceProjectName">Proyek</strong>
            <span id="workspaceSaveStatus" role="status" aria-live="polite">Perubahan tersimpan</span>
            <button type="button" id="workspacePagesToggle" aria-expanded="false">Halaman</button>
            <button type="button" id="workspacePanelToggle" aria-expanded="false">Panel</button>
            <button type="button" id="workspaceSave">Selesai Edit</button>
          </div>
            <div class="editor-toolbar-nav"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)]" id="editTemplateSettingsBtn" type="button" hidden>Ubah nama</button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="chooseAnotherTemplateBtn" type="button" hidden>← Pilih template lain</button></div>
            <div class="editor-toolbar-end"><div class="seg tw:auto-cols-auto tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:[&_svg]:size-4 tw:[&_button]:text-[var(--text-secondary)] tw:[&_button.active]:bg-[var(--primary)] tw:[&_button.active]:text-[var(--text-primary)]" id="deviceSeg">
              <button data-device="desktop" class="active tw:flex tw:items-center tw:gap-1.5 tw:px-3 tw:py-2" aria-label="Desktop"><i data-icon="desktop"></i><span class="hide-sm">Desktop</span></button>
              <button data-device="tablet" class="tw:flex tw:items-center tw:gap-1.5 tw:px-3 tw:py-2" aria-label="Tablet"><i data-icon="tablet"></i><span class="hide-sm">Tablet</span></button>
              <button data-device="mobile" class="tw:flex tw:items-center tw:gap-1.5 tw:px-3 tw:py-2" aria-label="Mobile"><i data-icon="mobile"></i><span class="hide-sm">Mobile</span></button>
            </div><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="editMockupBtn" hidden><i data-icon="wand"></i>Edit di Mockup</button></div>
            <div class="editor-toolbar-history"><div id="editorHistoryControls" class="editor-history-controls" hidden aria-label="Riwayat editor">
                <button id="editorUndoBtn" type="button" title="Urungkan (Ctrl+Z)" aria-label="Urungkan" disabled><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>Undo</button>
                <button id="editorRedoBtn" type="button" title="Ulangi (Ctrl+Shift+Z)" aria-label="Ulangi" disabled><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg>Redo</button>
              </div></div>
            <div class="editor-toolbar-colors"><label class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 canvas-color-tool" id="canvasColorTool" hidden>Warna utama<input type="color" id="canvasColorInput" aria-label="Ubah warna utama mockup"></label><label class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 canvas-color-tool" id="canvasBackgroundTool" hidden>Warna latar<input type="color" id="canvasBackgroundInput" aria-label="Ubah warna latar mockup"></label><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="codeBtn" hidden><i data-icon="code"></i>Kode Warna</button></div>
            <div class="editor-toolbar-extra"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="exportBtn" hidden><i data-icon="download"></i>Ekspor Kode</button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="openBtn" title="Buka di tab baru" hidden><i data-icon="open"></i></button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="saveBtn" hidden><i data-icon="save"></i>Simpan Proyek</button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--primary)] tw:bg-[var(--primary-soft)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--primary-soft)] disabled:tw:cursor-wait disabled:tw:opacity-60 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="regenerateAiPageBtn" type="button" title="Pembuatan ulang memakai 1 kuota mockup" hidden><i data-icon="wand"></i>Buat ulang halaman ini</button></div>
          </div>
          <div id="targetPicker" class="target-picker" hidden>
            <button type="button" id="targetPickerToggle" aria-pressed="false">Pilih target</button>
            <div id="targetPickerControls" hidden>
              <button type="button" id="targetPickerPrev" aria-label="Target sebelumnya">←</button>
              <button type="button" id="targetPickerNext" aria-label="Target berikutnya">→</button>
              <span id="targetPickerStatus" role="status" aria-live="polite">Pilih target pada pratinjau.</span>
            </div>
          </div>
          <span class="muted tw:text-[var(--text-secondary)]" id="canvasEditHint" hidden>Klik teks pada mockup untuk mengubahnya</span>
          <div class="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--primary)] tw:bg-[var(--surface)] tw:px-4 tw:py-3" id="mockupStreamStatus" hidden role="status" aria-live="polite"><span class="tw:text-sm tw:font-semibold tw:text-[var(--text-primary)]" id="mockupStreamLabel">Menyiapkan halaman…</span><span class="tw:flex tw:shrink-0 tw:items-center tw:gap-2 tw:text-xs tw:font-bold tw:tabular-nums tw:text-[var(--primary)]"><span id="mockupStreamCount"></span><span id="mockupStreamElapsed">00:00</span></span><button class="tw:rounded-lg tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-2 tw:text-xs tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer" id="mockupRetryBtn" type="button" hidden>Kembali ke ringkasan untuk mencoba lagi</button></div>
          <nav id="prototypePages" class="editor-page-switcher" aria-label="Halaman template" hidden></nav>
          <div class="stage tw:relative tw:grid tw:min-h-[600px] tw:grid-cols-[minmax(0,1fr)] tw:items-start tw:gap-4 tw:overflow-hidden tw:rounded-[20px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-black/20 tw:p-6 tw:shadow-sm tw:max-[640px]:min-h-[420px] tw:max-[640px]:p-2.5">
            <div id="mockupLoadingSkeleton" class="tw:absolute tw:inset-0 tw:z-20 tw:grid tw:content-start tw:gap-5 tw:bg-[var(--surface)] tw:p-6 tw:max-[640px]:p-3" hidden role="status" aria-live="polite" aria-label="Mockup sedang dibuat">
              <div class="tw:flex tw:items-center tw:justify-between tw:gap-3"><span class="tw:flex tw:items-center tw:gap-2 tw:text-sm tw:font-bold tw:text-[var(--text-primary)]"><i class="tw:size-3 tw:animate-pulse tw:rounded-full tw:bg-[var(--primary)]"></i>Mockup sedang disiapkan</span><span id="mockupSkeletonElapsed" class="tw:rounded-full tw:bg-[var(--surface)] tw:px-2.5 tw:py-1 tw:text-xs tw:font-bold tw:tabular-nums tw:text-[var(--primary)]">00:00</span></div>
              <div class="tw:grid tw:min-h-[500px] tw:grid-cols-[1.2fr_.8fr] tw:items-center tw:gap-6 tw:rounded-2xl tw:border tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-8 tw:max-[640px]:min-h-[360px] tw:max-[640px]:grid-cols-1 tw:max-[640px]:p-4">
                <div class="tw:grid tw:gap-4"><span class="tw:h-4 tw:w-1/3 tw:animate-pulse tw:rounded tw:bg-[var(--surface)]"></span><span class="tw:h-12 tw:w-4/5 tw:animate-pulse tw:rounded-lg tw:bg-[var(--surface)]"></span><span class="tw:h-4 tw:w-3/5 tw:animate-pulse tw:rounded tw:bg-[var(--surface)]"></span><span class="tw:mt-3 tw:h-11 tw:w-36 tw:animate-pulse tw:rounded-xl tw:bg-[#922846]/60"></span></div>
                <div class="tw:h-64 tw:animate-pulse tw:rounded-2xl tw:bg-[var(--surface)] tw:bg-[length:200%_100%]"></div>
              </div>
              <span class="tw:h-5 tw:w-44 tw:animate-pulse tw:rounded tw:bg-[var(--surface)]"></span><div class="tw:grid tw:grid-cols-3 tw:gap-3 tw:max-[640px]:grid-cols-1"><span class="tw:h-24 tw:animate-pulse tw:rounded-xl tw:bg-[var(--surface)]"></span><span class="tw:h-24 tw:animate-pulse tw:rounded-xl tw:bg-[var(--surface)]"></span><span class="tw:h-24 tw:animate-pulse tw:rounded-xl tw:bg-[var(--surface)]"></span></div>
            </div>
            <div class="device tw:flex tw:max-h-[1100px] tw:w-full tw:flex-col tw:overflow-hidden tw:rounded-[14px] tw:bg-white tw:text-[var(--text-primary)] tw:shadow-sm tw:transition-[width] tw:duration-300" id="device" data-device="desktop">
              <div class="device-bar"><i></i><i></i><i></i><span class="url" id="deviceUrl">nusantara.id</span></div>
              <div class="device-screen"><div class="mk" id="mockup"></div></div>
            </div>
            <div class="workspace-zoom" aria-label="Zoom canvas">
              <button type="button" id="workspaceZoomOut" aria-label="Perkecil">−</button>
              <input type="number" id="workspaceZoomValue" aria-label="Persentase zoom" min="10" max="200" step="1" value="100"><span>%</span><button type="button" id="workspaceZoomReset">100%</button>
              <button type="button" id="workspaceZoomIn" aria-label="Perbesar">+</button>
              <button type="button" id="workspaceZoomFit">Fit to Width</button>
              <button type="button" id="workspaceZoomScreen">Fit to Screen</button>
            </div>
            <div class="workspace-mobile-tools" aria-label="Alat editor mobile">
              <button type="button" data-mobile-tool="pages" aria-controls="prototypePages" aria-expanded="false">Halaman</button>
              <button type="button" data-mobile-tool="panel" aria-controls="canvasInspector aiElementPanel" aria-expanded="false">Properti / AI</button>
              <button type="button" data-mobile-tool="prototype">Prototype</button>
            </div>
            <aside id="aiElementPanel" class="workspace-ai-panel" hidden aria-label="Edit dengan AI">
              <h3>Edit dengan AI</h3>
              <p id="aiElementTarget">Klik bagian desain yang ingin diedit.</p>
              <div id="aiScopeControls" class="workspace-ai-scope" role="group" aria-label="Cakupan perubahan" hidden>
                <span>Cakupan perubahan</span>
                <button type="button" id="aiScopeElement" aria-pressed="true" title="Ubah hanya elemen yang dipilih">Bagian ini saja</button>
                <button type="button" id="aiScopeSection" aria-pressed="false" title="Ubah elemen di dalam area induk">Seluruh area ini</button>
                <small id="aiScopeHint"></small>
              </div>
              <label for="aiElementPrompt">Instruksi</label>
              <textarea id="aiElementPrompt" maxlength="500" rows="4" placeholder="Contoh: buat teks lebih ringkas dan warna lebih gelap"></textarea>
              <small id="aiEditCreditEstimate"></small>
              <button type="button" id="aiElementGenerate">Pratinjau perubahan</button>
              <button type="button" id="aiRequestCancel" hidden>Batalkan permintaan</button>
              <div id="aiElementReview" hidden>
                <strong>Usulan perubahan</strong>
                <div id="aiElementPreview" class="workspace-element-preview"></div>
                <pre id="aiElementDiff"></pre>
                <div class="workspace-review-actions">
                  <button type="button" id="aiElementApply">Terapkan</button>
                  <button type="button" id="aiElementCancel">Batalkan</button>
                </div>
              </div>
              <p id="aiElementStatus" role="status" aria-live="polite"></p>
            </aside>
            <aside class="canvas-inspector tw:sticky tw:top-3 tw:grid tw:min-w-0 tw:max-h-[calc(100vh-150px)] tw:content-start tw:gap-3 tw:overflow-auto tw:rounded-[18px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[18px] tw:text-[var(--text-primary)] tw:shadow-sm tw:[&_option]:bg-[var(--surface)]" id="canvasInspector" hidden aria-label="Properti elemen terpilih">
              <details id="prototypeInteractionPanel" class="prototype-interaction-panel" hidden>
                <summary>Pengaturan interaksi</summary>
                <p id="prototypeInteractionHint">Atur aksi saat elemen diklik di prototype.</p>
                <label>Aksi saat diklik
                  <select id="prototypeInteractionAction">
                    <option value="none">Tidak ada interaksi</option><option value="page">Buka halaman</option>
                    <option value="scroll">Scroll ke bagian tertentu</option><option value="modal">Buka modal yang tersedia</option>
                    <option value="back">Kembali ke halaman sebelumnya</option>
                  </select>
                </label>
                <label id="prototypeInteractionTargetLabel" hidden>Tujuan <select id="prototypeInteractionTarget"></select></label>
                <button type="button" id="prototypeInteractionApply">Terapkan interaksi</button>
                <button type="button" id="prototypeInteractionRemove" hidden>Hapus interaksi</button>
                <small id="prototypeInteractionStatus" role="status" aria-live="polite"></small>
              </details>
              <p id="canvasEmptyState" hidden>Pilih elemen pada canvas untuk melihat propertinya.</p>
              <section class="inspector-section workspace-manual-group" id="canvasTypographyGroup" hidden>
                <h4>Tipografi</h4>
                <label>Ukuran teks (px) <input type="number" min="8" max="160" data-manual-style="fontSize" data-unit="px"></label>
                <label>Ketebalan <select data-manual-style="fontWeight"><option>400</option><option>500</option><option>600</option><option>700</option><option>800</option></select></label>
              </section>
              <section class="inspector-section workspace-manual-group" id="canvasLayoutGroup" hidden>
                <h4>Layout</h4>
                <label>Lebar (px) <input type="number" min="1" max="2000" data-manual-style="width" data-unit="px"></label>
                <label>Tinggi (px) <input type="number" min="1" max="2000" data-manual-style="height" data-unit="px"></label>
              </section>
              <section class="inspector-section workspace-manual-group" id="canvasBorderGroup" hidden>
                <h4>Border</h4>
                <label>Radius (px) <input type="number" min="0" max="200" data-manual-style="borderRadius" data-unit="px"></label>
              </section>
              <div id="canvasParentActions" class="editor-selection-parents" hidden>
                <button type="button" data-select-parent="card" hidden>Pilih kartu</button>
                <button type="button" data-select-parent="section" hidden>Pilih bagian</button>
              </div>
              <div id="canvasDeleteActions" class="editor-delete-actions" hidden>
                <button type="button" data-delete-target="element">🗑 Hapus elemen</button>
                <button type="button" data-delete-target="card" hidden>🗑 Hapus kartu</button>
                <button type="button" data-delete-target="section" hidden>🗑 Hapus bagian</button>
              </div>
              <div class="canvas-inspector-head tw:flex tw:min-w-0 tw:items-center tw:justify-between tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-2.5"><div class="canvas-inspector-title tw:flex tw:min-w-0 tw:items-center tw:gap-2.5"><span class="canvas-inspector-icon tw:grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:bg-[var(--primary)] tw:text-[var(--text-primary)]">✦</span><div class="tw:grid tw:min-w-0 tw:gap-[3px]"><small class="tw:text-[10px] tw:font-extrabold tw:tracking-[.12em] tw:text-[var(--primary)]">PROPERTI</small><strong class="tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-sm tw:text-[var(--text-primary)]" id="canvasSelectedLabel">Pilih elemen</strong></div></div><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:[&_svg]:size-[18px]" id="clearCanvasSelectionBtn" type="button" aria-label="Lepas pilihan">×</button></div>
              <p class="canvas-inspector-help tw:m-0 tw:text-xs tw:leading-[1.55] tw:text-[var(--text-secondary)]">Pilih elemen pada pratinjau untuk mengubah tampilannya.</p>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[var(--text-primary)]">Konten</h4><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Teks</span><textarea class="tw:box-border tw:min-w-0 tw:max-w-full tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="canvasTextInput" rows="3" placeholder="Pilih elemen teks"></textarea></label></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[var(--text-primary)]">Warna</h4><div class="canvas-inspector-colors tw:grid tw:grid-cols-2 tw:gap-2.5"><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Warna teks</span><input id="canvasTextColorInput" type="color" value="#222222"></label><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Warna latar</span><input id="canvasFillColorInput" type="color" value="#ffffff"></label></div></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[13px]" id="canvasImageSourceField" hidden><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[var(--text-primary)]">Gambar</h4><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>URL gambar</span><input class="tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="canvasImageSourceInput" type="url" placeholder="https://…"></label><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Unggah file</span><input class="tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)] canvas-file-input" id="canvasImageFileInput" type="file" accept="image/png,image/jpeg,image/webp"></label><small class="muted tw:text-[var(--text-secondary)]">PNG, JPG, WebP · maksimal 4 MB</small></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[var(--text-primary)]">CSS</h4><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Gaya elemen</span><textarea class="tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-black/30 tw:px-3.5 tw:py-[11px] tw:font-[family-name:JetBrains_Mono,monospace] tw:text-[var(--primary-soft)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)] code-input" id="canvasCssInput" rows="5" spellcheck="false" placeholder="padding: 16px; border-radius: 12px;"></textarea></label></section>
              <section class="inspector-section tw:grid tw:gap-2.5 tw:rounded-[13px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-[13px]"><h4 class="tw:m-0 tw:text-xs tw:font-extrabold tw:tracking-[.02em] tw:text-[var(--text-primary)]">HTML</h4><label class="tw:grid tw:min-w-0 tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Struktur elemen</span><textarea class="tw:box-border tw:min-w-0 tw:max-w-full tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-black/30 tw:px-3.5 tw:py-[11px] tw:font-[family-name:JetBrains_Mono,monospace] tw:text-[var(--primary-soft)] tw:outline-none tw:transition tw:[&::placeholder]:text-[var(--text-secondary)] focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)] code-input" id="canvasHtmlInput" rows="7" spellcheck="false" placeholder="Pilih elemen pada mockup"></textarea></label><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="applyCanvasHtmlBtn" type="button">Terapkan perubahan</button></section>
              <p class="canvas-inspector-foot tw:m-0 tw:pt-1 tw:text-xs tw:leading-[1.55] tw:text-[var(--text-secondary)]">Seret teks, gambar, atau kartu langsung pada pratinjau.</p>
            </aside>
          </div>
          <section id="mockupContrastPanel" class="mockup-contrast-panel" hidden aria-labelledby="mockupContrastTitle">
            <h4 id="mockupContrastTitle">Cek Kontras Mockup</h4>
            <p id="mockupContrastNote" role="status"></p>
            <div id="mockupContrastSuggestions"></div>
          </section>
        </div>
        </div>
      </section>

      <!-- ============ PROJECTS ============ -->
      <section class="view" id="view-projects">
        @include('partials.workspace-projects')
      </section>
      @include('partials.workspace-method-dialog')
      @include('partials.workspace-cancel-dialog')

      <!-- ============ SETTINGS ============ -->
      <section class="view" id="view-settings" style="width: 100%; max-width: 1280px; margin-inline: auto;">
        <div class="tw:mb-6 tw:max-w-3xl"><span class="tw:text-[11px] tw:font-extrabold tw:uppercase tw:tracking-[.12em] tw:text-[var(--primary)]">AKUN &amp; PREFERENSI</span><h2 class="tw:mb-1 tw:mt-1 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-2xl tw:font-semibold tw:tracking-[-.02em] tw:text-[var(--text-primary)]">Pengaturan akun</h2><p class="tw:text-sm tw:text-[var(--text-secondary)]">Kelola informasi profil, keamanan, dan cara kerja UIGenesis.</p></div>
        <div class="settings tw:grid tw:w-full tw:grid-cols-2 tw:gap-4">
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-5 tw:text-[var(--text-primary)] tw:shadow-sm">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--border)] tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--primary)]"><i data-icon="user"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-base tw:font-semibold tw:text-[var(--text-primary)]">Profil</h3><p class="tw:text-[13px] tw:text-[var(--text-secondary)]">Informasi yang digunakan untuk akun Anda.</p></div></div>
            <form id="profileForm" class="tw:grid tw:gap-4">
              <label class="tw:grid tw:gap-1.5 tw:min-w-0 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Nama lengkap</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="setName" required></label>
              <label class="tw:grid tw:gap-1.5 tw:min-w-0 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Email</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition tw:[&:disabled]:opacity-60 focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="setEmail" type="email" disabled></label>
              <div class="tw:grid tw:grid-cols-[1fr_auto] tw:items-center tw:gap-x-3 tw:gap-y-1 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:p-3"><span class="tw:text-xs tw:text-[var(--text-secondary)]">Paket saat ini</span><strong id="setPlanBadge" class="tw:col-start-2 tw:row-span-2 tw:row-start-1 tw:rounded-full tw:border tw:border-solid tw:border-[var(--primary)] tw:bg-[var(--primary-soft)] tw:px-3 tw:py-1 tw:text-xs tw:text-[var(--primary)]">{{ $usage['plan'] === 'pro' ? 'Pro' : 'Gratis' }}</strong><small id="setPlanHint" class="tw:text-xs tw:text-[var(--text-secondary)]">Kuota AI {{ $usage['remaining'] }}/{{ $usage['limit'] }}</small></div>
              <details class="tw:text-sm tw:text-[var(--text-secondary)]">
                <summary>Rincian paket aktif</summary>
                @foreach(['free', 'pro'] as $plan)
                  <div data-plan-detail="{{ $plan }}" @if($usage['plan'] !== $plan) hidden @endif>
                    @include('partials.plan-benefits', ['plan' => $plan])
                  </div>
                @endforeach
              </details>
              <div class="tw:flex tw:flex-wrap tw:gap-3 tw:text-sm tw:text-[var(--primary)]">
                <button type="button" id="subscriptionPlansBtn" aria-haspopup="dialog" aria-controls="upgradeModal">Pilihan paket</button>
                <a id="subscriptionManageLink" href="{{ route('subscription.manage') }}">Lihat langganan</a>
              </div>
              <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="submit">Simpan Perubahan</button>
            </form>
          </div>
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-5 tw:text-[var(--text-primary)] tw:shadow-sm tw:[&_option]:bg-[var(--surface)]">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--border)] tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--primary)]"><i data-icon="desktop"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-base tw:font-semibold tw:text-[var(--text-primary)]">Preferensi pratinjau</h3><p class="tw:text-[13px] tw:text-[var(--text-secondary)]">Tentukan ukuran awal mockup saat dibuka.</p></div></div>
            <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Perangkat bawaan</span><select class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="settingsDefaultDevice"><option value="desktop">Desktop</option><option value="tablet">Tablet</option><option value="mobile">Seluler</option></select></label>
            <p class="tw:-mt-1 tw:text-xs tw:leading-relaxed tw:text-[var(--text-secondary)]">Anda tetap bisa mengganti ukuran perangkat dari toolbar pratinjau.</p>
          </div>
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-5 tw:text-[var(--text-primary)] tw:shadow-sm">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--border)] tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--primary)]"><i data-icon="lock"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-base tw:font-semibold tw:text-[var(--text-primary)]">Keamanan</h3><p class="tw:text-[13px] tw:text-[var(--text-secondary)]">Jaga akses ke akun UIGenesis Anda.</p></div></div>
            <div class="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--border)] tw:py-3"><div class="tw:grid tw:gap-1"><strong class="tw:text-[13px] tw:text-[var(--text-primary)]">Kata sandi</strong><small class="tw:text-xs tw:text-[var(--text-secondary)]">Atur ulang melalui email akun.</small></div><a class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" href="{{ route('password.request') }}">Atur ulang</a></div>
          </div>
          <div class="tw:grid tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-5 tw:text-[var(--text-primary)] tw:shadow-sm">
            <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--border)] tw:pb-4"><span class="settings-icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--primary)]"><i data-icon="folder"></i></span><div class="tw:grid tw:min-w-0 tw:gap-1"><h3 class="tw:m-0 tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:text-base tw:font-semibold tw:text-[var(--text-primary)]">Data &amp; penyimpanan</h3><p class="tw:text-[13px] tw:text-[var(--text-secondary)]">Unduh salinan proyek atau hapus data proyek Anda.</p></div></div>
            <div class="tw:grid tw:grid-cols-2 tw:gap-3"><div class="tw:flex tw:items-center tw:justify-between tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:p-3"><span class="tw:text-xs tw:text-[var(--text-secondary)]">Proyek tersimpan</span><strong id="settingsProjectCount" class="tw:text-lg tw:text-[var(--text-primary)]">0</strong></div><div class="tw:flex tw:items-center tw:justify-between tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:p-3"><span class="tw:text-xs tw:text-[var(--text-secondary)]">Draft</span><strong id="settingsDraftCount" class="tw:text-lg tw:text-[var(--text-primary)]">0</strong></div></div>
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="exportDataBtn"><i data-icon="download"></i>Unduh data proyek (JSON)</button>
            <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[#ff9aa8]/40 tw:bg-[#ff788c]/[.12] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--error)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:bg-[#ff788c]/20 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:w-full" id="resetBtn"><i data-icon="trash"></i>Hapus semua proyek</button>
            <p class="tw:-mt-1 tw:text-xs tw:leading-relaxed tw:text-[var(--text-secondary)]">Penghapusan proyek tidak menghapus akun atau draft yang belum disimpan.</p>
          </div>
        </div>
      </section>
    </main>
  </div>
</div>

<dialog id="editorDeleteDialog" class="editor-delete-dialog" aria-labelledby="editorDeleteTitle" aria-describedby="editorDeleteDescription">
  <div class="editor-delete-dialog-icon" aria-hidden="true">
    <i data-icon="trash"></i>
    <svg class="editor-dialog-warning-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" hidden><path d="M10.3 3.9 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4m0 4h.01"/></svg>
  </div>
  <h2 id="editorDeleteTitle"></h2>
  <p id="editorDeleteDescription"></p>
  <p id="editorDeleteNote" class="editor-delete-dialog-note" hidden></p>
  <div class="editor-delete-dialog-actions">
    <button type="button" id="editorDeleteCancelBtn">Batal</button>
    <button type="button" id="editorDeleteConfirmBtn">Hapus</button>
  </div>
</dialog>
<div class="modal-backdrop tw:bg-[rgba(15,1,8,.72)] tw:backdrop-blur-[8px]" id="logoutConfirmModal" role="dialog" aria-modal="true" aria-labelledby="logoutConfirmTitle" aria-describedby="logoutConfirmDescription">
  <div class="modal tw:w-[min(420px,100%)] tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:shadow-sm">
    <div class="modal-head"><h3 id="logoutConfirmTitle" class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-[var(--text-primary)]">Konfirmasi Keluar</h3><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:[&_svg]:size-[18px]" type="button" data-close aria-label="Tutup konfirmasi"><i data-icon="x"></i></button></div>
    <p class="muted tw:mb-[22px] tw:text-[var(--text-secondary)]" id="logoutConfirmDescription">Anda akan keluar dari akun UIGenesis. Apakah Anda yakin ingin melanjutkan?</p>
    <form method="POST" action="{{ route('logout') }}" class="modal-foot">
      @csrf
      <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="cancelLogoutBtn" type="button" data-close>Batal</button>
      <button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[#ff9aa8]/40 tw:bg-[#ff788c]/[.12] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--error)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:bg-[#ff788c]/20 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="submit"><i data-icon="logout"></i>Ya, keluar</button>
    </form>
  </div>
</div>

<div class="modal-backdrop" id="exportProModal" role="dialog" aria-modal="true" aria-labelledby="exportProTitle">
  <div class="modal plan-export-dialog">
    <div class="modal-head"><h3 id="exportProTitle">Ekspor dengan framework favoritmu</h3><button type="button" data-close aria-label="Tutup">×</button></div>
    <p>Upgrade ke Pro untuk mengekspor desain ke React dan Next.js.</p>
    <div class="plan-dialog-actions"><button type="button" class="btn" data-close>Nanti saja</button><button type="button" class="btn btn-primary" id="exportProPlans">Lihat Paket Pro</button></div>
  </div>
</div>

<div class="modal-backdrop tw:bg-[rgba(15,1,8,.72)] tw:backdrop-blur-[8px]" id="exportModal" role="dialog" aria-modal="true" aria-labelledby="exportTitle">
  <div class="modal tw:w-[min(760px,100%)] tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:shadow-sm">
    <div class="modal-head"><h3 id="exportTitle" class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-[var(--text-primary)]">Ekspor Kode</h3><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:[&_svg]:size-[18px]" type="button" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <p class="muted tw:mb-[18px] tw:text-[var(--text-secondary)]">Pilih format proyek untuk mengunduh ZIP dan melanjutkan pengembangan di editor kode.</p>
    <div class="export-framework-grid tw:grid tw:grid-cols-2 tw:gap-3 tw:max-[640px]:grid-cols-1" id="exportFrameworkOptions">
      <article class="export-framework-card tw:grid tw:min-w-0 tw:content-start tw:gap-2 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-4 tw:text-[var(--text-primary)]"><strong class="tw:text-base tw:leading-6">HTML + CSS</strong><p class="muted tw:m-0 tw:min-h-10 tw:text-[var(--text-secondary)]">Situs statis tanpa dependency.</p><button class="tw:inline-flex tw:w-fit tw:min-h-10 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-4 tw:py-2 tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:brightness-110" type="button" data-framework="html">Unduh ZIP</button></article>
      <article class="export-framework-card tw:grid tw:min-w-0 tw:content-start tw:gap-2 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-4 tw:text-[var(--text-primary)]"><strong class="tw:text-base tw:leading-6">React + Vite</strong><p class="muted tw:m-0 tw:min-h-10 tw:text-[var(--text-secondary)]">Aplikasi React + Vite menampilkan pratinjau mockup lengkap.</p><button class="tw:inline-flex tw:w-fit tw:min-h-10 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-4 tw:py-2 tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:brightness-110" type="button" data-framework="react">Unduh ZIP</button></article>
      <article class="export-framework-card tw:grid tw:min-w-0 tw:content-start tw:gap-2 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-4 tw:text-[var(--text-primary)]"><strong class="tw:text-base tw:leading-6">Next.js</strong><p class="muted tw:m-0 tw:min-h-10 tw:text-[var(--text-secondary)]">App Router siap menjalankan pratinjau mockup lengkap.</p><button class="tw:inline-flex tw:w-fit tw:min-h-10 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-4 tw:py-2 tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:brightness-110" type="button" data-framework="next">Unduh ZIP</button></article>
      <article class="export-framework-card tw:grid tw:min-w-0 tw:content-start tw:gap-2 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-4 tw:text-[var(--text-primary)]"><strong class="tw:text-base tw:leading-6">Laravel + Blade</strong><p class="muted tw:m-0 tw:min-h-10 tw:text-[var(--text-secondary)]">Route Laravel dan pratinjau mockup HTML.</p><button class="tw:inline-flex tw:w-fit tw:min-h-10 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-4 tw:py-2 tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:brightness-110" type="button" data-framework="laravel">Unduh ZIP</button></article>
    </div>
    <p class="muted tw:mt-4 tw:text-[var(--text-secondary)]">Untuk GitHub, ekstrak ZIP di VS Code lalu push ke repository Anda.</p>
  </div>
</div>

<!-- ============ CODE MODAL ============ -->
<div class="modal-backdrop tw:bg-[rgba(15,1,8,.72)] tw:backdrop-blur-[8px]" id="codeModal" role="dialog" aria-modal="true" aria-labelledby="codeTitle">
  <div class="modal tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:shadow-sm">
    <div class="modal-head"><h3 id="codeTitle" class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-[var(--text-primary)]">Kode Palet Warna</h3><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:[&_svg]:size-[18px]" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <div class="seg tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:[&_button]:text-[var(--text-secondary)] tw:[&_button.active]:bg-[var(--primary)] tw:[&_button.active]:text-[var(--text-primary)]" id="codeSeg">
      <button data-fmt="css" class="active">CSS Variables</button>
      <button data-fmt="tailwind">Tailwind</button>
      <button data-fmt="json">JSON</button>
    </div>
    <div class="code-box tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-black/35 tw:font-[family-name:JetBrains_Mono,monospace] tw:text-[var(--primary-soft)]" id="codeBox"></div>
    <div class="modal-foot"><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" data-close>Tutup</button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" id="copyCodeBtn"><i data-icon="copy"></i>Salin Kode</button></div>
  </div>
</div>

<!-- ============ SAVE MODAL ============ -->
<div class="modal-backdrop tw:bg-[rgba(15,1,8,.72)] tw:backdrop-blur-[8px]" id="saveModal" role="dialog" aria-modal="true" aria-labelledby="saveTitle">
  <div class="modal tw:w-[min(440px,100%)] tw:rounded-[22px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:shadow-sm">
    <div class="modal-head"><h3 id="saveTitle" class="tw:font-[family-name:Space_Grotesk,Inter,sans-serif] tw:font-semibold tw:text-[var(--text-primary)]">Simpan Proyek</h3><button class="tw:inline-grid tw:size-9 tw:shrink-0 tw:cursor-pointer tw:place-items-center tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:text-[var(--text-primary)] tw:[&_svg]:size-[18px]" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <form id="saveForm" class="tw:grid tw:gap-4">
      <label class="tw:grid tw:gap-1.5 tw:[&>span]:text-[13px] tw:[&>span]:font-bold tw:[&>span]:text-[var(--text-secondary)]"><span>Nama proyek</span><input class="tw:w-full tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-3.5 tw:py-[11px] tw:text-[var(--text-primary)] tw:outline-none tw:transition focus:tw:border-[var(--primary)] focus:tw:ring-4 focus:tw:ring-[var(--primary)]" id="saveName" required maxlength="60"></label>
      <label class="tw:flex tw:items-center tw:gap-2 tw:text-sm tw:accent-[#c42a55]" id="saveAsNewWrap"><input type="checkbox" id="saveAsNew"> Simpan sebagai proyek baru</label>
      <div class="modal-foot"><button type="button" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:border-[var(--primary)] hover:tw:bg-[var(--surface)] tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" data-close>Batal</button><button class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:bg-[var(--primary)] tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:text-[var(--text-primary)] tw:shadow-sm tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px hover:tw:-translate-y-px hover:tw:brightness-110 tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0" type="submit"><i data-icon="save"></i>Simpan</button></div>
    </form>
  </div>
</div>

@include('partials.subscription-modal')

<script>
  window.UIGENESIS_USER = @json($user);
  window.UIGENESIS_USER_ID = @json($userId);
  window.UIGENESIS_QUOTA_PLAN = @json($usage['plan']);
  window.UIGENESIS_PROJECTS = @json($projects);
  window.UIGENESIS_DRAFTS = @json($drafts);
  window.UIGENESIS_STATS = @json($stats);
  window.UIGENESIS_PLAN_POLICIES = @json(\App\Support\PlanPolicy::publicPolicies());
  window.UIGENESIS_ENDPOINTS = {
    projects: @json(route('projects.store')),
    projectBase: @json(url('/projects')),
    exportProject: @json(url('/projects')),
    legacyImport: @json(route('projects.import-legacy')),
    draft: @json(route('user-draft.update')),
    draftBase: @json(url('/user-drafts')),
    planUsage: @json(route('plan.usage')),
    aiElementPreview: @json(route('ai.element.preview')),
    aiElementConfirm: @json(route('ai.element.confirm')),
    aiSectionPreview: @json(route('ai.section.preview')),
    aiSectionConfirm: @json(route('ai.section.confirm')),
    draftDelete: @json(url('/user-draft')),
    imageUpload: @json(route('user-assets.images.store')),
    profile: @json(route('profile.update')),
    activity: @json(route('activity.store')),
    exportAll: @json(route('projects.destroy-all'))
  };
</script>
<script src="{{ asset('assets/js/app.js') }}?v={{ filemtime(public_path('assets/js/app.js')) }}"></script>
<script src="{{ asset('assets/js/draft-sync.js') }}?v={{ filemtime(public_path('assets/js/draft-sync.js')) }}"></script>
<script src="{{ asset('assets/js/editor-history.js') }}?v={{ filemtime(public_path('assets/js/editor-history.js')) }}"></script>
<script src="{{ asset('assets/js/editor-deletion.js') }}?v={{ filemtime(public_path('assets/js/editor-deletion.js')) }}"></script>
<script src="{{ asset('assets/js/editor-hybrid-layout.js') }}?v={{ filemtime(public_path('assets/js/editor-hybrid-layout.js')) }}"></script>
<script src="{{ asset('assets/js/editor-targets.js') }}?v={{ filemtime(public_path('assets/js/editor-targets.js')) }}"></script>
<script src="{{ asset('assets/js/editor-ai-element.js') }}?v={{ filemtime(public_path('assets/js/editor-ai-element.js')) }}"></script>
<script src="{{ asset('assets/js/editor-ai-section.js') }}?v={{ filemtime(public_path('assets/js/editor-ai-section.js')) }}"></script>
<script src="{{ asset('assets/js/prototype-interactions.js') }}?v={{ filemtime(public_path('assets/js/prototype-interactions.js')) }}"></script>
<script src="{{ asset('assets/js/interactive-prototype.js') }}?v={{ filemtime(public_path('assets/js/interactive-prototype.js')) }}"></script>
<script src="{{ asset('assets/js/brand-logo.js') }}?v={{ filemtime(public_path('assets/js/brand-logo.js')) }}"></script>
<script src="{{ asset('assets/js/mockups.js') }}?v={{ filemtime(public_path('assets/js/mockups.js')) }}"></script>
<script src="{{ asset('assets/js/palette-system.js') }}?v={{ filemtime(public_path('assets/js/palette-system.js')) }}"></script>
<script src="{{ asset('assets/js/mockup-contrast.js') }}?v={{ filemtime(public_path('assets/js/mockup-contrast.js')) }}"></script>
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
<script src="{{ asset('assets/js/mobile-workspace.js') }}?v={{ filemtime(public_path('assets/js/mobile-workspace.js')) }}"></script>
</body>
</html>
