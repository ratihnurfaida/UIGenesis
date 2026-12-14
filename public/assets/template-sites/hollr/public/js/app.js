import {
  JOURNAL_POSTS,
  PAGE_TITLES,
  PORTFOLIO_PROJECTS,
  STUDIO_SERVICES,
  VALID_ROUTES,
} from './data.js';
import {
  renderAboutPage,
  renderCaseStudyModal,
  renderCoachingSection,
  renderCtaAndFooter,
  renderHeader,
  renderHeroSection,
  renderMarqueeTapes,
  renderPricingAndProof,
  renderServicesSection,
  renderStyleGuidePage,
  renderWorkSection,
} from './sections.js';
import {
  renderContactPage,
  renderJournalModal,
  renderJournalPage,
  renderProgramsPage,
  renderServicePreviewCard,
  renderServicesPage,
} from './pages.js';
import { esc } from './stickers.js';

const NEED_OPTIONS = [
  'Brand strategy',
  'Visual identity',
  'Content days',
  'Launch campaign',
  'Coaching',
  'Not sure yet',
];

function parseRouteFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  return VALID_ROUTES.includes(raw) ? raw : 'home';
}

const state = {
  currentPage: parseRouteFromHash(),
  homeMenuOpen: false,
  mobileMenuOpen: false,
  workCategory: 'All',
  selectedProjectId: null,
  homeFaqId: 'faq-1',
  serviceIdx: 0,
  servicesFaqId: 'cost',
  paymentMode: 'full',
  journalCategory: 'All',
  journalTag: null,
  activeArticleId: null,
  newsletterFirstName: '',
  newsletterEmail: '',
  newsletterError: '',
  newsletterSubscribed: false,
  contact: {
    name: '',
    email: '',
    company: '',
    selectedNeeds: [],
    budget: '$5k–$10k',
    timeline: 'Next 1–2 months',
    notes: '',
    error: '',
    submitted: false,
    openFaqId: 'start',
    copiedEmail: false,
  },
};

const appRoot = document.getElementById('app');

function renderMainContent() {
  switch (state.currentPage) {
    case 'home':
      return `
        ${renderHeroSection()}
        ${renderMarqueeTapes()}
        ${renderWorkSection(state, false)}
        ${renderServicesSection()}
        ${renderCoachingSection()}
        ${renderPricingAndProof(state)}
      `;
    case 'work':
      return `
        ${renderWorkSection(state, true)}
        ${renderCoachingSection()}
      `;
    case 'services':
      return renderServicesPage(state);
    case 'programs':
      return renderProgramsPage(state);
    case 'journal':
      return renderJournalPage(state);
    case 'about':
      return renderAboutPage();
    case 'contact':
      return renderContactPage(state);
    case 'style-guide':
      return renderStyleGuidePage();
    default:
      return '';
  }
}

function render(animatePage = false) {
  const selectedProject = state.selectedProjectId
    ? PORTFOLIO_PROJECTS.find((p) => p.id === state.selectedProjectId) || null
    : null;
  const activeArticle = state.activeArticleId
    ? JOURNAL_POSTS.find((p) => p.id === state.activeArticleId) || null
    : null;

  appRoot.innerHTML = `
    <div class="min-h-screen bg-[#FAF8F5] text-[#111015]">
      ${renderHeader(state)}
      <main>
        <div class="${animatePage ? 'animate-page-enter' : ''}">
          ${renderMainContent()}
        </div>
      </main>
      ${renderCtaAndFooter(state.currentPage === 'contact')}
      ${renderCaseStudyModal(selectedProject)}
      ${renderJournalModal(activeArticle)}
    </div>
  `;

  document.title = PAGE_TITLES[state.currentPage] || PAGE_TITLES.home;
  bindDynamicFormsAndHovers();
}

