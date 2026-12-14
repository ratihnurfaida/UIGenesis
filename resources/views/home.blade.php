<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>UIGenesis — Palet warna &amp; mockup website</title>
  <meta name="description" content="Tentukan palet warna, pilih template atau buat mockup website dengan AI, lalu sesuaikan hasilnya.">
  <link rel="icon" type="image/svg+xml" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <meta name="theme-color" content="#1e0310">
  <meta property="og:type" content="website">
  <meta property="og:title" content="UIGenesis — Palet warna &amp; mockup website">
  <meta property="og:description" content="Pilih template atau buat desain dengan AI. Atur warna, tinjau, dan sesuaikan mockup website.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
</head>
<body class="home-theme">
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


<header id="siteNav" class="nav">
  <div class="wrap">
    <a href="{{ route('home') }}" class="brand" aria-label="UIGenesis, beranda"><svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg>UIGenesis</a>
    <nav class="nav-links" aria-label="Navigasi utama">
      <a href="#pilihan">Mulai desain</a>
      <a href="#fitur">Fitur</a>
      <a href="#palet">Palet warna</a>
    </nav>
    <div class="nav-cta">
      @if($account)
        <details class="tw:relative tw:list-none">
          <summary class="tw:flex tw:cursor-pointer tw:list-none tw:items-center tw:gap-2.5 tw:rounded-full tw:border tw:border-white/15 tw:bg-white/[.07] tw:px-2.5 tw:py-1.5 tw:text-sm tw:font-semibold tw:text-white tw:transition hover:tw:border-white/25 hover:tw:bg-white/10 focus-visible:tw:outline-none focus-visible:tw:ring-2 focus-visible:tw:ring-[#f0a5ba]/70">
            <span class="tw:grid tw:size-8 tw:place-items-center tw:rounded-full tw:bg-[linear-gradient(145deg,#d6336a,#9c1d40)] tw:text-xs tw:font-bold tw:text-white tw:shadow-[inset_0_1px_0_rgba(255,255,255,.28)]">{{ strtoupper(substr($account['name'] ?? 'U', 0, 1)) }}</span>
            <span class="tw:max-w-32 tw:truncate">{{ $account['name'] ?? 'Akun saya' }}</span>
            <svg class="tw:size-3.5 tw:text-white/55 tw:transition-transform tw:[details[open]_&]:rotate-180" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 7.5 5 5 5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </summary>
          <div class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2.5 tw:w-[min(260px,calc(100vw-32px))] tw:overflow-hidden tw:rounded-2xl tw:border tw:border-white/12 tw:bg-[#210511] tw:shadow-[0_22px_55px_rgba(0,0,0,.45)] tw:ring-1 tw:ring-black/20">
            <div class="tw:border-b tw:border-white/10 tw:px-4 tw:py-3.5">
              <span class="tw:mb-1 tw:block tw:text-[10px] tw:font-bold tw:uppercase tw:tracking-[.13em] tw:text-[#f0a5ba]/75">Akun aktif</span>
              <strong class="tw:block tw:truncate tw:text-sm tw:font-semibold tw:text-white">{{ $account['name'] ?? 'Akun saya' }}</strong>
              <span class="tw:mt-0.5 tw:block tw:truncate tw:text-xs tw:text-white/55">{{ $account['email'] ?? '' }}</span>
            </div>
            <div class="tw:grid tw:gap-1 tw:p-1.5">
            <a href="{{ route('dashboard') }}" class="tw:flex tw:items-center tw:gap-3 tw:rounded-xl tw:px-3 tw:py-2.5 tw:text-[13px] tw:font-semibold tw:text-white/85 tw:transition hover:tw:bg-white/[.08] hover:tw:text-white">
              <svg class="tw:size-4 tw:text-[#f0a5ba]" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="2.5" y="3" width="15" height="14" rx="2.5" stroke="currentColor" stroke-width="1.5"/><path d="M2.5 7h15M7 7v10" stroke="currentColor" stroke-width="1.5"/></svg>
              Buka dashboard
            </a>
            <form method="POST" action="{{ route('logout') }}">
              @csrf
              <button type="submit" class="tw:flex tw:w-full tw:cursor-pointer tw:items-center tw:gap-3 tw:rounded-xl tw:border-0 tw:bg-transparent tw:px-3 tw:py-2.5 tw:text-left tw:text-[13px] tw:font-semibold tw:text-white/65 tw:transition hover:tw:bg-[#c42a55]/15 hover:tw:text-[#ffb1c4]">
                <svg class="tw:size-4" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M8 17H4.5A1.5 1.5 0 0 1 3 15.5v-11A1.5 1.5 0 0 1 4.5 3H8m4 11 4-4-4-4m4 4H7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                Keluar akun
              </button>
            </form>
            </div>
          </div>
        </details>
      @else
        <a href="{{ route('login') }}" class="btn btn-ghost">Masuk</a>
        <a href="{{ route('register') }}" class="btn btn-gloss">Coba gratis</a>
      @endif
    </div>
  </div>
</header>

<main>
  <section class="hero">
    <div class="wrap">
      <h1>Pilih warnanya. UIGenesis bangun tampilannya.</h1>
      <p class="lead">Tentukan palet warna brand Anda, lalu lihat langsung bagaimana warna itu tampil di landing page, toko online, blog, portofolio, hingga dashboard aplikasi.</p>
    </div>
  </section>

  <section id="pilihan" class="flow" aria-label="Pilih cara membuat desain">
    <div class="wrap">
      <div class="flow-grid">
        <button type="button" data-flow-card="template" class="flow-card">
          <span class="flow-media">
            <svg viewBox="0 0 320 180" aria-hidden="true" focusable="false">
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
              <g class="art-lift">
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
            </svg>
            <span class="flow-tag">Template siap pakai</span>
          </span>
          <span class="flow-body">
            <b>Pilih template</b>
            <span class="flow-desc">Mulai dari desain yang sudah tertata, lalu sesuaikan warnanya.</span>
            <span class="flow-cta"><span>Jelajahi template</span><span class="go" aria-hidden="true">→</span></span>
          </span>
        </button>

        <button type="button" data-flow-card="ai" class="flow-card">
          <span class="flow-media">
            <svg viewBox="0 0 320 180" aria-hidden="true" focusable="false">
              <!-- kotak prompt -->
              <rect x="22" y="40" width="276" height="42" rx="12" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-opacity=".28"/>
              <path d="M42 52l2.6 7.4L52 62l-7.4 2.6L42 72l-2.6-7.4L32 62l7.4-2.6Z" fill="#f6cdd8"/>
              <text class="art-text" x="62" y="65">Toko kopi dengan menu online<tspan class="caret" dx="2">|</tspan></text>
              <!-- penghubung -->
              <path d="M160 82v12" stroke="#f6cdd8" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="2 3" stroke-linecap="round"/>
              <!-- hasil -->
              <g class="art-float">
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
            </svg>
            <span class="flow-tag">Didukung AI</span>
          </span>
          <span class="flow-body">
            <b>Generate dengan AI</b>
            <span class="flow-desc">Ceritakan kebutuhan Anda, AI menyusun mockup website-nya.</span>
            <span class="flow-cta"><span>Mulai dengan AI</span><span class="go" aria-hidden="true">→</span></span>
          </span>
        </button>
      </div>
    </div>
  </section>

  <section id="galeri" class="section tw:pt-0">
    <div class="wrap">
      <div class="tw:mb-7 tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
        <div class="section-head tw:m-0">
          <span class="tw:mb-2 tw:block tw:text-[11px] tw:font-bold tw:uppercase tw:tracking-[.16em] tw:text-[#f0a5ba]">Dibuat dari template UIGenesis</span>
          <h2>Contoh tampilan website</h2>
          <p>Pratinjau langsung dari beberapa template yang tersedia.</p>
        </div>
        <a href="#pilihan" class="tw:inline-flex tw:items-center tw:gap-2 tw:rounded-full tw:border tw:border-white/15 tw:px-4 tw:py-2 tw:text-[13px] tw:font-semibold tw:text-white/80 tw:transition hover:tw:border-white/30 hover:tw:bg-white/[.06] hover:tw:text-white">Jelajahi template <span aria-hidden="true">→</span></a>
      </div>
      <div class="template-gallery tw:grid tw:grid-cols-3 tw:gap-5 max-[960px]:tw:grid-cols-2 max-[640px]:tw:grid-cols-1">
        <button type="button" class="template-example" data-flow-card="template" data-template-preview="ecommerce" aria-label="Jelajahi template E-Commerce">
          <span class="template-preview"><iframe title="Pratinjau template E-Commerce" loading="lazy" sandbox="allow-same-origin"></iframe><span class="template-preview-label">E-COMMERCE</span></span>
          <span class="template-example-footer"><span><b>E-Commerce</b><small>Toko online</small></span><span class="template-example-arrow" aria-hidden="true">↗</span></span>
        </button>
        <button type="button" class="template-example" data-flow-card="template" data-template-preview="blog" aria-label="Jelajahi template Blog">
          <span class="template-preview"><iframe title="Pratinjau template Blog" loading="lazy" sandbox="allow-same-origin"></iframe><span class="template-preview-label">BLOG &amp; EDITORIAL</span></span>
          <span class="template-example-footer"><span><b>Blog</b><small>Artikel &amp; editorial</small></span><span class="template-example-arrow" aria-hidden="true">↗</span></span>
        </button>
        <button type="button" class="template-example" data-flow-card="template" data-template-preview="saas" aria-label="Jelajahi template Dashboard App">
          <span class="template-preview"><iframe title="Pratinjau template Dashboard App" loading="lazy" sandbox="allow-same-origin"></iframe><span class="template-preview-label">APLIKASI</span></span>
          <span class="template-example-footer"><span><b>Dashboard App</b><small>Produk digital</small></span><span class="template-example-arrow" aria-hidden="true">↗</span></span>
        </button>
      </div>
    </div>
  </section>

  <section id="cara-kerja" class="section tw:pt-0">
    <div class="wrap">
      <div class="section-head"><span class="tw:mb-2 tw:block tw:text-[11px] tw:font-bold tw:uppercase tw:tracking-[.16em] tw:text-[#f0a5ba]">Dari ide hingga siap dikembangkan</span><h2>Cara kerja</h2><p>Ikuti alur sederhana ini untuk menyusun, mencoba, dan membawa desainmu ke tahap berikutnya.</p></div>
      <ol class="cards steps-grid">
        <li class="card step"><span class="step-index"><b>01</b><span>Mulai</span></span><b class="step-title">Pilih cara membuat</b><span class="step-copy">Gunakan template yang tersedia atau ceritakan ide website-mu ke generator AI.</span><span class="step-note">Template siap pakai · Generate dengan AI</span></li>
        <li class="card step"><span class="step-index"><b>02</b><span>Susun</span></span><b class="step-title">Tentukan kebutuhan</b><span class="step-copy">Pilih kategori, gaya, halaman, dan fitur yang ingin dimasukkan ke dalam website.</span><span class="step-note">Struktur halaman dan fitur</span></li>
        <li class="card step"><span class="step-index"><b>03</b><span>Sesuaikan</span></span><b class="step-title">Atur tampilan</b><span class="step-copy">Pilih palet warna dan gaya visual, lalu lihat hasilnya langsung pada pratinjau.</span><span class="step-note">Warna · Tipografi · Bentuk</span></li>
        <li class="card step"><span class="step-index"><b>04</b><span>Uji</span></span><b class="step-title">Edit dan coba</b><span class="step-copy">Ubah teks, gambar, atau posisi elemen. Coba navigasi prototipe antarhalaman.</span><span class="step-note">Editor langsung · Prototipe</span></li>
        <li class="card step"><span class="step-index"><b>05</b><span>Simpan</span></span><b class="step-title">Lanjutkan atau ekspor</b><span class="step-copy">Simpan sebagai proyek untuk dilanjutkan, lalu ekspor hasil desain saat siap.</span><span class="step-note">Draft · Proyek · Ekspor HTML</span></li>
      </ol>
    </div>
  </section>

  <section id="fitur" class="section tw:py-6 tw:pb-14">
  <div class="wrap">
    <div class="section-head">
      <h2>Fitur UIGenesis</h2>
      <p>Dari memilih template sampai mengekspor hasil desain.</p>
    </div>
    <div class="features">
        <div class="feature"><span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/></svg></span><b>17 template</b><span>Untuk beragam jenis website.</span></div>
        <div class="feature"><span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.8-.5-1.2-.3-.4-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4c0-4.4-4-8.3-9-8.3Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/></svg></span><b>Palet warna</b><span>Lihat warna langsung di pratinjau.</span></div>
        <div class="feature"><span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg></span><b>Editor mockup</b><span>Sesuaikan tampilan sesuai kebutuhan.</span></div>
        <div class="feature"><span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg></span><b>Simpan &amp; ekspor</b><span>Lanjutkan ke tahap pengembangan.</span></div>
      </div>
    </div>
  </section>

  <section id="palet" class="section tw:pt-6">
    <div class="wrap">
      <div class="palette-top">
        <div class="section-head">
          <h2>Palet pilihan</h2>
          <p>Pilih palet untuk langsung mencobanya di generator.</p>
        </div>
        <a href="#pilihan" class="link-rose">Mulai desain →</a>
      </div>
      <div id="paletteGrid"></div>
    </div>
  </section>

  <section id="faq" class="section">
    <div class="wrap faq">
      <div class="section-head"><h2>Pertanyaan umum</h2></div>
      <details><summary>Apa bedanya template dan AI?</summary><p>Template memakai desain yang sudah tertata. AI menyusun mockup dari deskripsimu.</p></details>
      <details><summary>Apakah warnanya bisa diganti?</summary><p>Bisa. Pilih palet dan lihat langsung di pratinjau.</p></details>
      <details><summary>Apakah hasilnya bisa disimpan?</summary><p>Bisa disimpan dan diekspor untuk tahap pengembangan.</p></details>
    </div>
  </section>

</main>

<footer class="footer">
  <div class="wrap">
    <span class="brand"><svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg>UIGenesis</span>
    <span>© <span id="year"></span> UIGenesis</span>
    <nav>
      @if($account)
        <a href="{{ route('dashboard') }}">Dashboard</a>
      @else
        <a href="{{ route('login') }}">Masuk</a><a href="{{ route('register') }}">Daftar</a>
      @endif
    </nav>
  </div>
</footer>

<script>window.UIGENESIS_AUTHENTICATED = @json(session()->has('uig_user'));</script>
<script src="{{ asset('assets/js/app.js') }}?v={{ filemtime(public_path('assets/js/app.js')) }}"></script><script src="{{ asset('assets/js/mockups.js') }}"></script>
<script>
(function(){
  document.getElementById('year').textContent=new Date().getFullYear();
  const dest=window.UIGENESIS_AUTHENTICATED?'{{ route('dashboard') }}#generator':'{{ route('login') }}';

  const grid=document.getElementById('paletteGrid');
  grid.innerHTML=PRESETS.map((p,i)=>`<button type="button" class="pal" data-i="${i}" aria-label="Gunakan palet ${p.name}"><span class="sw">${COLOR_ROLES.map(r=>`<i style="background:${p.colors[r.key]}" title="${r.label} ${p.colors[r.key]}"></i>`).join('')}</span><span class="meta"><b>${p.name}</b><span>Coba →</span></span></button>`).join('');
  grid.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;Store.set('uig_pending_palette',{colors:PRESETS[b.dataset.i].colors});location.href=dest;});

  const previewBrands = { ecommerce: 'Rona Studio', blog: 'Ruang Cerita', saas: 'Arunika' };
  document.querySelectorAll('[data-template-preview]').forEach(frameHost => {
    const key = frameHost.dataset.templatePreview;
    const template = TEMPLATES[key];
    const frame = frameHost.querySelector('iframe');
    if (!template || !frame) return;
    const previewState = { type: key, mode: 'light', colors: { ...PRESETS[0].colors }, font: 'Inter', radius: 'soft', logo: null };
    const page = template.render(previewBrands[key], previewState);
    frame.srcdoc = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="${fontHref(previewState.font)}"><style>${MOCKUP_CSS}</style><style>html,body{margin:0;min-height:100%;overflow:hidden}body{width:100%}</style></head><body><div class="mk" style="${mockupVars(previewState)}">${page}</div></body></html>`;
  });

  // Kartu pilihan: sekali klik langsung lanjut
  document.querySelectorAll('[data-flow-card]').forEach(card=>{
    card.addEventListener('click',()=>{Store.set('uig_pending_generation_mode',card.dataset.flowCard);location.href=dest;});
    card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect();card.style.setProperty('--mx',(e.clientX-r.left)+'px');card.style.setProperty('--my',(e.clientY-r.top)+'px');});
  });
})();
</script>
</body>
</html>
