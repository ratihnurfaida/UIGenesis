interface TestimonialItem {
  quote: string;
  name: string;
  role: string;
  initials: string;
  colorClass: string;
}

interface GalleryItem {
  src: string;
  title: string;
  alt: string;
}

const TESTIMONIAL_PAGES: TestimonialItem[][] = [
  [
    {
      quote:
        '“Pemeriksaan ekokardiografi dan konsultasi jantung saya selesai di pagi yang sama. dr. Budi menjelaskan hasil rekam jantung dengan sangat rinci dan menenangkan.”',
      name: 'Rizky Pratama',
      role: 'Pasien Poli Jantung · Jakarta Selatan',
      initials: 'RP',
      colorClass: 'bg-[#9F1239]',
    },
    {
      quote:
        '“Setelah berbulan-bulan mengalami migrain kronis, tim neurologi SehatPrima langsung menjadwalkan MRI 3T dan menyusun terapi pencegahan yang membuat saya kembali produktif.”',
      name: 'Siti Rahmawati',
      role: 'Pasien Neurologi · Bandung',
      initials: 'SR',
      colorClass: 'bg-[#C2410C]',
    },
    {
      quote:
        '“Keluarga kami selalu periksa anak dan cek darah rutin di SehatPrima. Hasil laboratorium digital sudah bisa diakses sore harinya tanpa harus antre ulang.”',
      name: 'Andi Saputra',
      role: 'Pasien Poli Keluarga · Surabaya',
      initials: 'AS',
      colorClass: 'bg-[#7E22CE]',
    },
  ],
  [
    {
      quote:
        '“Mulai dari ruang triase hingga pemulihan pascatindakan bedah rawat jalan, seluruh perawat dan dokter anestesi mendampingi dengan sigap dan ramah.”',
      name: 'Dewi Lestari',
      role: 'Pasien Bedah Rawat Jalan · Tangerang',
      initials: 'DL',
      colorClass: 'bg-[#B45309]',
    },
    {
      quote:
        '“Klinik penyakit dalam & hati memberikan hasil elastografi non-invasif di tempat serta menyusun panduan nutrisi harian yang mudah dijalankan.”',
      name: 'Fajar Nugroho',
      role: 'Pasien Poli Penyakit Dalam · Bekasi',
      initials: 'FN',
      colorClass: 'bg-[#BE123C]',
    },
    {
      quote:
        '“Penjadwalan pemeriksaan lengkap orang tua saya sekaligus dengan poli mata sangat menghemat waktu. Tim koordinator membantu dari awal hingga selesai.”',
      name: 'Maya Anggraini',
      role: 'Peserta Paket Eksekutif · Depok',
      initials: 'MA',
      colorClass: 'bg-[#1F1619]',
    },
  ],
];

const GALLERY_ITEMS: GalleryItem[] = [
  {
    src: '/src/assets/images/hero_clinic_atrium_1797160122068.jpg',
    title: 'Atrium Utama & Pendaftaran Pasien',
    alt: 'Atrium Utama Klinik SehatPrima',
  },
  {
    src: '/src/assets/images/hero_diagnostics_team_1797160122057.jpg',
    title: 'Ruang Evaluasi Radiologi Digital',
    alt: 'Ruang Evaluasi Radiologi Digital',
  },
  {
    src: '/src/assets/images/doctor_walter_white_1797160122474.jpg',
    title: 'Klinik Pemeriksaan Eksekutif',
    alt: 'Ruang Konsultasi Direktur Medis',
  },
  {
    src: '/src/assets/images/doctor_william_anderson_1797160123989.jpg',
    title: 'Pusat Layanan Kardiologi',
    alt: 'Poliklinik Spesialis Jantung',
  },
  {
    src: '/src/assets/images/doctor_amanda_jepson_1797160123850.jpg',
    title: 'Poliklinik Bedah Saraf',
    alt: 'Tim Spesialis Bedah Saraf',
  },
];

