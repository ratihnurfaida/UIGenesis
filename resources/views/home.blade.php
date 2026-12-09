<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>UIGenesis — Palet Warna &amp; Mockup UI Instan</title>
  <meta name="description" content="UIGenesis membantu Anda menentukan palet warna dan langsung menghasilkan mockup UI website: landing page, e-commerce, blog, portofolio, dan dashboard.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Montserrat:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/style.css') }}?v={{ filemtime(public_path('assets/css/style.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
</head>
<body>

<header class="site-nav tw:sticky tw:top-0 tw:z-50 tw:border-b tw:border-transparent tw:bg-white/80 tw:backdrop-blur-xl" id="siteNav">
  <div class="tw:mx-auto tw:w-[calc(100%-32px)] tw:max-w-[1180px] tw:flex tw:h-[70px] tw:items-center tw:justify-between tw:gap-4">
    <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:text-[19px] tw:font-extrabold tw:tracking-[-.02em] tw:[&_b]:text-[var(--brand)]"><span class="tw:grid tw:size-[34px] tw:place-items-center tw:rounded-[10px] tw:bg-[conic-gradient(from_200deg,var(--brand),var(--brand-2),var(--brand-3),var(--brand))] tw:font-[var(--font)] tw:text-[23px] tw:font-extrabold tw:leading-none tw:text-white" aria-hidden="true">G</span><span>UI<b>Genesis</b></span></a>
    <nav class="nav-links tw:flex tw:gap-7 tw:text-sm tw:font-semibold tw:text-[var(--ink-2)] tw:max-[960px]:hidden">
      <a href="#fitur">Fitur</a>
      <a href="#cara-kerja">Cara Kerja</a>
      <a href="#palet">Palet</a>
      <a href="#mulai">Mulai</a>
    </nav>
    <div class="nav-actions tw:flex tw:gap-2.5" id="navActions">
      <a href="{{ route('login') }}" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe]">Masuk</a>
      <a href="{{ route('register') }}" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0]">Coba Gratis</a>
    </div>
  </div>
</header>