function navigateTo(page) {
  if (!VALID_ROUTES.includes(page)) page = 'home';
  state.currentPage = page;
  state.homeMenuOpen = false;
  state.mobileMenuOpen = false;
  const nextHash = page === 'home' ? '#home' : `#${page}`;
  if (window.location.hash !== nextHash) {
    window.history.pushState(null, '', nextHash);
  }
  render(true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openContact(presetTopic) {
  if (presetTopic) {
    const matched = NEED_OPTIONS.find((opt) =>
      presetTopic.toLowerCase().includes(opt.toLowerCase())
    );
    state.contact.selectedNeeds = matched ? [matched] : [];
  }
  state.contact.submitted = false;
  state.contact.error = '';
  navigateTo('contact');
}

function updateServicePreviewDom(idx) {
  state.serviceIdx = idx;
  const slot = document.getElementById('service-preview-slot');
  if (slot) {
    slot.innerHTML = renderServicePreviewCard(idx);
    bindSmartImageFallbacks(slot);
  }
  document.querySelectorAll('[data-service-row]').forEach((rowEl) => {
    const rowIdx = Number(rowEl.getAttribute('data-service-row'));
    const isActive = rowIdx === idx;
    rowEl.classList.toggle('bg-[#FFFBF7]/75', isActive);
    const circle = rowEl.querySelector('span:last-child');
    if (circle) {
      circle.className = `inline-flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-[#111015] transition-colors ${
        isActive
          ? 'bg-[#111015] text-[#D9FF4B]'
          : 'bg-[#FFFBF7] text-[#111015] group-hover:bg-[#FF2D8B] group-hover:text-white'
      }`;
      circle.innerHTML = isActive
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>';
    }
  });
}

function bindSmartImageFallbacks(scope = appRoot) {
  scope.querySelectorAll('img[data-smart-img="true"]').forEach((img) => {
    img.addEventListener('error', () => {
      const label = img.getAttribute('data-fallback-label') || 'Hollr Studio Visual';
      const alt = img.getAttribute('alt') || label;
      const cls = img.getAttribute('class') || '';
      const fallback = document.createElement('div');
      fallback.setAttribute('role', 'img');
      fallback.setAttribute('aria-label', alt);
      fallback.className = `flex flex-col items-center justify-center bg-gradient-to-br from-[#FFD6EA] via-[#E9FF99] to-[#E3D4FF] p-6 text-center text-[#111015] ${cls}`;
      fallback.innerHTML = `<span class="font-display text-sm font-bold">${esc(label)}</span>`;
      img.replaceWith(fallback);
    });
  });
}

function bindDynamicFormsAndHovers() {
  bindSmartImageFallbacks(appRoot);

  // Services hover & focus preview
  document.querySelectorAll('[data-service-row]').forEach((row) => {
    const idx = Number(row.getAttribute('data-service-row'));
    row.addEventListener('mouseenter', () => {
      if (state.serviceIdx !== idx && idx >= 0 && idx < STUDIO_SERVICES.length) {
        updateServicePreviewDom(idx);
      }
    });
    row.addEventListener('focus', () => {
      if (state.serviceIdx !== idx && idx >= 0 && idx < STUDIO_SERVICES.length) {
        updateServicePreviewDom(idx);
      }
    });
  });

  // Loud Letter newsletter form
  const loudForm = document.getElementById('loud-letter-form');
  if (loudForm) {
    const firstInput = document.getElementById('loud-first-name');
    const emailInput = document.getElementById('loud-email');
    firstInput?.addEventListener('input', (e) => {
      state.newsletterFirstName = e.target.value;
    });
    emailInput?.addEventListener('input', (e) => {
      state.newsletterEmail = e.target.value;
    });
    loudForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!state.newsletterFirstName.trim()) {
        state.newsletterError = 'Please enter your first name.';
        render(false);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.newsletterEmail.trim())) {
        state.newsletterError = 'Please enter a valid email address.';
        render(false);
        return;
      }
      state.newsletterError = '';
      state.newsletterSubscribed = true;
      render(false);
    });
  }

  // Contact form
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    document.getElementById('c-name')?.addEventListener('input', (e) => {
      state.contact.name = e.target.value;
    });
    document.getElementById('c-email')?.addEventListener('input', (e) => {
      state.contact.email = e.target.value;
    });
    document.getElementById('c-company')?.addEventListener('input', (e) => {
      state.contact.company = e.target.value;
    });
    document.getElementById('c-timeline')?.addEventListener('change', (e) => {
      state.contact.timeline = e.target.value;
    });
    document.getElementById('c-notes')?.addEventListener('input', (e) => {
      state.contact.notes = e.target.value;
    });

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!state.contact.name.trim()) {
        state.contact.error = 'Please enter your name.';
        render(false);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.contact.email.trim())) {
        state.contact.error = 'Please enter a valid email address.';
        render(false);
        return;
      }
      state.contact.error = '';
      state.contact.submitted = true;
      render(false);
    });
  }
}