function initMobileMenu(): void {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const openIcon = document.getElementById('mobile-icon-open');
  const closeIcon = document.getElementById('mobile-icon-close');
  if (!toggleBtn || !mobileNav || !openIcon || !closeIcon) return;

  const setOpen = (isOpen: boolean): void => {
    mobileNav.classList.toggle('hidden', !isOpen);
    openIcon.classList.toggle('hidden', isOpen);
    closeIcon.classList.toggle('hidden', !isOpen);
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
  };

  toggleBtn.addEventListener('click', () => {
    const isCurrentlyOpen = !mobileNav.classList.contains('hidden');
    setOpen(!isCurrentlyOpen);
  });

  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });
}

function initHeroCarousel(): void {
  const hero = document.getElementById('hero');
  const slides = Array.from(document.querySelectorAll<HTMLElement>('.hero-slide'));
  const dots = Array.from(document.querySelectorAll<HTMLButtonElement>('.hero-dot'));
  const prevBtn = document.getElementById('hero-prev');
  const nextBtn = document.getElementById('hero-next');
  if (!hero || slides.length === 0) return;

  let activeIndex = 0;
  let timerId: number | undefined;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const showSlide = (nextIdx: number): void => {
    activeIndex = (nextIdx + slides.length) % slides.length;
    slides.forEach((slide, idx) => {
      const active = idx === activeIndex;
      slide.classList.toggle('opacity-100', active);
      slide.classList.toggle('z-10', active);
      slide.classList.toggle('opacity-0', !active);
      slide.classList.toggle('pointer-events-none', !active);
      slide.classList.toggle('z-0', !active);
      slide.setAttribute('aria-hidden', String(!active));
    });

    dots.forEach((dot, idx) => {
      const active = idx === activeIndex;
      dot.classList.toggle('bg-[#BE123C]', active);
      dot.classList.toggle('ring-2', active);
      dot.classList.toggle('ring-white', active);
      dot.classList.toggle('bg-white/60', !active);
    });
  };

  const startAutoRotate = (): void => {
    if (prefersReducedMotion) return;
    stopAutoRotate();
    timerId = window.setInterval(() => showSlide(activeIndex + 1), 6500);
  };

  const stopAutoRotate = (): void => {
    if (timerId !== undefined) {
      window.clearInterval(timerId);
      timerId = undefined;
    }
  };

  prevBtn?.addEventListener('click', () => {
    showSlide(activeIndex - 1);
    startAutoRotate();
  });

  nextBtn?.addEventListener('click', () => {
    showSlide(activeIndex + 1);
    startAutoRotate();
  });

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.dataset.slideDot ?? 0);
      showSlide(idx);
      startAutoRotate();
    });
  });

  hero.addEventListener('mouseenter', stopAutoRotate);
  hero.addEventListener('mouseleave', startAutoRotate);
  startAutoRotate();
}

function initTourModal(): void {
  const openBtn = document.getElementById('open-tour-modal');
  const modal = document.getElementById('tour-modal');
  const closeBtn = document.getElementById('close-tour-modal');
  if (!openBtn || !modal || !closeBtn) return;

  const openModal = (): void => {
    modal.classList.remove('hidden');
    closeBtn.focus();
  };

  const closeModal = (): void => {
    modal.classList.add('hidden');
  };

  openBtn.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
  });
}

function initStatsCounters(): void {
  const counters = Array.from(document.querySelectorAll<HTMLElement>('[data-counter]'));
  if (counters.length === 0) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    return;
  }

  let animated = false;
  const statsSection = document.getElementById('stats');
  if (!statsSection) return;

  const observer = new IntersectionObserver(
    (entries) => {
      if (animated || !entries.some((entry) => entry.isIntersecting)) return;
      animated = true;
      observer.disconnect();

      counters.forEach((el) => {
        const target = Number(el.dataset.counter ?? 0);
        const duration = 800;
        const start = performance.now();

        const step = (now: number): void => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = String(Math.round(eased * target));
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            el.textContent = String(target);
          }
        };

        requestAnimationFrame(step);
      });
    },
    { threshold: 0.25 },
  );

  observer.observe(statsSection);
}