<section class="hero tw:relative tw:overflow-hidden tw:py-[72px] tw:pb-10">
  <div class="tw:mx-auto tw:w-[calc(100%-32px)] tw:max-w-[1180px] hero-grid tw:grid tw:grid-cols-[1.02fr_1fr] tw:items-center tw:gap-14 tw:max-[960px]:grid-cols-1">
    <div>
      <span class="pill"><span>Gratis</span>5 template · koleksi lengkap di paket Pro</span>
      <h1 class="tw:my-[22px] tw:mb-5 tw:text-[clamp(38px,5.2vw,66px)] tw:leading-[1.04] tw:font-normal tw:tracking-[-.035em]">Pilih warnanya,<br><span class="grad-text">UIGenesis</span> bangun tampilannya.</h1>
      <p class="lead tw:max-w-[540px] tw:text-lg tw:text-[var(--muted)]">Tentukan palet warna brand Anda, lalu lihat langsung bagaimana warna itu hidup di landing page, toko online, blog, portofolio, hingga dashboard aplikasi.</p>
      <div class="hero-cta tw:mt-[30px] tw:flex tw:flex-wrap tw:gap-3">
        <a href="{{ route('register') }}" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-white tw:shadow-[0_8px_20px_-8px_rgba(109,74,255,.7)] hover:tw:bg-[#5a37f0] tw:rounded-[14px] tw:px-[26px] tw:py-[15px] tw:text-[15px]"><i data-icon="sparkles"></i>Mulai Mendesain</a>
        <a href="#palet" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[14px] tw:px-[26px] tw:py-[15px] tw:text-[15px]">Lihat Galeri</a>
      </div>
      <div class="hero-meta tw:mt-[38px] tw:flex tw:flex-wrap tw:gap-7">
        <div><strong>17</strong>Template website</div>
        <div><strong>8</strong>Preset palet</div>
        <div><strong>AA/AAA</strong>Hasil cek kontras</div>
      </div>
    </div>

    <div class="hero-visual" aria-label="Pratinjau mockup website dengan palet warna yang berubah">
      <div class="laptop-photo">
        <img src="{{ asset('assets/images/laptop-screen.jpg') }}" alt="Laptop dengan layar kosong untuk pratinjau mockup" fetchpriority="high">
        <div class="laptop-screen">
          <div class="hv-window">
            <div class="hv-bar"><i></i><i></i><i></i><span>uigenesis.app/pratinjau</span></div>
            <div class="hv-body" id="hvBody">
              <div class="hv-nav"><b></b><div><i></i><i></i><i></i></div><em></em></div>
              <div class="hv-hero">
                <div class="hv-lines"><strong>Mulai dari warna,<br>jadi tampilan website.</strong><i></i><i class="sm"></i><div class="btns"><b></b><b></b></div></div>
                <div class="hv-img"></div>
              </div>
              <div class="hv-cards"><div><i></i><b></b></div><div><i></i><b></b></div><div><i></i><b></b></div></div>
            </div>
          </div>
        </div>
      </div>
      <div class="hv-palette" id="hvPalette" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><span id="hvName">Pastel Bloom</span></div>
      <div class="hv-chip"><i></i>Studio warna &amp; mockup website</div>
    </div>
  </div>

  <div class="tw:mx-auto tw:w-[calc(100%-32px)] tw:max-w-[1180px] logos tw:pt-10 tw:pb-2.5 tw:text-center">
    <p>Dipercaya desainer &amp; developer dari</p>
    <div class="row"><span>Arunika</span><span>Bumiraya</span><span>Kalpa Studio</span><span>Nirmala</span><span>Sagara Labs</span></div>
  </div>
</section>

<section class="section tw:py-[90px] tw:max-[640px]:py-16" id="fitur">
  <div class="tw:mx-auto tw:w-[calc(100%-32px)] tw:max-w-[1180px]">
    <div class="section-head">
      <span class="eyebrow">Fitur</span>
      <h2>Semua yang Anda butuhkan untuk eksplorasi visual</h2>
      <p>Buat palet, susun mockup, simpan proyek, lalu ekspor hasilnya.</p>
    </div>
    <div class="feature-grid tw:grid tw:grid-cols-3 tw:gap-5 tw:max-[960px]:grid-cols-1">
      <div class="feature"><div class="ic" style="background:#efeaff;color:#6d4aff"><i data-icon="palette"></i></div><h3>Generator Palet Cerdas</h3><p>Buat palet otomatis berdasarkan harmoni warna: analog, komplementer, triadik, split, atau monokrom. Kunci warna favorit Anda.</p></div>
      <div class="feature"><div class="ic" style="background:#e5f8f5;color:#00a891"><i data-icon="layout"></i></div><h3>Template &amp; Mockup AI</h3><p>Pilih dari 17 template atau isi kebutuhan aplikasi agar AI menyusun halaman berdasarkan kategori, fitur, dan halaman pilihan Anda.</p></div>
      <div class="feature"><div class="ic" style="background:#fff0eb;color:#ff7a59"><i data-icon="contrast"></i></div><h3>Periksa Kontras Warna</h3><p>Di editor mockup, lihat rasio beberapa pasangan warna teks dan latar beserta hasil seperti AA, AAA, atau belum memenuhi.</p></div>
      <div class="feature"><div class="ic" style="background:#fff6df;color:#c98a00"><i data-icon="desktop"></i></div><h3>Pratinjau Ukuran Layar</h3><p>Lihat mockup dalam tampilan desktop, tablet, atau mobile langsung dari generator.</p></div>
      <div class="feature"><div class="ic" style="background:#e8f1ff;color:#2563eb"><i data-icon="code"></i></div><h3>Ekspor Proyek &amp; Kode Warna</h3><p>Unduh proyek sebagai ZIP HTML + CSS, React + Vite, Next.js, atau Laravel + Blade. Salin palet sebagai CSS variables, Tailwind, atau JSON.</p></div>
      <div class="feature"><div class="ic" style="background:#ffe9f3;color:#db2777"><i data-icon="folder"></i></div><h3>Kelola Proyek</h3><p>Simpan proyek, cari berdasarkan nama, filter menurut template, lalu buka kembali dari dashboard.</p></div>
    </div>
  </div>
</section>

<section class="section tw:py-[90px] tw:pt-5 tw:max-[640px]:py-16" id="cara-kerja">
  <div class="tw:mx-auto tw:w-[calc(100%-32px)] tw:max-w-[1180px]">
    <div class="section-head">
      <span class="eyebrow">Cara Kerja</span>
      <h2>Buat mockup dalam tiga langkah</h2>
    </div>
    <div class="steps tw:grid tw:grid-cols-3 tw:gap-5 tw:max-[960px]:grid-cols-1">
      <div class="step"><h3>Isi kebutuhan aplikasi</h3><p>Tulis nama aplikasi, pilih kategori dan gaya desain, lalu tentukan halaman serta fitur yang dibutuhkan.</p></div>
      <div class="step"><h3>Pilih palet dan buat mockup</h3><p>Pilih palet dari rekomendasi atau galeri. Setelah itu, AI membuat mockup berdasarkan kebutuhan dan pilihan Anda.</p></div>
      <div class="step"><h3>Edit, simpan, atau unduh</h3><p>Sesuaikan tampilan mockup, simpan sebagai proyek, lalu unduh hasilnya dalam format HTML atau salin kode palet.</p></div>
    </div>
  </div>
</section>

<section class="section tw:py-[90px] tw:pt-5 tw:max-[640px]:py-16" id="palet">
  <div class="tw:mx-auto tw:w-[calc(100%-32px)] tw:max-w-[1180px]">
    <div class="section-head">
      <span class="eyebrow">Inspirasi Palet</span>
      <h2>Mulai dari palet pilihan kami</h2>
      <p>Klik salah satu palet untuk langsung membukanya di generator.</p>
    </div>
    <div class="palette-grid tw:grid tw:grid-cols-4 tw:gap-[18px] tw:max-[640px]:grid-cols-1" id="paletteGrid"></div>
  </div>
</section>

<section class="section tw:py-[90px] tw:pt-5 tw:max-[640px]:py-16" id="mulai">
  <div class="tw:mx-auto tw:w-[calc(100%-32px)] tw:max-w-[1180px]">
    <div class="cta-band">
      <h2>Siap mewujudkan ide visual Anda?</h2>
      <p>Buat akun gratis dan mulai ubah inspirasi warna menjadi rancangan website.</p>
      <a href="{{ route('register') }}" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[#cfcfe0] hover:tw:bg-[#fbfbfe] tw:rounded-[14px] tw:px-[26px] tw:py-[15px] tw:text-[15px]"><i data-icon="rocket"></i>Mulai Gratis</a>
    </div>
  </div>
</section>

<footer class="footer tw:mt-0 tw:py-16 tw:pb-6">
  <div class="tw:mx-auto tw:w-[calc(100%-32px)] tw:max-w-[1180px]">
    <div class="footer-main tw:grid tw:grid-cols-[minmax(260px,1.6fr)_repeat(2,minmax(140px,.7fr))] tw:gap-12 tw:pb-12 tw:max-[640px]:grid-cols-2 tw:max-[640px]:gap-x-5 tw:max-[640px]:gap-y-8">
      <div class="footer-brand">
        <a href="{{ route('home') }}" class="tw:flex tw:items-center tw:gap-2.5 tw:text-[19px] tw:font-extrabold tw:tracking-[-.02em] tw:[&_b]:text-[var(--brand)]"><span class="tw:grid tw:size-[34px] tw:place-items-center tw:rounded-[10px] tw:bg-[conic-gradient(from_200deg,var(--brand),var(--brand-2),var(--brand-3),var(--brand))] tw:font-[var(--font)] tw:text-[23px] tw:font-extrabold tw:leading-none tw:text-white" aria-hidden="true">G</span><span>UI<b>Genesis</b></span></a>
        <p>Temukan palet warna dan buat mockup website sesuai ide Anda.</p>
        <a class="footer-cta" href="{{ route('register') }}">Mulai gratis <span aria-hidden="true">→</span></a>
      </div>
      <div class="footer-links">
        <h3>Jelajahi</h3>
        <nav aria-label="Jelajahi UIGenesis"><a href="#fitur">Fitur</a><a href="#cara-kerja">Cara Kerja</a><a href="#palet">Inspirasi Palet</a></nav>
      </div>
      <div class="footer-links">
        <h3>Akun</h3>
        <nav aria-label="Akun UIGenesis"><a href="{{ route('login') }}">Masuk</a><a href="{{ route('register') }}">Buat akun gratis</a></nav>
      </div>
    </div>
    <div class="footer-bottom tw:flex tw:justify-between tw:gap-4 tw:border-t tw:border-[rgba(40,36,56,.12)] tw:pt-5 tw:text-xs tw:text-[var(--muted)] tw:max-[640px]:flex-col"><span>© <span id="year"></span> UIGenesis</span><span>Eksplorasi warna dan mockup website.</span></div>
  </div>
</footer>

<script>window.UIGENESIS_AUTHENTICATED = @json(session()->has('uig_user'));</script>
<script src="{{ asset('assets/js/app.js') }}"></script>
<script src="{{ asset('assets/js/mockups.js') }}"></script>
<script>
  (function () {
    document.getElementById('year').textContent = new Date().getFullYear();

    // Nav state
    const nav = document.getElementById('siteNav');
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    // Palette showcase
    const grid = document.getElementById('paletteGrid');
    grid.innerHTML = PRESETS.map((p, i) => `
      <button class="palette-card" data-i="${i}">
        <div class="sw">${COLOR_ROLES.map(r => `<i style="background:${p.colors[r.key]}" title="${r.label} ${p.colors[r.key]}"></i>`).join('')}</div>
        <div class="meta"><b>${p.name}</b><span>Coba →</span></div>
      </button>`).join('');
    grid.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      Store.set('uig_pending_palette', { colors: PRESETS[b.dataset.i].colors });
      location.href = window.UIGENESIS_AUTHENTICATED ? '{{ route('dashboard') }}#generator' : '{{ route('login') }}';
    });

    // Hero: cycle through palettes on the live mini-mockup
    const body = document.getElementById('hvBody');
    const chips = [...document.querySelectorAll('#hvPalette i')];
    const name = document.getElementById('hvName');
    const light = [
      { name: 'Pastel Bloom', colors: { primary: '#9B79E8', secondary: '#8FDDE2', accent: '#FF8FAF', background: '#FFF9FC', text: '#282438', warm: '#FFC28C' } },
      { name: 'Langit Pagi', colors: { primary: '#7D8FE8', secondary: '#9BE0DC', accent: '#FFACB9', background: '#F7FAFF', text: '#24283A', warm: '#FFD1A6' } },
      { name: 'Peach Studio', colors: { primary: '#A17FE0', secondary: '#8ED7D2', accent: '#FF9C9D', background: '#FFFAF7', text: '#302538', warm: '#FFC37D' } },
      { name: 'Lavender Air', colors: { primary: '#9577E7', secondary: '#99D9F0', accent: '#F58FC1', background: '#FBF9FF', text: '#29253A', warm: '#FFD0A1' } }
    ];
    let k = 0;
    function apply(p) {
      const c = p.colors;
      body.style.setProperty('--hv-p', c.primary);
      body.style.setProperty('--hv-s', c.secondary);
      body.style.setProperty('--hv-a', c.accent);
      body.style.setProperty('--hv-bg', c.background);
      body.style.setProperty('--hv-tx', c.text);
      const swatches = [c.primary, c.accent, c.warm, c.secondary, c.text];
      chips.forEach((ch, n) => { ch.style.background = swatches[n]; ch.title = swatches[n]; });
      name.textContent = p.name;
    }
    apply(light[0]);
    setInterval(() => { k = (k + 1) % light.length; apply(light[k]); }, 3200);
  })();
</script>
</body>
</html>
