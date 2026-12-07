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
</head>
<body>
<div class="app">
  <!-- ============ SIDEBAR ============ -->
  <aside class="sidebar" id="sidebar">
    <a href="{{ route('home') }}" class="logo"><span class="logo-mark" aria-hidden="true">G</span><span>UI<b>Genesis</b></span></a>

    <div>
      <div class="side-label">Menu</div>
      <nav class="side-nav" id="sideNav">
        <a href="#overview" data-view="overview" class="active"><i data-icon="home"></i>Ringkasan</a>
        <a href="#generator" data-view="generator"><i data-icon="wand"></i>Generator UI</a>
        <a href="#projects" data-view="projects"><i data-icon="folder"></i>Proyek Saya<span class="count" id="projCount">{{ count($projects) }}</span></a>
        <a href="#settings" data-view="settings"><i data-icon="gear"></i>Pengaturan</a>
      </nav>
    </div>

    <div class="side-promo">
      <b>{{ ucfirst($usage['plan']) }}{{ $usage['plan'] === 'free' ? '' : ' aktif' }}</b>
      <p id="sidebarQuotaText">@if($usage['limit'] === null) Nikmati mockup tanpa batas dan semua template.@else Paket gratis: {{ max(0, $usage['limit'] - $usage['used']) }} dari {{ $usage['limit'] }} mockup tersisa.@endif</p>
      <button class="btn btn-sm btn-ghost" id="sidebarUpgradeBtn" type="button" aria-haspopup="dialog" aria-controls="upgradeModal" style="width:100%">Lihat Paket</button>
    </div>

    <div class="side-user">
      <button id="logoutIcon" type="button" title="Keluar" aria-label="Keluar" aria-haspopup="dialog" aria-controls="logoutConfirmModal"><i data-icon="logout"></i></button>
      <div class="avatar" id="userAvatar">D</div>
      <div class="who"><b id="userName">{{ $user['name'] }}</b><span id="userEmail">{{ $user['email'] }}</span></div>
    </div>
  </aside>
  <div class="overlay" id="overlay"></div>

  <!-- ============ MAIN ============ -->
  <div class="main">
    <header class="topbar">
      <div style="display:flex;align-items:center;gap:12px;min-width:0">
        <button class="icon-btn menu-btn" id="menuBtn" aria-label="Buka menu"><i data-icon="menu"></i></button>
        <div style="min-width:0">
          <h1 id="viewTitle">Ringkasan</h1>
          <p id="viewSub">Pantau aktivitas desain Anda.</p>
        </div>
      </div>
    </header>

    <main class="content">
      <!-- ============ OVERVIEW ============ -->
      <section class="view active" id="view-overview">
        <div class="welcome">
          <div>
            <h2 id="welcomeText">Halo! 👋</h2>
            <p>Mulai eksplorasi palet warna baru dan ubah jadi mockup website dalam hitungan detik.</p>
          </div>
          <a href="#generator" class="btn btn-ghost"><i data-icon="sparkles"></i>Buka Generator</a>
        </div>

        <div class="stats">
          <div class="stat"><div class="top">Total Proyek<i style="background:#efeaff;color:#6d4aff"><i data-icon="folder"></i></i></div><strong id="stProjects">0</strong><small id="stProjectsNote">+0 minggu ini</small></div>
          <div class="stat"><div class="top">Palet Dibuat<i style="background:#e5f8f5;color:#00a891"><i data-icon="palette"></i></i></div><strong id="stPalettes">0</strong><small>Generate &amp; preset</small></div>
          <div class="stat"><div class="top">Mockup Dilihat<i style="background:#fff0eb;color:#ff7a59"><i data-icon="layout"></i></i></div><strong id="stMockups">0</strong><small>Ganti template</small></div>
          <div class="stat"><div class="top">Ekspor<i style="background:#fff6df;color:#c98a00"><i data-icon="download"></i></i></div><strong id="stExports">0</strong><small>HTML &amp; kode warna</small></div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card-head"><h3>Proyek Terbaru</h3><a href="#projects">Lihat semua</a></div>
            <div class="recent" id="recentList"></div>
          </div>
          <div class="card">
            <div class="card-head"><h3>Proyek per Kategori</h3></div>
            <div class="bars" id="typeBars"></div>
            <div class="card-head" style="margin:26px 0 12px"><h3>Palet Cepat</h3><a href="#generator">Generator</a></div>
            <div class="preset-list" id="quickPresets"></div>
          </div>
        </div>
      </section>

      <!-- ============ GENERATOR ============ -->
      <section class="view" id="view-generator">
        <div class="flow-steps" id="flowSteps" aria-label="Alur pembuatan mockup">
          <span data-flow="form" class="active"><b>1</b> Kebutuhan</span><i></i>
          <span data-flow="palette"><b>2</b> Pilih palet</span><i></i>
          <span data-flow="design"><b>3</b> Ringkasan</span><i></i>
          <span data-flow="mockup"><b>4</b> Mockup</span><i></i>
          <span data-flow="edit"><b>5</b> Edit</span><i></i>
          <span data-flow="finished"><b>6</b> Simpan</span>
        </div>
        <p class="muted" id="mockupQuota" data-used="{{ $usage['used'] }}" data-limit="{{ $usage['limit'] ?? '' }}" data-plan="{{ $usage['plan'] }}" hidden>@if($usage['limit'] === null) Paket Pro: mockup tanpa batas.@else Mockup gratis tersisa: {{ max(0, $usage['limit'] - $usage['used']) }} dari {{ $usage['limit'] }}.@endif</p>
        <div class="gen stage-form" id="generatorFlow">
          <div class="gen-panel">
            <div class="panel-sec" id="methodSection">
              <div class="method-intro"><span class="method-eyebrow">MULAI PROYEK</span><h4>Pilih cara membuat desain</h4><p class="muted">Pilih template atau buat desain dengan AI.</p></div>
              <div class="creation-method-grid">
                <button class="creation-method-card method-template-card" type="button" data-generation-mode="template">
                  <span class="creation-method-top"><span class="creation-method-icon"><i data-icon="layout"></i></span></span>
                  <span class="creation-method-copy"><strong>Pilih Template</strong></span>
                  <span class="creation-method-art template-method-art" aria-hidden="true"><svg viewBox="0 0 360 104" focusable="false"><defs><linearGradient id="templateHero" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6d4aff"/><stop offset="1" stop-color="#00c2a8"/></linearGradient></defs><rect x="12" y="8" width="336" height="88" rx="13" fill="#fff" stroke="#e7e2f5"/><path d="M12 21a13 13 0 0 1 13-13h310a13 13 0 0 1 13 13v7H12z" fill="#f3f0ff"/><circle cx="25" cy="18" r="3" fill="#6d4aff"/><circle cx="36" cy="18" r="3" fill="#b8a9ff"/><circle cx="47" cy="18" r="3" fill="#00c2a8"/><rect x="27" y="42" width="105" height="6" rx="3" fill="#33236f"/><rect x="27" y="54" width="82" height="4" rx="2" fill="#b9b2ce"/><rect x="27" y="66" width="45" height="12" rx="6" fill="#6d4aff"/><rect x="206" y="38" width="118" height="44" rx="9" fill="url(#templateHero)"/><circle cx="266" cy="57" r="13" fill="#fff" fill-opacity=".34"/><path d="M258 62l9-12 10 12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                  <span class="creation-method-action">Jelajahi template <span aria-hidden="true">→</span></span>
                </button>
                <button class="creation-method-card method-ai-card" type="button" data-generation-mode="ai">
                  <span class="creation-method-top"><span class="creation-method-icon"><i data-icon="sparkles"></i></span></span>
                  <span class="creation-method-copy"><strong>Generate dengan AI</strong></span>
                  <span class="creation-method-art ai-method-art" aria-hidden="true"><svg viewBox="0 0 360 104" focusable="false"><defs><linearGradient id="aiPanel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#eee9ff"/><stop offset="1" stop-color="#d8fff5"/></linearGradient></defs><rect x="26" y="17" width="248" height="74" rx="12" fill="#fff" stroke="#e7e2f5"/><path d="M26 29a12 12 0 0 1 12-12h224a12 12 0 0 1 12 12v6H26z" fill="#f4f1ff"/><circle cx="39" cy="26" r="3" fill="#6d4aff"/><circle cx="50" cy="26" r="3" fill="#b8a9ff"/><circle cx="61" cy="26" r="3" fill="#00c2a8"/><rect x="43" y="48" width="85" height="6" rx="3" fill="#33236f"/><rect x="43" y="60" width="62" height="4" rx="2" fill="#b9b2ce"/><rect x="43" y="70" width="34" height="10" rx="5" fill="#6d4aff"/><rect x="168" y="44" width="86" height="35" rx="8" fill="url(#aiPanel)"/><path d="M211 46l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#6d4aff"/><path d="M291 34l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#00a891"/><path d="M321 67l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#8d73ff"/></svg></span>
                  <span class="creation-method-action">Mulai dengan AI <span aria-hidden="true">→</span></span>
                </button>
              </div>
            </div>

            <div class="panel-sec" id="templateSection" hidden>
              <div class="template-choice-heading"><div><h4>Pilih template</h4><p class="muted">Pilih desain yang paling cocok. Setelah itu, isi kebutuhan aplikasi dan halaman yang ingin dibuat.</p></div><button class="btn btn-ghost btn-sm" id="backToMethodBtn" type="button">Kembali</button></div>
              <label class="field"><span>Nama brand</span><input class="input" id="templateBrandInput" maxlength="32" placeholder="Contoh: TokoKita"></label>
              <div class="template-choice-grid" id="templateChoiceGrid"></div>
            </div>

            <div class="panel-sec" id="briefSection">
              <h4 id="briefTitle">Formulir Kebutuhan Aplikasi</h4>
              <button class="btn btn-ghost btn-sm method-back-link" id="backToMethodFromBriefBtn" type="button">← Ganti cara membuat</button>
              <label class="field"><span>Nama aplikasi</span><input class="input" id="appNameInput" maxlength="40" placeholder="Contoh: TokoKita"></label>
              <div class="field logo-upload-field">
                <span>Logo <small>(opsional)</small></span>
                <div class="logo-upload-row">
                  <label class="btn btn-ghost btn-sm" for="appLogoInput"><i data-icon="upload"></i>Pilih logo</label>
                  <input id="appLogoInput" type="file" accept="image/png,image/jpeg,image/webp" hidden>
                  <small class="muted">PNG, JPG, atau WebP · maks. 4 MB</small>
                </div>
                <div class="logo-upload-preview" id="appLogoPreview" hidden>
                  <img id="appLogoPreviewImage" alt="Pratinjau logo">
                  <span class="muted">Logo siap digunakan</span>
                  <button class="btn btn-ghost btn-sm" type="button" id="removeAppLogoBtn">Hapus</button>
                </div>
              </div>
              <label class="field"><span>Kategori aplikasi</span><select class="select" id="appCategory" required><option value="" selected disabled>Pilih kategori aplikasi</option><option value="commerce">E-commerce</option><option value="productivity">Produktivitas</option><option value="education">Edukasi</option><option value="food">Kuliner</option><option value="portfolio">Portofolio</option><option value="content">Konten &amp; komunitas</option></select></label>
              <label class="field"><span>Gaya desain</span><select class="select" id="appStyle" required><option value="" selected disabled>Pilih gaya desain</option><option value="modern">Modern &amp; bersih</option><option value="playful">Ceria &amp; ekspresif</option><option value="elegant">Elegan &amp; premium</option><option value="natural">Natural &amp; hangat</option><option value="minimal">Minimal &amp; profesional</option></select></label>
              <label class="field"><span>Struktur situs</span><select class="select" id="siteStructure" required><option value="multi_page" selected>Halaman terpisah</option><option value="single_page">Satu halaman (scroll)</option></select><small class="muted" id="siteStructureHint">Setiap halaman dibuka terpisah melalui navigasi.</small></label>
              <fieldset class="field option-field"><legend>Halaman atau bagian yang dibutuhkan</legend><small class="muted" id="pageOptionsPrompt">Pilih kategori aplikasi terlebih dahulu untuk melihat pilihan halaman.</small><div class="option-check-grid" id="pageOptions"></div><div class="custom-page-builder" id="customPageBuilder" hidden><div class="custom-page-heading"><span class="custom-page-plus" aria-hidden="true">+</span><div><strong>Tambah halaman atau bagian sendiri</strong><small class="muted">Buat halaman atau bagian lain sesuai kebutuhan aplikasi Anda.</small></div></div><div class="custom-page-input-row"><input class="input" id="customPageInput" type="text" maxlength="80" placeholder="Contoh: Harga, FAQ, Tim kami" aria-label="Nama halaman atau bagian custom"><button class="btn btn-ghost btn-sm" id="addCustomPageBtn" type="button">Tambah</button></div><small class="muted">Maksimal 12 halaman atau bagian termasuk pilihan di atas.</small><small class="custom-page-message" id="customPageMessage" role="status" aria-live="polite"></small></div></fieldset>
              <fieldset class="field option-field"><legend>Fitur untuk halaman yang dipilih</legend><small class="muted" id="featureOptionsPrompt">Pilih kategori dan halaman terlebih dahulu untuk melihat fitur yang sesuai.</small><div class="option-check-grid" id="featureOptions"></div></fieldset>
              <button class="btn btn-primary btn-block" id="recommendBtn" type="button" data-endpoint="{{ route('ai.palette') }}"><i data-icon="sparkles"></i>Generate Rekomendasi Palet</button>
            </div>

            <div class="panel-sec" id="recommendationSection" hidden>
              <h4>Rekomendasi Palet Warna</h4>
              <p class="muted" id="recommendationNote">Pilih satu palet untuk melanjutkan.</p>
              <div class="recommendation-list" id="recommendationList"></div>
              <div class="built-in-palette-section">
                <div class="built-in-palette-heading"><div><h5>Galeri Palet UIGenesis</h5><p class="muted" id="builtInPaletteNote">Palet pilihan yang disesuaikan dengan gaya desain Anda.</p></div><span class="palette-source-badge">Palet pilihan</span></div>
                <div class="recommendation-list built-in-palette-list" id="builtInPaletteGallery"></div>
                <div class="community-palette-editor" id="communityPaletteEditor" hidden></div>
              </div>
              <button class="btn btn-ghost btn-block" id="backToBriefBtn" type="button">Ubah kebutuhan aplikasi</button>
              <button class="btn btn-dark btn-block" id="prepareDesignBtn" type="button" data-save-endpoint="{{ route('palettes.store') }}" disabled>Generate Desain</button>
            </div>

            <div class="panel-sec" id="designSection" hidden>
              <h4>Periksa Ringkasan Kebutuhan</h4>
              <p class="muted">Pastikan informasi dan palet sudah sesuai sebelum membuat mockup. Anda bisa kembali untuk mengganti palet.</p>
              <div id="designSummary"></div>
              <button class="btn btn-ghost btn-block" id="backToPaletteBtn" type="button">Kembali pilih palet</button>
              <div class="mockup-progress" id="mockupProgress" hidden role="status" aria-live="polite">
                <div class="mockup-progress-head"><strong id="mockupProgressLabel">AI sedang menyusun desain</strong><span id="mockupProgressElapsed">00:00</span></div>
                <div class="mockup-progress-track"><span></span></div>
                <small>Proses AI berjalan. Waktu tampil dihitung sejak generate dimulai.</small>
              </div>
              <button class="btn btn-dark btn-block" id="buildAppBtn" type="button" data-ai-endpoint="{{ route('ai.mockup') }}">Generate Desain</button>
            </div>

            <div id="editControls" hidden>
            <div class="panel-sec">
              <h4>Edit Desain</h4>
              <label class="field"><span>Nama brand / website</span><input class="input" id="brandInput" maxlength="32" value="Nusantara"></label>
            </div>

            <div class="panel-sec">
              <h4>Jenis Website <small id="typeLabel">Landing Page</small></h4>
              <div class="type-grid" id="typeGrid"></div>
            </div>

            <div class="panel-sec">
              <h4>Palet Warna <small>Klik kotak untuk ubah</small></h4>
              <div class="swatches" id="swatches"></div>
              <div class="field">
                <span>Harmoni warna</span>
                <select class="select" id="harmonySelect"></select>
              </div>
              <div class="seg" id="modeSeg">
                <button data-mode="light" class="active">☀ Terang</button>
                <button data-mode="dark">☾ Gelap</button>
              </div>
              <button class="btn btn-dark btn-block" id="generateBtn"><i data-icon="shuffle"></i>Generate Palet <kbd style="opacity:.6;font-size:11px;margin-left:4px">Spasi</kbd></button>
            </div>

            <div class="panel-sec">
              <h4>Preset Palet</h4>
              <div class="preset-list" id="presetList"></div>
            </div>

            <div class="panel-sec">
              <h4>Gaya Visual</h4>
              <label class="field"><span>Font</span><select class="select" id="fontSelect"></select></label>
              <div class="field"><span>Sudut komponen</span><div class="seg" id="radiusSeg"></div></div>
            </div>

            <div class="panel-sec">
              <h4>Cek Kontras <small>WCAG 2.1</small></h4>
              <div class="contrast" id="contrastList"></div>
            </div>
            </div>
          </div>

        <div class="preview-wrap" id="mockupSection" hidden>
          <nav class="prototype-pages" id="prototypePages" aria-label="Navigasi halaman prototype"></nav>
          <div class="preview-toolbar">
            <button class="btn btn-ghost btn-sm" id="chooseAnotherTemplateBtn" type="button" hidden>← Pilih template lain</button>
            <div class="seg" id="deviceSeg">
              <button data-device="desktop" class="active" aria-label="Desktop"><i data-icon="desktop"></i><span class="hide-sm">Desktop</span></button>
              <button data-device="tablet" aria-label="Tablet"><i data-icon="tablet"></i><span class="hide-sm">Tablet</span></button>
              <button data-device="mobile" aria-label="Mobile"><i data-icon="mobile"></i><span class="hide-sm">Mobile</span></button>
            </div>
            <div class="acts">
              <label class="btn btn-ghost btn-sm canvas-color-tool" id="canvasColorTool" hidden>Warna utama<input type="color" id="canvasColorInput" aria-label="Ubah warna utama mockup"></label>
              <span class="muted" id="canvasEditHint" hidden>Klik teks pada mockup untuk mengubahnya</span>
              <button class="btn btn-ghost btn-sm" id="codeBtn" hidden><i data-icon="code"></i>Kode Warna</button>
              <button class="btn btn-ghost btn-sm" id="exportBtn" hidden><i data-icon="download"></i>Ekspor Kode</button>
              <button class="btn btn-ghost btn-sm" id="openBtn" title="Buka di tab baru" hidden><i data-icon="open"></i></button>
              <button class="btn btn-primary btn-sm" id="saveBtn" hidden><i data-icon="save"></i>Simpan Proyek</button>
              <button class="btn btn-ghost btn-sm" id="editMockupBtn" hidden><i data-icon="wand"></i>Edit di Mockup</button>
            </div>
          </div>
          <div class="stage">
            <div class="device" id="device" data-device="desktop">
              <div class="device-bar"><i></i><i></i><i></i><span class="url" id="deviceUrl">nusantara.id</span></div>
              <div class="device-screen"><div class="mk" id="mockup"></div></div>
            </div>
          </div>
        </div>
        </div>
      </section>

      <!-- ============ PROJECTS ============ -->
      <section class="view" id="view-projects">
        <div class="proj-toolbar">
          <div class="input-group"><i data-icon="search"></i><input class="input" id="projSearch" placeholder="Cari proyek…"></div>
          <div style="display:flex;gap:10px">
            <select class="select" id="projFilter" style="width:auto"><option value="">Semua jenis</option></select>
            <a href="#generator" class="btn btn-primary" id="newProjBtn"><i data-icon="plus"></i>Proyek Baru</a>
          </div>
        </div>
        <section class="card" id="draftProjectCard" hidden style="margin-bottom:18px">
          <div class="card-head" style="margin-bottom:10px"><h3>Draft belum disimpan</h3><span class="tag">Draft</span></div>
          <div id="draftProjectList"></div>
        </section>
        <div class="proj-grid" id="projGrid"></div>
      </section>

      <!-- ============ SETTINGS ============ -->
      <section class="view" id="view-settings">
        <div class="settings">
          <div class="card">
            <div class="card-head"><h3>Profil</h3></div>
            <form id="profileForm">
              <label class="field"><span>Nama lengkap</span><input class="input" id="setName" required></label>
              <label class="field"><span>Email</span><input class="input" id="setEmail" type="email" disabled></label>
              <label class="field"><span>Paket</span><input class="input" id="setPlan" disabled></label>
              <button class="btn btn-primary" type="submit">Simpan Perubahan</button>
            </form>
          </div>
          <div class="card">
            <div class="card-head"><h3>Data &amp; Akun</h3></div>
            <p style="color:var(--muted);font-size:14px;margin-bottom:16px">Ini adalah aplikasi demo. Semua data (akun, proyek, statistik) hanya disimpan di browser Anda melalui localStorage.</p>
            <div style="display:grid;gap:10px">
              <button class="btn btn-ghost" id="exportDataBtn"><i data-icon="download"></i>Unduh Semua Proyek (JSON)</button>
              <button class="btn btn-danger" id="resetBtn"><i data-icon="trash"></i>Hapus Semua Proyek</button>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</div>