function initDepartmentsTabs(): void {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('.dept-tab'));
  const panels = Array.from(document.querySelectorAll<HTMLElement>('.dept-panel'));
  if (tabs.length === 0 || panels.length === 0) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.deptTab;
      if (!targetId) return;

      tabs.forEach((btn) => {
        const active = btn.dataset.deptTab === targetId;
        btn.setAttribute('aria-selected', String(active));
        btn.classList.toggle('border-[#BE123C]', active);
        btn.classList.toggle('text-[#BE123C]', active);
        btn.classList.toggle('bg-[#FFF1F2]/70', active);
        btn.classList.toggle('border-transparent', !active);
        btn.classList.toggle('text-[#1F1619]', !active);
      });

      panels.forEach((panel) => {
        const active = panel.dataset.deptPanel === targetId;
        panel.classList.toggle('hidden', !active);
        panel.classList.toggle('grid', active);
      });
    });
  });
}

function initTestimonialsSlider(): void {
  const track = document.getElementById('testimonial-track');
  const prevBtn = document.getElementById('testimonial-prev');
  const nextBtn = document.getElementById('testimonial-next');
  const dots = Array.from(document.querySelectorAll<HTMLButtonElement>('.testi-dot'));
  if (!track) return;

  let pageIndex = 0;

  const renderPage = (idx: number): void => {
    pageIndex = (idx + TESTIMONIAL_PAGES.length) % TESTIMONIAL_PAGES.length;
    const items = TESTIMONIAL_PAGES[pageIndex];

    track.replaceChildren(
      ...items.map((item) => {
        const card = document.createElement('article');
        card.className =
          'testimonial-card bg-white border border-[#E7DDD9] rounded-md p-7 shadow-sm flex flex-col justify-between';

        const blockquote = document.createElement('blockquote');
        blockquote.className = 'text-sm sm:text-base italic text-[#3F3538] leading-relaxed';
        blockquote.textContent = item.quote;

        const footer = document.createElement('div');
        footer.className = 'mt-6 pt-5 border-t border-[#F1E8E4] flex items-center gap-3.5';

        const avatar = document.createElement('div');
        avatar.className = `w-12 h-12 rounded-full ${item.colorClass} text-white font-bold text-sm flex items-center justify-center shrink-0`;
        avatar.textContent = item.initials;

        const meta = document.createElement('div');
        const nameEl = document.createElement('div');
        nameEl.className = 'font-bold text-[#1F1619] text-sm';
        nameEl.textContent = item.name;
        const roleEl = document.createElement('div');
        roleEl.className = 'text-xs text-[#6E6063]';
        roleEl.textContent = item.role;

        meta.append(nameEl, roleEl);
        footer.append(avatar, meta);
        card.append(blockquote, footer);
        return card;
      }),
    );

    dots.forEach((dot, dotIdx) => {
      const active = dotIdx === pageIndex;
      dot.classList.toggle('bg-[#BE123C]', active);
      dot.classList.toggle('bg-[#D6C7C2]', !active);
    });
  };

  prevBtn?.addEventListener('click', () => renderPage(pageIndex - 1));
  nextBtn?.addEventListener('click', () => renderPage(pageIndex + 1));
  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      renderPage(Number(dot.dataset.testiDot ?? 0));
    });
  });
}

function initGalleryLightbox(): void {
  const modal = document.getElementById('gallery-modal');
  const modalImg = document.getElementById('gallery-modal-img') as HTMLImageElement | null;
  const modalCaption = document.getElementById('gallery-modal-caption');
  const closeBtn = document.getElementById('close-gallery-modal');
  const prevBtn = document.getElementById('gallery-prev');
  const nextBtn = document.getElementById('gallery-next');
  const triggers = Array.from(document.querySelectorAll<HTMLButtonElement>('.gallery-item'));

  if (!modal || !modalImg || !modalCaption || !closeBtn) return;

  let currentIdx = 0;

  const showImage = (idx: number): void => {
    currentIdx = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[currentIdx];
    modalImg.src = item.src;
    modalImg.alt = item.alt;
    modalCaption.textContent = item.title;
  };

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.galleryIndex ?? 0);
      showImage(idx);
      modal.classList.remove('hidden');
      closeBtn.focus();
    });
  });

  const closeModal = (): void => {
    modal.classList.add('hidden');
  };

  closeBtn.addEventListener('click', closeModal);
  prevBtn?.addEventListener('click', () => showImage(currentIdx - 1));
  nextBtn?.addEventListener('click', () => showImage(currentIdx + 1));

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (modal.classList.contains('hidden')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft') showImage(currentIdx - 1);
    if (e.key === 'ArrowRight') showImage(currentIdx + 1);
  });
}

