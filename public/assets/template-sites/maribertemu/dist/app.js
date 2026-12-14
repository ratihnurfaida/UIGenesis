(() => {
  const projects = window.PORTOFOLIO_PROYEK || [];
  const pressQuotes = window.PORTOFOLIO_PERS || [];

  // Sticky floating header scroll elevation
  const floatingHeader = document.querySelector('[data-floating-header]');
  if (floatingHeader) {
    window.addEventListener(
      'scroll',
      () => {
        floatingHeader.classList.toggle('is-scrolled', window.scrollY > 20);
      },
      { passive: true }
    );
  }

  // Mobile navigation drawer
  const menuBtn = document.querySelector('[data-mobile-toggle]');
  const mobileDrawer = document.querySelector('[data-mobile-drawer]');
  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  // Hero ambient motion toggle
  const heroBanner = document.querySelector('[data-hero-banner]');
  const pauseBtn = document.querySelector('[data-hero-pause]');
  if (heroBanner && pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      const animating = heroBanner.classList.toggle('is-animating');
      pauseBtn.setAttribute('aria-pressed', String(animating));
      pauseBtn.setAttribute('aria-label', animating ? 'Jeda gerakan latar' : 'Putar gerakan latar');
      pauseBtn.innerHTML = animating
        ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="5" height="16"/><rect x="14" y="4" width="5" height="16"/></svg>'
        : '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>';
    });
  }

  // Lightbox Modal
  const lightbox = document.querySelector('[data-lightbox]');
  const lbImg = document.querySelector('[data-lb-img]');
  const lbCounter = document.querySelector('[data-lb-counter]');
  const lbIndex = document.querySelector('[data-lb-index]');
  const lbTitle = document.querySelector('[data-lb-title]');
  const lbMeta = document.querySelector('[data-lb-meta]');
  const lbDesc = document.querySelector('[data-lb-desc]');
  const lbLink = document.querySelector('[data-lb-link]');
  const lbPrev = document.querySelector('[data-lb-prev]');
  const lbNext = document.querySelector('[data-lb-next]');
  const lbClose = document.querySelector('[data-lb-close]');
  let activeLbIndex = 0;

  function renderLightbox(idx) {
    if (!projects.length || !lightbox) return;
    activeLbIndex = (idx + projects.length) % projects.length;
    const p = projects[activeLbIndex];
    if (lbImg) {
      lbImg.src = p.image;
      lbImg.alt = p.alt;
    }
    if (lbCounter) lbCounter.textContent = `${p.index} / 0${projects.length}`;
    if (lbIndex) lbIndex.textContent = p.index;
    if (lbTitle) lbTitle.textContent = p.title;
    if (lbMeta) lbMeta.textContent = `${p.category} · ${p.location} · ${p.year}`;
    if (lbDesc) lbDesc.textContent = p.summary;
    if (lbLink) lbLink.href = `./projects/${p.slug}/`;
  }

  function openLightbox(idx) {
    if (!lightbox) return;
    renderLightbox(idx);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (lbPrev) lbPrev.addEventListener('click', () => renderLightbox(activeLbIndex - 1));
  if (lbNext) lbNext.addEventListener('click', () => renderLightbox(activeLbIndex + 1));
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') renderLightbox(activeLbIndex - 1);
    if (e.key === 'ArrowRight') renderLightbox(activeLbIndex + 1);
  });

  // Home 3-Column Selected Projects Selector (01–04)
  const selectedRoot = document.querySelector('[data-selected-projects]');
  if (selectedRoot && projects.length) {
    let activeIdx = 0;
    const selectorBtns = selectedRoot.querySelectorAll('[data-select-project]');
    const scImg = selectedRoot.querySelector('[data-selected-img]');
    const scMeta = selectedRoot.querySelector('[data-selected-meta]');
    const scTitle = selectedRoot.querySelector('[data-selected-title]');
    const scSummary = selectedRoot.querySelector('[data-selected-summary]');
    const scLink = selectedRoot.querySelector('[data-selected-link]');
    const scExpand = selectedRoot.querySelector('[data-selected-expand]');

    function selectProject(idx) {
      activeIdx = (idx + projects.length) % projects.length;
      const p = projects[activeIdx];
      selectorBtns.forEach((btn, i) => {
        btn.classList.toggle('is-active', i === activeIdx);
        btn.setAttribute('aria-current', i === activeIdx ? 'true' : 'false');
      });
      if (scImg) {
        scImg.src = p.image;
        scImg.alt = p.alt;
      }
      if (scMeta) scMeta.textContent = `${p.index} · ${p.category} · ${p.location}`;
      if (scTitle) scTitle.textContent = p.title;
      if (scSummary) scSummary.textContent = p.summary;
      if (scLink) scLink.href = `./projects/${p.slug}/`;
    }

    selectorBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-select-project')) || 0;
        selectProject(idx);
      });
    });

    if (scExpand) {
      scExpand.addEventListener('click', () => openLightbox(activeIdx));
    }
    selectProject(0);
  }

  // Work Page Filter Tabs
  const filterBar = document.querySelector('[data-filter-bar]');
  const workCards = document.querySelectorAll('[data-project-card]');
  if (filterBar && workCards.length) {
    const filterButtons = filterBar.querySelectorAll('[data-filter]');
    function applyFilter(cat) {
      filterButtons.forEach((btn) => {
        const active = btn.getAttribute('data-filter') === cat;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      workCards.forEach((card) => {
        const cardCat = card.getAttribute('data-category');
        card.style.display = cat === 'Semua' || cardCat === cat ? 'flex' : 'none';
      });
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyFilter(btn.getAttribute('data-filter') || 'Semua');
      });
    });

    const params = new URLSearchParams(window.location.search);
    const initial = params.get('kategori');
    if (initial) applyFilter(initial);
  }

  document.querySelectorAll('[data-open-lightbox]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-open-lightbox')) || 0;
      openLightbox(idx);
    });
  });

  // About Press Carousel
  const pressRoot = document.querySelector('[data-press-carousel]');
  if (pressRoot && pressQuotes.length) {
    let pIdx = 0;
    const pQuote = pressRoot.querySelector('[data-press-quote]');
    const pPub = pressRoot.querySelector('[data-press-pub]');
    const pContext = pressRoot.querySelector('[data-press-context]');
    const pCounter = pressRoot.querySelector('[data-press-counter]');
    const pPrev = pressRoot.querySelector('[data-press-prev]');
    const pNext = pressRoot.querySelector('[data-press-next]');

    function renderPress(idx) {
      pIdx = (idx + pressQuotes.length) % pressQuotes.length;
      const item = pressQuotes[pIdx];
      if (pQuote) pQuote.textContent = item.quote;
      if (pPub) pPub.textContent = item.publication;
      if (pContext) pContext.textContent = item.context;
      if (pCounter) pCounter.textContent = `0${pIdx + 1} / 0${pressQuotes.length}`;
    }

    if (pPrev) pPrev.addEventListener('click', () => renderPress(pIdx - 1));
    if (pNext) pNext.addEventListener('click', () => renderPress(pIdx + 1));
    renderPress(0);
  }

  // Case Study Hydration
  const caseRoot = document.querySelector('[data-case-study]');
  if (caseRoot && projects.length) {
    const parts = window.location.pathname.split('/').filter(Boolean);
    const slug = parts[parts.length - 1] || projects[0].slug;
    const idx = Math.max(0, projects.findIndex((p) => p.slug === slug));
    const current = projects[idx];
    const next = projects[(idx + 1) % projects.length];

    document.title = `${current.title} | Nara Wijaya Studio`;
    const set = (sel, text) => {
      const el = caseRoot.querySelector(sel);
      if (el) el.textContent = text;
    };
    set('[data-case-index]', `${current.index} · ${current.category}`);
    set('[data-case-title]', current.title);
    set('[data-case-summary]', current.summary);
    set('[data-case-extended]', current.extendedNarrative);
    set('[data-case-location]', current.location);
    set('[data-case-year]', current.year);
    set('[data-case-area]', current.area);
    set('[data-case-materials]', current.materials);
    set('[data-next-title]', next.title);
    set('[data-next-meta]', `Proyek Berikutnya · ${next.index} ${next.category}`);

    const img = caseRoot.querySelector('[data-case-img]');
    if (img) {
      img.src = current.image;
      img.alt = current.alt;
    }
    const nextLink = caseRoot.querySelector('[data-next-link]');
    if (nextLink) nextLink.href = `./projects/${next.slug}/`;
    const expandBtn = caseRoot.querySelector('[data-case-expand]');
    if (expandBtn) expandBtn.addEventListener('click', () => openLightbox(idx));
  }

  // Contact Form -> POST /api/contact
  const contactForm = document.querySelector('[data-contact-form]');
  const statusBox = document.querySelector('[data-form-status]');
  if (contactForm && statusBox) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Mengirim...';
      }
      statusBox.hidden = true;
      statusBox.className = 'form-status';

      const formData = new FormData(contactForm);
      const payload = {
        firstName: String(formData.get('firstName') || ''),
        lastName: String(formData.get('lastName') || ''),
        email: String(formData.get('email') || ''),
        projectType: String(formData.get('projectType') || ''),
        message: String(formData.get('message') || ''),
      };

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        statusBox.hidden = false;
        if (!res.ok || !data.ok) {
          statusBox.classList.add('is-error');
          statusBox.textContent = data.error || 'Mohon lengkapi seluruh kolom formulir dengan benar.';
        } else {
          statusBox.classList.add('is-success');
          statusBox.textContent = `${data.message} Nomor referensi: ${data.reference}`;
          contactForm.reset();
        }
      } catch (_err) {
        statusBox.hidden = false;
        statusBox.classList.add('is-error');
        statusBox.textContent = 'Terjadi gangguan jaringan saat mengirim pesan. Silakan coba lagi.';
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Kirim Pesan';
        }
      }
    });
  }
})();