<div class="modal-backdrop" id="logoutConfirmModal" role="dialog" aria-modal="true" aria-labelledby="logoutConfirmTitle" aria-describedby="logoutConfirmDescription">
  <div class="modal" style="width:min(420px,100%)">
    <div class="modal-head"><h3 id="logoutConfirmTitle">Konfirmasi Keluar</h3><button class="icon-btn" type="button" data-close aria-label="Tutup konfirmasi"><i data-icon="x"></i></button></div>
    <p class="muted" id="logoutConfirmDescription" style="margin:0 0 22px">Anda akan keluar dari akun UIGenesis. Apakah Anda yakin ingin melanjutkan?</p>
    <form method="POST" action="{{ route('logout') }}" class="modal-foot">
      @csrf
      <button class="btn btn-ghost" id="cancelLogoutBtn" type="button" data-close>Batal</button>
      <button class="btn btn-danger" type="submit"><i data-icon="logout"></i>Ya, keluar</button>
    </form>
  </div>
</div>

<div class="modal-backdrop" id="exportModal" role="dialog" aria-modal="true" aria-labelledby="exportTitle">
  <div class="modal" style="width:min(760px,100%)">
    <div class="modal-head"><h3 id="exportTitle">Ekspor Kode</h3><button class="icon-btn" type="button" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <p class="muted" style="margin:0 0 18px">Pilih format proyek untuk mengunduh ZIP dan melanjutkan pengembangan di editor kode.</p>
    <div class="export-framework-grid" id="exportFrameworkOptions">
      <article class="export-framework-card"><strong>HTML + CSS</strong><p class="muted">Situs statis tanpa dependency.</p><button class="btn btn-primary" type="button" data-framework="html">Unduh ZIP</button></article>
      <article class="export-framework-card"><strong>React + Vite</strong><p class="muted">Jalankan dengan npm install dan npm run dev.</p><button class="btn btn-primary" type="button" data-framework="react">Unduh ZIP</button></article>
      <article class="export-framework-card"><strong>Next.js</strong><p class="muted">Struktur App Router siap dikembangkan.</p><button class="btn btn-primary" type="button" data-framework="next">Unduh ZIP</button></article>
      <article class="export-framework-card"><strong>Laravel + Blade</strong><p class="muted">Paket view Blade, route, dan aset.</p><button class="btn btn-primary" type="button" data-framework="laravel">Unduh ZIP</button></article>
    </div>
    <p class="muted" style="margin:16px 0 0">Untuk GitHub, ekstrak ZIP di VS Code lalu push ke repository Anda.</p>
  </div>