function initFaqAccordion(): void {
  const triggers = Array.from(document.querySelectorAll<HTMLButtonElement>('.accordion-trigger'));
  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.accordion-item');
      if (!item) return;
      const isOpen = item.getAttribute('data-open') === 'true';
      item.setAttribute('data-open', String(!isOpen));
      trigger.setAttribute('aria-expanded', String(!isOpen));
    });
  });
}

function showFeedback(el: HTMLElement | null, type: 'success' | 'error', text: string): void {
  if (!el) return;
  el.classList.remove(
    'hidden',
    'bg-amber-50',
    'text-amber-900',
    'border',
    'border-amber-200',
    'bg-rose-50',
    'text-rose-900',
    'border-rose-200',
  );
  if (type === 'success') {
    el.classList.add('bg-amber-50', 'text-amber-900', 'border', 'border-amber-200');
  } else {
    el.classList.add('bg-rose-50', 'text-rose-900', 'border', 'border-rose-200');
  }
  el.textContent = text;
}

function initQuickSelectors(): void {
  const planBanner = document.getElementById('selected-plan-banner');
  const planNameEl = document.getElementById('selected-plan-name');
  const planInput = document.getElementById('appt-plan') as HTMLInputElement | null;
  const clearPlanBtn = document.getElementById('clear-plan-btn');
  const deptSelect = document.getElementById('appt-department') as HTMLSelectElement | null;
  const doctorSelect = document.getElementById('appt-doctor') as HTMLSelectElement | null;
  const appointmentSection = document.getElementById('appointment');

  document.querySelectorAll<HTMLButtonElement>('[data-select-plan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const plan = btn.dataset.selectPlan ?? '';
      if (planInput) planInput.value = plan;
      if (planNameEl) planNameEl.textContent = plan;
      planBanner?.classList.remove('hidden');
      appointmentSection?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  clearPlanBtn?.addEventListener('click', () => {
    if (planInput) planInput.value = '';
    planBanner?.classList.add('hidden');
  });

  document.querySelectorAll<HTMLButtonElement>('[data-book-doctor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = btn.dataset.bookDoctor ?? '';
      const dept = btn.dataset.bookDept ?? '';
      if (doctorSelect && doc) doctorSelect.value = doc;
      if (deptSelect && dept) deptSelect.value = dept;
      appointmentSection?.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

function initForms(): void {
  const appointmentForm = document.getElementById('appointment-form') as HTMLFormElement | null;
  const appointmentFeedback = document.getElementById('appointment-feedback');
  const appointmentSubmit = document.getElementById('appointment-submit') as HTMLButtonElement | null;

  appointmentForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!appointmentSubmit) return;

    const formData = new FormData(appointmentForm);
    const payload = {
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      date: String(formData.get('date') ?? ''),
      department: String(formData.get('department') ?? ''),
      doctor: String(formData.get('doctor') ?? ''),
      plan: String(formData.get('plan') ?? ''),
      message: String(formData.get('message') ?? ''),
    };

    appointmentSubmit.disabled = true;
    const originalText = appointmentSubmit.textContent ?? 'Buat Janji Temu';
    appointmentSubmit.textContent = 'Mengirim...';

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { message?: string; error?: string };

      if (!res.ok) {
        showFeedback(appointmentFeedback, 'error', data.error ?? 'Gagal mengirim permintaan janji temu.');
      } else {
        showFeedback(
          appointmentFeedback,
          'success',
          data.message ?? 'Permintaan janji temu Anda berhasil dikirim.',
        );
        appointmentForm.reset();
        document.getElementById('selected-plan-banner')?.classList.add('hidden');
      }
    } catch {
      showFeedback(appointmentFeedback, 'error', 'Gangguan jaringan saat mengirim. Silakan coba lagi.');
    } finally {
      appointmentSubmit.disabled = false;
      appointmentSubmit.textContent = originalText;
    }
  });

  const contactForm = document.getElementById('contact-form') as HTMLFormElement | null;
  const contactFeedback = document.getElementById('contact-feedback');
  const contactSubmit = document.getElementById('contact-submit') as HTMLButtonElement | null;

  contactForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!contactSubmit) return;

    const formData = new FormData(contactForm);
    const payload = {
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      subject: String(formData.get('subject') ?? ''),
      message: String(formData.get('message') ?? ''),
    };

    contactSubmit.disabled = true;
    const originalText = contactSubmit.textContent ?? 'Kirim Pesan';
    contactSubmit.textContent = 'Mengirim...';

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { message?: string; error?: string };

      if (!res.ok) {
        showFeedback(contactFeedback, 'error', data.error ?? 'Gagal mengirim pesan.');
      } else {
        showFeedback(contactFeedback, 'success', data.message ?? 'Pesan Anda telah terkirim.');
        contactForm.reset();
      }
    } catch {
      showFeedback(contactFeedback, 'error', 'Gangguan jaringan saat mengirim pesan.');
    } finally {
      contactSubmit.disabled = false;
      contactSubmit.textContent = originalText;
    }
  });

  const newsletterForm = document.getElementById('newsletter-form') as HTMLFormElement | null;
  const newsletterFeedback = document.getElementById('newsletter-feedback');

  newsletterForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(newsletterForm);
    const email = String(formData.get('email') ?? '');

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };

      if (!res.ok) {
        if (newsletterFeedback) {
          newsletterFeedback.className = 'mt-2.5 text-xs text-rose-300';
          newsletterFeedback.textContent = data.error ?? 'Email tidak valid.';
        }
      } else {
        if (newsletterFeedback) {
          newsletterFeedback.className = 'mt-2.5 text-xs text-amber-200 font-medium';
          newsletterFeedback.textContent = data.message ?? 'Berhasil berlangganan!';
        }
        newsletterForm.reset();
      }
    } catch {
      if (newsletterFeedback) {
        newsletterFeedback.className = 'mt-2.5 text-xs text-rose-300';
        newsletterFeedback.textContent = 'Gagal mendaftar. Silakan coba lagi.';
      }
    }
  });
}