// Global Click Delegation
document.addEventListener('click', (e) => {
  const target = e.target instanceof Element ? e.target : null;
  if (!target) return;

  // Close Home dropdown if clicking outside
  if (state.homeMenuOpen && !target.closest('[data-dropdown-container]')) {
    state.homeMenuOpen = false;
    render(false);
    return;
  }

  // Modal backdrop close
  const backdrop = target.closest('[data-modal-backdrop]');
  if (backdrop && !target.closest('[data-modal-card]')) {
    const type = backdrop.getAttribute('data-modal-backdrop');
    if (type === 'case-study') state.selectedProjectId = null;
    if (type === 'journal-article') state.activeArticleId = null;
    render(false);
    return;
  }

  const navBtn = target.closest('[data-nav]');
  if (navBtn) {
    navigateTo(navBtn.getAttribute('data-nav'));
    return;
  }

  const contactBtn = target.closest('[data-open-contact]');
  if (contactBtn) {
    state.selectedProjectId = null;
    state.activeArticleId = null;
    openContact(contactBtn.getAttribute('data-open-contact') || undefined);
    return;
  }

  if (target.closest('[data-toggle-home-menu]')) {
    state.homeMenuOpen = !state.homeMenuOpen;
    render(false);
    return;
  }

  if (target.closest('[data-toggle-mobile-menu]')) {
    state.mobileMenuOpen = !state.mobileMenuOpen;
    render(false);
    return;
  }

  if (target.closest('[data-explore-work]')) {
    const el = document.getElementById('work');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    else navigateTo('work');
    return;
  }

  const scrollTargetBtn = target.closest('[data-scroll-to]');
  if (scrollTargetBtn) {
    const id = scrollTargetBtn.getAttribute('data-scroll-to');
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }

  const workFilterBtn = target.closest('[data-work-filter]');
  if (workFilterBtn) {
    state.workCategory = workFilterBtn.getAttribute('data-work-filter');
    render(false);
    return;
  }

  const projectCard = target.closest('[data-open-project]');
  if (projectCard) {
    state.selectedProjectId = projectCard.getAttribute('data-open-project');
    render(false);
    return;
  }

  if (target.closest('[data-close-project]')) {
    state.selectedProjectId = null;
    render(false);
    return;
  }

  const inquireProjectBtn = target.closest('[data-inquire-project]');
  if (inquireProjectBtn) {
    const id = inquireProjectBtn.getAttribute('data-inquire-project');
    const proj = PORTFOLIO_PROJECTS.find((p) => p.id === id);
    state.selectedProjectId = null;
    openContact(proj ? `${proj.category} (${proj.title})` : undefined);
    return;
  }

  const homeFaqBtn = target.closest('[data-home-faq]');
  if (homeFaqBtn) {
    const id = homeFaqBtn.getAttribute('data-home-faq');
    state.homeFaqId = state.homeFaqId === id ? null : id;
    render(false);
    return;
  }

  const servicesFaqBtn = target.closest('[data-services-faq]');
  if (servicesFaqBtn) {
    const id = servicesFaqBtn.getAttribute('data-services-faq');
    state.servicesFaqId = state.servicesFaqId === id ? null : id;
    render(false);
    return;
  }

  const paymentBtn = target.closest('[data-payment-mode]');
  if (paymentBtn) {
    state.paymentMode = paymentBtn.getAttribute('data-payment-mode');
    render(false);
    return;
  }

  const journalFilterBtn = target.closest('[data-journal-filter]');
  if (journalFilterBtn) {
    state.journalCategory = journalFilterBtn.getAttribute('data-journal-filter');
    render(false);
    return;
  }

  const journalTagBtn = target.closest('[data-journal-tag]');
  if (journalTagBtn) {
    const tag = journalTagBtn.getAttribute('data-journal-tag');
    state.journalTag = state.journalTag === tag ? null : tag;
    render(false);
    document.getElementById('journal-articles-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }

  const modalTagBtn = target.closest('[data-modal-tag]');
  if (modalTagBtn) {
    const tag = modalTagBtn.getAttribute('data-modal-tag');
    state.activeArticleId = null;
    state.journalTag = tag;
    render(false);
    document.getElementById('journal-articles-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }

  if (target.closest('[data-reset-journal]')) {
    state.journalCategory = 'All';
    state.journalTag = null;
    render(false);
    return;
  }

  const openArticleBtn = target.closest('[data-open-article]');
  if (openArticleBtn) {
    state.activeArticleId = openArticleBtn.getAttribute('data-open-article');
    render(false);
    return;
  }

  if (target.closest('[data-close-article]')) {
    state.activeArticleId = null;
    render(false);
    return;
  }

  const needBtn = target.closest('[data-contact-need]');
  if (needBtn) {
    const need = needBtn.getAttribute('data-contact-need');
    const exists = state.contact.selectedNeeds.includes(need);
    state.contact.selectedNeeds = exists
      ? state.contact.selectedNeeds.filter((n) => n !== need)
      : [...state.contact.selectedNeeds, need];
    render(false);
    return;
  }

  const budgetBtn = target.closest('[data-contact-budget]');
  if (budgetBtn) {
    state.contact.budget = budgetBtn.getAttribute('data-contact-budget');
    render(false);
    return;
  }

  if (target.closest('[data-contact-reset]')) {
    state.contact.submitted = false;
    render(false);
    return;
  }

  if (target.closest('[data-copy-email]')) {
    navigator.clipboard?.writeText('hello@hollr.studio').catch(() => {});
    state.contact.copiedEmail = true;
    render(false);
    setTimeout(() => {
      state.contact.copiedEmail = false;
      if (state.currentPage === 'contact') render(false);
    }, 2000);
    return;
  }

  const contactFaqBtn = target.closest('[data-contact-faq]');
  if (contactFaqBtn) {
    const id = contactFaqBtn.getAttribute('data-contact-faq');
    state.contact.openFaqId = state.contact.openFaqId === id ? null : id;
    render(false);
  }
});

// Keyboard Escape closes open modals or menus
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    let changed = false;
    if (state.selectedProjectId) {
      state.selectedProjectId = null;
      changed = true;
    }
    if (state.activeArticleId) {
      state.activeArticleId = null;
      changed = true;
    }
    if (state.homeMenuOpen) {
      state.homeMenuOpen = false;
      changed = true;
    }
    if (changed) render(false);
  }
});

// Browser Back / Forward hash routing sync
const syncRouteFromUrl = () => {
  const next = parseRouteFromHash();
  if (state.currentPage !== next) {
    state.currentPage = next;
    render(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};
window.addEventListener('hashchange', syncRouteFromUrl);
window.addEventListener('popstate', syncRouteFromUrl);

// Initial render
render(false);