</div>

<!-- ============ CODE MODAL ============ -->
<div class="modal-backdrop" id="codeModal" role="dialog" aria-modal="true" aria-labelledby="codeTitle">
  <div class="modal">
    <div class="modal-head"><h3 id="codeTitle">Kode Palet Warna</h3><button class="icon-btn" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <div class="seg" id="codeSeg">
      <button data-fmt="css" class="active">CSS Variables</button>
      <button data-fmt="tailwind">Tailwind</button>
      <button data-fmt="json">JSON</button>
    </div>
    <div class="code-box" id="codeBox"></div>
    <div class="modal-foot"><button class="btn btn-ghost" data-close>Tutup</button><button class="btn btn-primary" id="copyCodeBtn"><i data-icon="copy"></i>Salin Kode</button></div>
  </div>
</div>

<!-- ============ SAVE MODAL ============ -->
<div class="modal-backdrop" id="saveModal" role="dialog" aria-modal="true" aria-labelledby="saveTitle">
  <div class="modal" style="width:min(440px,100%)">
    <div class="modal-head"><h3 id="saveTitle">Simpan Proyek</h3><button class="icon-btn" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
    <form id="saveForm" style="display:grid;gap:16px">
      <label class="field"><span>Nama proyek</span><input class="input" id="saveName" required maxlength="60"></label>
      <label style="display:flex;gap:8px;align-items:center;font-size:14px" id="saveAsNewWrap"><input type="checkbox" id="saveAsNew"> Simpan sebagai proyek baru</label>
      <div class="modal-foot"><button type="button" class="btn btn-ghost" data-close>Batal</button><button class="btn btn-primary" type="submit"><i data-icon="save"></i>Simpan</button></div>
    </form>
  </div>