function initScrollBehaviors(): void {
  const header = document.getElementById('header');
  const scrollTopBtn = document.getElementById('scroll-top');
  const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));
  const sections = navLinks
    .map((link) => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return null;
      return { link, target: document.querySelector<HTMLElement>(href) };
    })
    .filter((entry): entry is { link: HTMLAnchorElement; target: HTMLElement } => entry !== null && entry.target !== null);

  const onScroll = (): void => {
    const y = window.scrollY;
    header?.classList.toggle('shadow-md', y > 24);

    if (scrollTopBtn) {
      const show = y > 320;
      scrollTopBtn.classList.toggle('opacity-0', !show);
      scrollTopBtn.classList.toggle('pointer-events-none', !show);
      scrollTopBtn.classList.toggle('opacity-100', show);
    }

    const probe = y + 140;
    let activeSection: HTMLElement | null = null;
    for (const item of sections) {
      if (item.target.offsetTop <= probe) {
        activeSection = item.target;
      }
    }

    sections.forEach(({ link, target }) => {
      const active = target === activeSection;
      link.classList.toggle('text-[#BE123C]', active);
      link.classList.toggle('border-[#BE123C]', active);
      link.classList.toggle('border-transparent', !active);
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  scrollTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initHeroCarousel();
  initTourModal();
  initStatsCounters();
  initDepartmentsTabs();
  initTestimonialsSlider();
  initGalleryLightbox();
  initFaqAccordion();
  initQuickSelectors();
  initForms();
  initScrollBehaviors();
});