</div>

<div class="modal-backdrop" id="upgradeModal" role="dialog" aria-modal="true" aria-labelledby="upgradeTitle">
  <div class="modal" style="width:min(760px,100%)">
    <div class="modal-head"><h3 id="upgradeTitle">Paket Pro UIGenesis</h3><button class="icon-btn" data-close aria-label="Tutup"><i data-icon="x"></i></button></div>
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
        <button class="btn btn-primary" type="button" data-buy-plan="Pro" style="margin-top:auto">Pilih Pro</button>
      </section>
      <section style="border:1px solid var(--line);border-radius:16px;padding:20px;display:flex;flex-direction:column">
        <h4 style="margin:0 0 6px">Studio <span class="muted" style="font-size:12px;font-weight:500">(rancangan)</span></h4>
        <p style="font-size:26px;font-weight:800;margin:4px 0 14px">Rp149.000 <span class="muted" style="font-size:14px;font-weight:500">/ bulan</span></p>
        <ul class="muted" style="margin:0 0 20px;padding-left:20px;line-height:1.8">
          <li>Semua fitur Pro</li>
          <li>Ruang kerja bersama untuk tim</li>
          <li>Berbagi dan kolaborasi pada proyek</li>
        </ul>
        <button class="btn btn-primary" type="button" data-buy-plan="Studio" style="margin-top:auto">Pilih Studio</button>
      </section>
    </div>
    <p class="muted" id="planPurchaseNotice" role="status" hidden style="margin:16px 0 0">Pembelian belum tersedia. Pembayaran belum terhubung ke aplikasi.</p>
    <div class="modal-foot"><button class="btn btn-ghost" data-close>Tutup</button></div>
  </div>
</div>

<script>
  window.UIGENESIS_USER = @json($user);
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
