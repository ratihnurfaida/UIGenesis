import {
  AWARDS_AND_EXHIBITIONS,
  DISCIPLINES,
  FAQS,
  IMAGES,
  PORTFOLIO_PROJECTS,
  SELECTED_CLIENTS,
  TESTIMONIALS,
} from './data.js';
import {
  blueSmileSticker,
  boltSticker,
  esc,
  heartSticker,
  iconArrowDownRight,
  iconArrowRight,
  iconArrowUpRight,
  iconAward,
  iconCheck,
  iconChevronDown,
  iconMenu,
  iconX,
  limeBurstSticker,
  megaphoneSticker,
  pinkBurstSticker,
  renderBreadcrumb,
  smartImg,
  smileSticker,
  starburstSticker,
  trophySticker,
} from './stickers.js';

const NAV_LINKS = [
  { label: 'About', page: 'about' },
  { label: 'Services', page: 'services' },
  { label: 'Work', page: 'work' },
  { label: 'Programs', page: 'programs' },
  { label: 'Journal', page: 'journal' },
];

const PORTFOLIO_METRICS = [
  { value: '48+', label: 'Selected Commissions & Monographs' },
  { value: '14', label: 'International Design & Type Awards' },
  { value: '9 Yrs', label: 'Creative & Art Direction Practice' },
  { value: 'NYC / ZRH', label: 'Available Worldwide on Location' },
];

const PORTFOLIO_TAPE_A = [
  'Selected Works',
  'Creative Direction',
  'Swiss Typography',
  'Editorial Photography',
  'Film & Title Design',
  'Interactive Craft',
];

const PORTFOLIO_TAPE_B = [
  'Type Directors Club',
  'Communication Arts',
  'Awwwards Nominee',
  'D&AD Graphite Pencil',
  'Case Studies 2018–2026',
  'Brooklyn & Worldwide',
];

const ACCENT_BG = {
  pink: 'bg-[#FFD6EA]',
  lime: 'bg-[#E9FF99]',
  lilac: 'bg-[#E3D4FF]',
  tangerine: 'bg-[#FFE0D1]',
};

const ACCENT_LABEL = {
  pink: 'text-[#FF2D8B]',
  lime: 'text-[#111015]',
  lilac: 'text-[#6D28D9]',
  tangerine: 'text-[#C2410C]',
};

export function renderHeader(state) {
  const { currentPage, homeMenuOpen, mobileMenuOpen } = state;

  return `
    <header class="sticky top-0 z-40 bg-[#FDF6F8]/90 backdrop-blur-sm">
      <div class="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 py-3.5 sm:grid sm:grid-cols-[minmax(96px,1fr)_auto_minmax(0,1fr)] sm:items-center sm:px-6 md:px-8">
        <button
          type="button"
          data-nav="home"
          aria-label="Hollr Home"
          class="inline-flex h-[40px] sm:h-[42px] lg:h-[46px] cursor-pointer items-center gap-1 justify-self-start rounded-full bg-[#0E0E10] px-4 sm:px-5 lg:px-6 font-display text-[18px] sm:text-[20px] lg:text-[22px] leading-none font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 shadow-[3px_3px_0px_#FF2D8B] transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF2D8B]"
        >
          <span>hollr</span>
          <span aria-hidden="true" class="mb-1.5 inline-block h-2 w-2 rounded-full bg-[#FF2D8B]"></span>
        </button>

        <div class="hidden sm:flex justify-self-center items-center rounded-full border-[1.5px] border-[#111015] bg-[#FFFBF7] p-1 pl-3.5 shadow-[3px_3px_0px_#111015] md:p-1.5 md:pl-5 lg:pl-6">
          <nav aria-label="Primary" class="flex items-center gap-3 md:gap-5 lg:gap-7 text-[12.5px] md:text-[14px] lg:text-[15px] font-medium text-[#111015]">
            <div data-dropdown-container class="relative">
              <button
                type="button"
                data-toggle-home-menu
                aria-expanded="${homeMenuOpen ? 'true' : 'false'}"
                class="inline-flex cursor-pointer items-center gap-1 py-1.5 whitespace-nowrap shrink-0 transition-colors hover:text-[#FF2D8B] ${
                  currentPage === 'home' || currentPage === 'style-guide'
                    ? 'font-semibold text-[#111015]'
                    : 'text-[#111015]'
                }"
              >
                <span>Home</span>
                ${iconChevronDown(`h-3.5 w-3.5 transition-transform duration-150 ${homeMenuOpen ? 'rotate-180' : ''}`)}
              </button>

              ${
                homeMenuOpen
                  ? `
                <div class="absolute top-full left-0 mt-3 w-48 overflow-hidden rounded-2xl border-[1.5px] border-[#111015] bg-[#FFFBF7] p-1.5 shadow-lg">
                  <button
                    type="button"
                    data-nav="home"
                    class="flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors hover:bg-[#D9FF4B] ${
                      currentPage === 'home' ? 'bg-[#D9FF4B] font-bold' : ''
                    }"
                  >
                    <span>Portfolio Home</span>
                  </button>
                  <button
                    type="button"
                    data-nav="style-guide"
                    class="flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors hover:bg-[#D9FF4B] ${
                      currentPage === 'style-guide' ? 'bg-[#D9FF4B] font-bold' : ''
                    }"
                  >
                    <span>Style Guide</span>
                  </button>
                </div>`
                  : ''
              }
            </div>

            ${NAV_LINKS.map((item) => {
              const isActive = currentPage === item.page;
              return `
                <button
                  type="button"
                  data-nav="${esc(item.page)}"
                  class="cursor-pointer py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#FF2D8B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF2D8B] ${
                    isActive ? 'font-bold text-[#FF2D8B]' : 'text-[#111015]'
                  }"
                >
                  ${esc(item.label)}
                </button>
              `;
            }).join('')}
          </nav>

          <button
            type="button"
            data-open-contact=""
            class="ml-3 md:ml-5 lg:ml-7 inline-flex cursor-pointer items-center gap-2 md:gap-3 rounded-full border-[1.5px] border-[#111015] bg-[#FF2D8B] py-1 pr-1 pl-3.5 md:py-1.5 md:pr-1.5 md:pl-5 text-[12.5px] md:text-[14px] lg:text-[15px] font-medium text-[#111015] whitespace-nowrap shrink-0 transition-transform duration-150 hover:bg-[#D9FF4B] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF2D8B]"
          >
            <span>Book a call</span>
            <span class="inline-flex h-6 w-6 md:h-7 md:w-7 lg:h-8 lg:w-8 items-center justify-center rounded-full bg-[#0E0E10] text-[#FF2D8B]">
              ${iconArrowUpRight('h-3.5 w-3.5 lg:h-4 lg:w-4')}
            </span>
          </button>
        </div>

        <div class="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            data-open-contact=""
            class="inline-flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-[#111015] bg-[#FF2D8B] py-1 pr-1 pl-4 text-sm font-medium text-[#111015] whitespace-nowrap shrink-0"
          >
            <span>Book a call</span>
            <span class="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0E0E10] text-[#FF2D8B]">
              ${iconArrowUpRight('h-3.5 w-3.5')}
            </span>
          </button>

          <button
            type="button"
            data-toggle-mobile-menu
            aria-label="${mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}"
            aria-expanded="${mobileMenuOpen ? 'true' : 'false'}"
            class="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#111015] bg-[#FFFBF7] text-[#111015]"
          >
            ${mobileMenuOpen ? iconX('h-5 w-5') : iconMenu('h-5 w-5')}
          </button>
        </div>
      </div>

      ${
        mobileMenuOpen
          ? `
        <div class="mx-4 mb-4 rounded-2xl border-[1.5px] border-[#111015] bg-[#FFFBF7] p-4 shadow-md sm:hidden">
          <nav aria-label="Mobile" class="flex flex-col gap-1.5">
            <button
              type="button"
              data-nav="home"
              class="min-h-[44px] cursor-pointer rounded-xl px-4 text-left font-display text-base font-bold ${
                currentPage === 'home' ? 'bg-[#D9FF4B] text-[#111015]' : 'text-[#111015]'
              }"
            >
              Home
            </button>
            ${NAV_LINKS.map(
              (item) => `
              <button
                type="button"
                data-nav="${esc(item.page)}"
                class="min-h-[44px] cursor-pointer rounded-xl px-4 text-left font-display text-base font-bold ${
                  currentPage === item.page ? 'bg-[#D9FF4B] text-[#111015]' : 'text-[#111015]'
                }"
              >
                ${esc(item.label)}
              </button>
            `
            ).join('')}
          </nav>
        </div>`
          : ''
      }
    </header>
  `;
}

export function renderHeroSection() {
  return `
    <section class="hollr-dot-bg relative overflow-hidden pt-6 pb-14 md:pt-10 md:pb-20">
      <div class="mx-auto max-w-[1360px] px-5 md:px-8">
        <div class="mb-7 flex flex-wrap items-center justify-between gap-3 text-sm font-medium text-[#555261]">
          <span>Nadia Voss · Creative Director &amp; Visual Designer</span>
          <span>Portfolio Archive · 2018 — 2026</span>
        </div>

        <div class="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div class="flex flex-col justify-center lg:col-span-7">
            <h1 class="font-display text-[clamp(2.9rem,6.3vw,5.6rem)] leading-[0.95] font-extrabold tracking-tight text-[#111015] [text-wrap:balance]">
              Louder Work
              <span class="relative inline-block">
                <span class="relative z-10">Leaves a Mark.</span>
                <span aria-hidden="true" class="absolute right-0 bottom-1 left-0 -z-0 h-4 bg-[#D9FF4B] md:h-6"></span>
              </span>
            </h1>

            <p class="mt-6 max-w-2xl text-lg leading-relaxed text-[#383542] md:text-xl">
              Selected portfolio in creative direction, Swiss-rooted typography, editorial
              photography, and interactive digital craft for museums, publications, and
              design-led founders.
            </p>

            <div class="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                data-explore-work
                class="inline-flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-xl border-2 border-[#111015] bg-[#FF2D8B] px-7 py-3.5 font-display text-base font-bold text-white whitespace-nowrap shrink-0 hollr-card-shadow transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#111015] hover:text-[#D9FF4B] active:translate-y-0"
              >
                <span>Explore Selected Work</span>
                ${iconArrowDownRight('h-4 w-4 shrink-0')}
              </button>

              <button
                type="button"
                data-open-contact="Commission / Collaboration"
                class="inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#111015] bg-white px-6 py-3.5 font-display text-base font-bold text-[#111015] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#D9FF4B]"
              >
                <span>Let’s Collaborate</span>
                ${iconArrowRight('h-4 w-4 shrink-0')}
              </button>
            </div>
          </div>

          <div class="relative flex flex-col lg:col-span-5">
            <div class="relative h-full min-h-[380px] overflow-hidden rounded-2xl border-2 border-[#111015] bg-[#111015] hollr-card-shadow">
              ${smartImg(
                IMAGES.founderPortrait,
                'Creative director Nadia Voss in the Hollr studio surrounded by typography posters and moodboards',
                'h-full w-full object-cover lg:min-h-[480px]',
                'Hollr Portfolio Portrait'
              )}

              <div class="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-5 pt-14 text-white">
                <div class="font-display text-base font-bold">
                  Brooklyn Studio · Fall / Winter Archive
                </div>
                <div class="mt-0.5 text-xs text-white/80">
                  Art Direction · Typography · Editorial Film · Web
                </div>
              </div>
            </div>

            <div class="animate-sticker-float pointer-events-none absolute -top-5 -right-4 z-10 hidden sm:block">
              ${starburstSticker('h-20 w-20', '2026')}
            </div>
            <div class="pointer-events-none absolute -bottom-5 -left-5 z-10 hidden sm:block">
              ${boltSticker('h-16 w-16')}
            </div>
            <div class="pointer-events-none absolute top-1/2 -left-6 z-10 hidden -translate-y-1/2 xl:block">
              ${smileSticker('h-12 w-12')}
            </div>
          </div>
        </div>

        <div class="mt-12 grid grid-cols-2 gap-6 border-t-2 border-[#111015]/20 pt-7 md:grid-cols-4">
          ${PORTFOLIO_METRICS.map(
            (metric) => `
            <div>
              <div class="font-display font-mono-num text-2xl font-extrabold text-[#111015] md:text-3xl">
                ${esc(metric.value)}
              </div>
              <div class="mt-1 text-xs font-medium text-[#555261] md:text-sm">
                ${esc(metric.label)}
              </div>
            </div>`
          ).join('')}
        </div>
      </div>
    </section>
  `;
}

export function renderMarqueeTapes() {
  const rowA = [...PORTFOLIO_TAPE_A, ...PORTFOLIO_TAPE_A, ...PORTFOLIO_TAPE_A];
  const rowB = [...PORTFOLIO_TAPE_B, ...PORTFOLIO_TAPE_B, ...PORTFOLIO_TAPE_B];

  return `
    <div aria-hidden="true" class="relative z-10 -my-2 overflow-hidden py-7 select-none">
      <div class="relative -mx-6 -rotate-1 border-y-2 border-[#111015] bg-[#D9FF4B] py-3">
        <div class="animate-marquee-left flex w-max items-center whitespace-nowrap">
          ${rowA
            .map(
              (item) => `
            <span class="font-display inline-flex items-center text-sm font-extrabold tracking-wide text-[#111015] uppercase md:text-base">
              <span class="px-5">${esc(item)}</span>
              <span class="text-[#FF2D8B]">✦</span>
            </span>`
            )
            .join('')}
        </div>
      </div>

      <div class="relative -mx-6 -mt-2 rotate-1 border-y-2 border-[#111015] bg-[#FF2D8B] py-3">
        <div class="animate-marquee-right flex w-max items-center whitespace-nowrap">
          ${rowB
            .map(
              (item) => `
            <span class="font-display inline-flex items-center text-sm font-extrabold tracking-wide text-white uppercase md:text-base">
              <span class="px-5">${esc(item)}</span>
              <span class="text-[#D9FF4B]">★</span>
            </span>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderWorkSection(state, isFullPage = false) {
  const filterTabs = ['All', 'Branding', 'Content', 'Launch', 'Coaching'];
  const activeCategory = state.workCategory || 'All';

  const getCount = (cat) => {
    const count =
      cat === 'All'
        ? PORTFOLIO_PROJECTS.length
        : PORTFOLIO_PROJECTS.filter((p) => p.filterCategories.includes(cat)).length;
    return String(count).padStart(2, '0');
  };

  const visibleProjects =
    activeCategory === 'All'
      ? PORTFOLIO_PROJECTS
      : PORTFOLIO_PROJECTS.filter((p) => p.filterCategories.includes(activeCategory));

  const displayedProjects = isFullPage ? visibleProjects : visibleProjects.slice(0, 4);

  return `
    <section
      id="work"
      class="${isFullPage ? 'hollr-dot-bg pt-8 pb-20 md:pt-12 md:pb-28' : 'border-b-2 border-[#111015] bg-[#FDF6F8] py-16 md:py-24'}"
    >
      <div class="mx-auto max-w-[1320px] px-5 md:px-8">
        ${
          isFullPage
            ? `
          <div class="mb-12">
            ${renderBreadcrumb('Work')}

            <div class="mt-2 grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
              <div class="lg:col-span-6">
                <h1 class="font-display text-[clamp(3.2rem,7vw,5.5rem)] leading-[0.95] font-extrabold tracking-tight text-[#111015]">
                  Proof, not
                  <br />
                  <span class="hollr-pop-word mt-1 inline-block -rotate-2 text-[#FF2D8B]">
                    promises.
                  </span>
                </h1>

                <p class="mt-7 max-w-lg text-base leading-relaxed text-[#383542] md:text-lg">
                  A few of the brands, launches and founders we’ve helped get loud, and
                  the numbers they moved. Filter by what you need.
                </p>
              </div>

              <div class="lg:col-span-6">
                <div class="mb-8 flex items-center justify-around gap-6 sm:justify-end sm:gap-10">
                  ${pinkBurstSticker('h-14 w-14 -rotate-6')}
                  ${trophySticker('h-24 w-24 md:h-28 md:w-28')}
                  ${blueSmileSticker('h-12 w-12 translate-y-6')}
                </div>

                <div class="grid grid-cols-3 gap-3 sm:gap-4">
                  <div class="-rotate-1 rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-4 hollr-card-shadow-sm">
                    <div class="hollr-pop-word-sm font-display font-mono-num text-2xl font-extrabold text-[#FF2D8B] md:text-3xl">
                      120+
                    </div>
                    <div class="mt-1 text-xs font-medium text-[#383542]">Brand launches</div>
                  </div>
                  <div class="rotate-1 rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-4 hollr-card-shadow-sm">
                    <div class="hollr-pop-word-sm font-display font-mono-num text-2xl font-extrabold text-[#FF2D8B] md:text-3xl">
                      48M
                    </div>
                    <div class="mt-1 text-xs font-medium text-[#383542]">Organic views</div>
                  </div>
                  <div class="-rotate-1 rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-4 hollr-card-shadow-sm">
                    <div class="hollr-pop-word-sm font-display font-mono-num text-2xl font-extrabold text-[#FF2D8B] md:text-3xl">
                      94%
                    </div>
                    <div class="mt-1 text-xs font-medium text-[#383542]">Come back for more</div>
                  </div>
                </div>
              </div>
            </div>
          </div>`
            : `
          <div class="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p class="text-sm font-bold text-[#FF2D8B]">Selected Work</p>
              <h2 class="font-display mt-2 text-[clamp(2rem,4vw,3.35rem)] leading-[1.04] font-extrabold tracking-tight text-[#111015] [text-wrap:balance]">
                Proof, not promises.
              </h2>
            </div>

            <button
              type="button"
              data-nav="work"
              class="inline-flex min-h-[44px] cursor-pointer items-center gap-2 self-start rounded-full border-2 border-[#111015] bg-[#D9FF4B] px-5 py-2 font-display text-sm font-bold text-[#111015] whitespace-nowrap shrink-0 hollr-card-shadow-sm transition-colors hover:bg-[#FF2D8B] hover:text-white lg:self-auto"
            >
              <span>View all ${getCount('All')} projects</span>
              ${iconArrowUpRight('h-4 w-4 shrink-0')}
            </button>
          </div>`
        }

        <div class="mb-10 space-y-3">
          <div role="group" aria-label="Filter case studies by category" class="flex flex-wrap items-center gap-2.5">
            ${filterTabs
              .map((cat) => {
                const selected = activeCategory === cat;
                return `
                  <button
                    type="button"
                    data-work-filter="${esc(cat)}"
                    class="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full border-[1.5px] border-[#111015] px-5 py-2 font-display text-sm font-bold whitespace-nowrap transition-colors ${
                      selected
                        ? 'bg-[#111015] text-white'
                        : 'bg-[#FFFBF7] text-[#111015] hover:bg-[#D9FF4B]'
                    }"
                  >
                    <span>${esc(cat)}</span>
                    <sup class="font-mono-num ml-0.5 text-[10px] font-bold opacity-80">${getCount(cat)}</sup>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div>
            <span class="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#111015]/50 bg-[#FFFBF7]/80 px-4 py-1.5 text-xs font-medium text-[#555261]">
              <span>Showing</span>
              <span class="font-mono-num font-extrabold text-[#FF2D8B]">${String(displayedProjects.length).padStart(2, '0')}</span>
              <span>projects</span>
            </span>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2">
          ${displayedProjects
            .map(
              (project) => `
            <article data-open-project="${esc(project.id)}" class="group cursor-pointer">
              <div class="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] border-2 border-[#111015] bg-[#111015] hollr-card-shadow transition-transform duration-150 group-hover:-translate-y-1">
                ${smartImg(
                  project.image,
                  `${project.title} — ${project.tagline}`,
                  'h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]',
                  project.title
                )}

                <div class="absolute top-4 left-4 flex items-center gap-2">
                  <span class="rounded-full border-[1.5px] border-[#111015] bg-[#111015] px-3.5 py-1 font-display text-[11px] font-extrabold tracking-wider text-white uppercase">
                    ${esc(project.category)}
                  </span>
                  <span class="rounded-full border-[1.5px] border-[#111015] bg-[#FFFBF7] px-3 py-1 font-mono-num text-[11px] font-extrabold text-[#111015]">
                    ${esc(project.year)}
                  </span>
                </div>

                <div class="absolute right-4 bottom-4 -rotate-2 rounded-xl border-2 border-[#111015] bg-[#D9FF4B] px-3.5 py-2 text-left hollr-card-shadow-sm">
                  <div class="font-display font-mono-num text-xl leading-none font-extrabold text-[#111015] md:text-2xl">
                    ${esc(project.metricValue)}
                  </div>
                  <div class="mt-0.5 max-w-[160px] text-[11px] leading-tight font-bold text-[#111015]">
                    ${esc(project.metricSubtext)}
                  </div>
                </div>
              </div>

              <div class="mt-4 flex items-start justify-between gap-4 px-1">
                <div>
                  <h3 class="font-display text-2xl font-extrabold text-[#111015] transition-colors group-hover:text-[#FF2D8B]">
                    ${esc(project.title)}
                  </h3>
                  <p class="mt-1 text-sm leading-relaxed text-[#555261]">
                    ${esc(project.tagline)}
                  </p>
                </div>

                <span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#111015] text-white transition-transform duration-150 group-hover:scale-105 group-hover:bg-[#FF2D8B]">
                  ${iconArrowUpRight('h-4 w-4')}
                </span>
              </div>
            </article>
          `
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
}

export function renderServicesSection() {
  return `
    <section id="disciplines" class="border-b-2 border-[#111015] bg-white py-16 md:py-24">
      <div class="mx-auto max-w-[1360px] px-5 md:px-8">
        <div class="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div class="max-w-2xl">
            <p class="text-sm font-bold text-[#FF2D8B]">Practice &amp; Capabilities</p>
            <h2 class="font-display mt-2 text-[clamp(2rem,4vw,3.35rem)] leading-[1.04] font-extrabold tracking-tight text-[#111015] [text-wrap:balance]">
              Four disciplines that shape every project in the archive.
            </h2>
          </div>

          <button
            type="button"
            data-nav="services"
            class="inline-flex min-h-[44px] cursor-pointer items-center gap-2 self-start rounded-xl border-2 border-[#111015] bg-[#FAF8F5] px-5 py-2.5 font-display text-sm font-bold text-[#111015] whitespace-nowrap shrink-0 transition-colors hover:bg-[#D9FF4B] md:self-auto"
          >
            <span>Explore Practice Details</span>
            ${iconArrowUpRight('h-4 w-4 shrink-0')}
          </button>
        </div>

        <div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          ${DISCIPLINES.map(
            (item) => `
            <article class="flex flex-col justify-between rounded-2xl border-2 border-[#111015] p-7 transition-transform duration-150 hover:-translate-y-1 hollr-card-shadow ${ACCENT_BG[item.accentColor]}">
              <div>
                <div class="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111015]/15 pb-4">
                  <span class="font-display font-mono-num text-sm font-extrabold ${ACCENT_LABEL[item.accentColor]}">
                    ${esc(item.number)}. ${esc(item.title)}
                  </span>
                  <span class="font-mono-num text-xs font-bold text-[#383542]">
                    ${esc(item.tools)}
                  </span>
                </div>

                <h3 class="font-display mt-5 text-2xl leading-snug font-extrabold text-[#111015] md:text-[1.75rem]">
                  ${esc(item.tagline)}
                </h3>

                <p class="mt-3 text-[15px] leading-relaxed text-[#2C2938]">
                  ${esc(item.description)}
                </p>

                <ul class="mt-5 space-y-2 border-t border-[#111015]/15 pt-4">
                  ${item.craftFocus
                    .map(
                      (focus) => `
                    <li class="flex items-start gap-2.5 text-sm font-medium text-[#111015]">
                      ${iconCheck('mt-0.5 h-4 w-4 shrink-0 text-[#111015]')}
                      <span>${esc(focus)}</span>
                    </li>`
                    )
                    .join('')}
                </ul>
              </div>

              <div class="mt-7 flex items-center justify-end border-t-2 border-[#111015]/15 pt-5">
                <button
                  type="button"
                  data-open-contact="${esc(item.title)}"
                  class="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#111015] bg-white px-4 py-2 font-display text-sm font-bold text-[#111015] whitespace-nowrap shrink-0 transition-colors hover:bg-[#111015] hover:text-[#D9FF4B]"
                >
                  <span>Collaborate on ${esc(item.title)}</span>
                  ${iconArrowUpRight('h-4 w-4 shrink-0')}
                </button>
              </div>
            </article>
          `
          ).join('')}
        </div>
      </div>
    </section>
  `;
}

export function renderCoachingSection() {
  return `
    <section id="recognition" class="border-b-2 border-[#111015] bg-[#111015] py-16 text-white md:py-24">
      <div class="mx-auto max-w-[1360px] px-5 md:px-8">
        <div class="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
          <div class="lg:col-span-7">
            <p class="text-sm font-bold text-[#D9FF4B]">Recognition &amp; Exhibitions</p>
            <h2 class="font-display mt-2 text-[clamp(2.1rem,4.2vw,3.5rem)] leading-[1.03] font-extrabold tracking-tight text-white [text-wrap:balance]">
              Selected awards, museum shows &amp; cultural collaborators.
            </h2>
          </div>
          <div class="lg:col-span-5">
            <p class="text-base leading-relaxed text-[#D4D0DE]">
              Work from the Hollr archive has been exhibited in Zurich and New York and
              recognized across international typography, photography, and digital juries.
            </p>
          </div>
        </div>

        <div class="mt-12 divide-y divide-white/15 rounded-2xl border-2 border-white/20 bg-[#1A1822]">
          ${AWARDS_AND_EXHIBITIONS.map(
            (item) => `
            <div class="grid grid-cols-1 items-center gap-3 px-6 py-5 md:grid-cols-12 md:gap-6">
              <div class="font-mono-num text-sm font-bold text-[#D9FF4B] md:col-span-1">
                ${esc(item.year)}
              </div>
              <div class="flex items-center gap-2.5 font-display text-lg font-extrabold text-white md:col-span-4">
                ${iconAward('h-4 w-4 shrink-0 text-[#FF2D8B]')}
                <span>${esc(item.organization)}</span>
              </div>
              <div class="text-sm font-medium text-[#ECE9F4] md:col-span-4">
                ${esc(item.award)}
              </div>
              <div class="text-xs font-medium text-[#B8B3C7] md:col-span-3 md:text-right">
                ${esc(item.project)} · ${esc(item.category)}
              </div>
            </div>`
          ).join('')}
        </div>

        <div class="mt-12">
          <p class="font-display text-sm font-bold text-[#D9FF4B]">
            Selected Clients, Magazines &amp; Cultural Institutions
          </p>
          <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            ${SELECTED_CLIENTS.map(
              (client) => `
              <div class="flex min-h-[58px] items-center justify-center rounded-xl border border-white/15 bg-[#1A1822] px-4 py-3 text-center font-display text-sm font-bold text-white transition-colors hover:border-[#D9FF4B] hover:text-[#D9FF4B]">
                ${esc(client)}
              </div>`
            ).join('')}
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderPricingAndProof(state) {
  return `
    <section class="border-b-2 border-[#111015] bg-[#FFD6EA] py-16 md:py-20">
      <div class="mx-auto max-w-[1360px] px-5 md:px-8">
        <div class="mb-10 max-w-2xl">
          <p class="text-sm font-bold text-[#111015]">Collaborator Notes</p>
          <h2 class="font-display mt-1 text-[clamp(1.85rem,3.5vw,2.75rem)] leading-tight font-extrabold text-[#111015]">
            Perspectives from editors, curators &amp; architects.
          </h2>
        </div>

        <div class="grid grid-cols-1 gap-6 md:grid-cols-3">
          ${TESTIMONIALS.map(
            (item) => `
            <blockquote class="flex flex-col justify-between rounded-2xl border-2 border-[#111015] bg-white p-6 hollr-card-shadow">
              <div>
                <p class="text-xs font-bold text-[#FF2D8B]">${esc(item.projectContext)}</p>
                <p class="mt-3 text-[15px] leading-relaxed text-[#111015]">“${esc(item.quote)}”</p>
              </div>
              <footer class="mt-6 border-t border-[#111015]/15 pt-4">
                <div class="font-display text-sm font-extrabold text-[#111015]">${esc(item.name)}</div>
                <div class="text-xs font-medium text-[#555261]">${esc(item.role)} · ${esc(item.company)}</div>
              </footer>
            </blockquote>`
          ).join('')}
        </div>
      </div>
    </section>

    <section id="faq" class="bg-[#FAF8F5] py-16 md:py-24">
      <div class="mx-auto max-w-[960px] px-5 md:px-8">
        <div class="text-center">
          <p class="text-sm font-bold text-[#FF2D8B]">Studio &amp; Process</p>
          <h2 class="font-display mt-2 text-[clamp(2rem,4vw,3.1rem)] leading-[1.06] font-extrabold text-[#111015] [text-wrap:balance]">
            Common questions about working together
          </h2>
        </div>

        <div class="mt-10 space-y-4">
          ${FAQS.map((faq) => {
            const isOpen = state.homeFaqId === faq.id;
            return `
              <div class="overflow-hidden rounded-2xl border-2 border-[#111015] bg-white hollr-card-shadow-sm">
                <button
                  type="button"
                  data-home-faq="${esc(faq.id)}"
                  aria-expanded="${isOpen ? 'true' : 'false'}"
                  class="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left font-display text-base font-extrabold text-[#111015] transition-colors hover:bg-[#FAF8F5] md:text-lg"
                >
                  <span>${esc(faq.question)}</span>
                  ${iconChevronDown(`h-5 w-5 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#FF2D8B]' : 'text-[#111015]'}`)}
                </button>
                ${
                  isOpen
                    ? `<div class="border-t-2 border-[#111015]/10 px-6 py-4 text-[15px] leading-relaxed text-[#383542]">${esc(faq.answer)}</div>`
                    : ''
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </section>
  `;
}

export function renderCtaAndFooter(hideCtaBanner) {
  return `
    ${
      !hideCtaBanner
        ? `
      <section class="bg-[#FDF6F8] py-14 md:py-20">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          <div class="relative overflow-hidden rounded-[2.25rem] border-2 border-[#111015] bg-[#FF2D8B] p-8 text-[#111015] hollr-card-shadow md:p-14">
            <div class="inline-flex -rotate-1 items-center gap-2 rounded-full border-2 border-[#111015] bg-[#FFFBF7] px-4 py-1.5 text-xs font-extrabold text-[#111015] hollr-card-shadow-sm">
              <span aria-hidden="true" class="inline-block h-2.5 w-2.5 rounded-full bg-[#22C55E]"></span>
              <span>Booking January: 3 studio spots left</span>
            </div>

            <div class="pointer-events-none absolute top-6 right-8 hidden items-center gap-6 md:flex">
              ${limeBurstSticker('h-14 w-14 -translate-x-24 -translate-y-2')}
              ${megaphoneSticker('h-24 w-24 -rotate-12 translate-y-6')}
              ${heartSticker('h-12 w-12 rotate-12 translate-y-2')}
            </div>

            <h2 class="font-display mt-8 max-w-3xl text-[clamp(2.6rem,6vw,4.9rem)] leading-[0.96] font-extrabold tracking-tight text-[#111015]">
              Ready to make
              <br />
              some <span class="hollr-pop-word inline-block text-white">noise?</span>
            </h2>

            <div class="mt-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <p class="max-w-md text-base leading-relaxed font-medium text-[#111015]">
                Tell us where you are and where you want to be. We’ll reply within one
                business day with honest next steps.
              </p>

              <div class="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  data-open-contact="Free Discovery Call"
                  class="inline-flex min-h-[52px] cursor-pointer items-center gap-3 rounded-full border-2 border-[#111015] bg-[#111015] py-1.5 pr-1.5 pl-6 font-display text-sm font-bold text-white whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#D9FF4B] hover:text-[#111015]"
                >
                  <span>Book a free call</span>
                  <span class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FF2D8B] text-[#111015]">
                    ${iconArrowUpRight('h-4 w-4')}
                  </span>
                </button>

                <button
                  type="button"
                  data-nav="programs"
                  class="inline-flex min-h-[52px] cursor-pointer items-center gap-3 rounded-full border-2 border-[#111015] bg-transparent py-1.5 pr-1.5 pl-6 font-display text-sm font-bold text-[#111015] whitespace-nowrap transition-colors hover:bg-[#FFFBF7]"
                >
                  <span>Join the Loud Lab</span>
                  <span class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#111015] text-[#FF2D8B]">
                    ${iconArrowUpRight('h-4 w-4')}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>`
        : ''
    }

    <footer class="border-t-2 border-[#111015] bg-[#FAF8F5] py-14 text-[#111015]">
      <div class="mx-auto max-w-[1320px] px-5 md:px-8">
        <div class="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div class="md:col-span-5">
            <button
              type="button"
              data-nav="home"
              class="font-display cursor-pointer text-3xl font-extrabold tracking-tight text-[#111015]"
            >
              Hollr.
            </button>
            <p class="mt-3 max-w-sm text-sm leading-relaxed text-[#555261]">
              Creative direction, visual identity, typography, and coaching collective
              helping founders turn bold ideas into unmistakable brands.
            </p>
            <p class="mt-4 text-xs font-medium text-[#555261]">
              hello@hollr.studio · Lisbon &amp; Remote Worldwide
            </p>
          </div>

          <div class="md:col-span-2">
            <div class="font-display text-sm font-extrabold text-[#111015]">Studio</div>
            <ul class="mt-3 space-y-2.5 text-sm text-[#383542]">
              <li><button type="button" data-nav="home" class="cursor-pointer hover:text-[#FF2D8B]">Home</button></li>
              <li><button type="button" data-nav="work" class="cursor-pointer hover:text-[#FF2D8B]">Work</button></li>
              <li><button type="button" data-nav="services" class="cursor-pointer hover:text-[#FF2D8B]">Services</button></li>
              <li><button type="button" data-nav="programs" class="cursor-pointer hover:text-[#FF2D8B]">Programs</button></li>
              <li><button type="button" data-nav="about" class="cursor-pointer hover:text-[#FF2D8B]">About</button></li>
            </ul>
          </div>

          <div class="md:col-span-2">
            <div class="font-display text-sm font-extrabold text-[#111015]">Archive</div>
            <ul class="mt-3 space-y-2.5 text-sm text-[#383542]">
              <li><button type="button" data-nav="journal" class="cursor-pointer hover:text-[#FF2D8B]">Journal</button></li>
              <li><button type="button" data-nav="contact" class="cursor-pointer hover:text-[#FF2D8B]">Contact</button></li>
              <li><button type="button" data-nav="style-guide" class="cursor-pointer hover:text-[#FF2D8B]">Style Guide</button></li>
            </ul>
          </div>

          <div class="md:col-span-3">
            <div class="font-display text-sm font-extrabold text-[#111015]">Collaborate</div>
            <p class="mt-3 text-sm leading-relaxed text-[#555261]">
              Booking fixed-price brand sprints, content days, and Loud Lab cohorts for 2026.
            </p>
          </div>
        </div>

        <div class="mt-12 flex flex-col justify-between gap-4 border-t border-[#111015]/15 pt-6 text-xs text-[#555261] sm:flex-row sm:items-center">
          <span>© 2026 Hollr Studio. All rights reserved.</span>
          <span>Creative Direction · Brand Identity · The Loud Lab</span>
        </div>
      </div>
    </footer>
  `;
}

export function renderCaseStudyModal(project) {
  if (!project) return '';
  return `
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      data-modal-backdrop="case-study"
      class="fixed inset-0 z-50 flex items-center justify-center bg-[#111015]/80 p-4 backdrop-blur-xs"
    >
      <div
        data-modal-card
        class="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border-2 border-[#111015] bg-[#FAF8F5] hollr-card-shadow"
      >
        <button
          type="button"
          aria-label="Close project lightbox"
          data-close-project
          class="absolute top-4 right-4 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border-2 border-[#111015] bg-white text-[#111015] hover:bg-[#D9FF4B]"
        >
          ${iconX('h-5 w-5')}
        </button>

        <div class="aspect-[16/9] w-full overflow-hidden border-b-2 border-[#111015] bg-[#111015]">
          ${smartImg(project.image, project.title, 'h-full w-full object-cover', project.title)}
        </div>

        <div class="p-6 md:p-9">
          <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-[#555261]">
            <span>${esc(project.client)}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(project.category)}</span>
            <span aria-hidden="true">·</span>
            <span class="font-mono-num">${esc(project.year)}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(project.role.join(' / '))}</span>
          </div>

          <h3 id="case-study-title" class="font-display mt-2 text-3xl font-extrabold text-[#111015] md:text-4xl">
            ${esc(project.title)}
          </h3>
          <p class="mt-2 text-base font-medium text-[#383542] md:text-lg">
            ${esc(project.summary)}
          </p>

          <div class="mt-6 grid grid-cols-1 gap-4 rounded-2xl border-2 border-[#111015] p-5 sm:grid-cols-3" style="background-color: ${esc(project.accentBg)}">
            ${project.details
              .map(
                (detail) => `
              <div>
                <div class="font-display font-mono-num text-xl font-extrabold text-[#111015] md:text-2xl">
                  ${esc(detail.value)}
                </div>
                <div class="mt-0.5 text-xs font-bold text-[#383542]">${esc(detail.label)}</div>
              </div>`
              )
              .join('')}
          </div>

          <div class="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div class="rounded-xl border-2 border-[#111015] bg-white p-5">
              <h4 class="font-display text-sm font-extrabold text-[#FF2D8B]">Creative Concept</h4>
              <p class="mt-2 text-sm leading-relaxed text-[#383542]">${esc(project.concept)}</p>
            </div>
            <div class="rounded-xl border-2 border-[#111015] bg-white p-5">
              <h4 class="font-display text-sm font-extrabold text-[#111015]">Craft &amp; Execution</h4>
              <p class="mt-2 text-sm leading-relaxed text-[#383542]">${esc(project.execution)}</p>
            </div>
          </div>

          <blockquote class="mt-6 rounded-xl border-2 border-[#111015] bg-[#111015] p-6 text-white">
            <p class="text-base leading-relaxed">“${esc(project.quote.text)}”</p>
            <footer class="mt-3 text-xs font-bold text-[#D9FF4B]">
              ${esc(project.quote.author)} · ${esc(project.quote.role)}
            </footer>
          </blockquote>

          <div class="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#111015]/15 pt-5">
            <span class="text-sm font-medium text-[#555261]">${esc(project.recognition)}</span>
            <button
              type="button"
              data-inquire-project="${esc(project.id)}"
              class="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#111015] bg-[#D9FF4B] px-6 py-2.5 font-display text-sm font-bold text-[#111015] whitespace-nowrap transition-colors hover:bg-[#FF2D8B] hover:text-white"
            >
              <span>Discuss a Commission</span>
              ${iconArrowRight('h-4 w-4 shrink-0')}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderAboutPage() {
  return `
    <section class="hollr-dot-bg pt-8 pb-16 md:pt-12 md:pb-24">
      <div class="mx-auto max-w-[1360px] px-5 md:px-8">
        ${renderBreadcrumb('About')}
        <div class="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div class="lg:col-span-7">
            <p class="text-sm font-bold text-[#FF2D8B]">Biography &amp; Practice</p>
            <h1 class="font-display mt-2 text-[clamp(2.4rem,5vw,4.35rem)] leading-[1.02] font-extrabold tracking-tight text-[#111015] [text-wrap:balance]">
              Nine years crafting loud visual systems across print, film &amp; digital.
            </h1>
            <p class="mt-5 max-w-2xl text-lg leading-relaxed text-[#383542]">
              Hollr is the independent creative direction practice of Nadia Voss, working
              closely with Marcus Vance on typography engineering and interactive web systems.
              Based in Lisbon &amp; Brooklyn with ongoing collaborations across Zurich, London, and Lagos.
            </p>

            <div class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="rounded-2xl border-2 border-[#111015] bg-white p-5 hollr-card-shadow-sm">
                <div class="font-display text-lg font-extrabold text-[#111015]">Nadia Voss</div>
                <div class="text-xs font-bold text-[#FF2D8B]">Creative Director &amp; Photographer</div>
                <p class="mt-2 text-sm text-[#383542]">
                  Directs museum identities, editorial fashion shoots, 35mm unit photography,
                  and exhibition poster series.
                </p>
              </div>
              <div class="rounded-2xl border-2 border-[#111015] bg-white p-5 hollr-card-shadow-sm">
                <div class="font-display text-lg font-extrabold text-[#111015]">Marcus Vance</div>
                <div class="text-xs font-bold text-[#8E54FF]">Design Technologist &amp; Typographer</div>
                <p class="mt-2 text-sm text-[#383542]">
                  Crafts modular Swiss web layouts, custom display type specimens, and motion
                  choreography.
                </p>
              </div>
            </div>

            <button
              type="button"
              data-open-contact="General Hello / Press"
              class="mt-8 inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#111015] bg-[#D9FF4B] px-6 py-3 font-display text-sm font-bold text-[#111015] hollr-card-shadow-sm hover:bg-[#FF2D8B] hover:text-white"
            >
              <span>Get in Touch</span>
              ${iconArrowRight('h-4 w-4')}
            </button>
          </div>

          <div class="lg:col-span-5">
            <div class="overflow-hidden rounded-2xl border-2 border-[#111015] bg-[#111015] hollr-card-shadow">
              ${smartImg(
                IMAGES.studioWorkshop,
                'Nadia Voss and collaborators reviewing exhibition layouts and typography proofs in studio',
                'aspect-[4/3] w-full object-cover',
                'Hollr Studio Table'
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderStyleGuidePage() {
  const swatches = [
    { name: 'Off-White Canvas', hex: '#FAF8F5', text: '#111015' },
    { name: 'Midnight Ink', hex: '#111015', text: '#FFFFFF' },
    { name: 'Electric Pink', hex: '#FF2D8B', text: '#FFFFFF' },
    { name: 'Acid Lime', hex: '#D9FF4B', text: '#111015' },
    { name: 'Electric Lilac', hex: '#8E54FF', text: '#FFFFFF' },
    { name: 'Pop Tangerine', hex: '#FF6B35', text: '#111015' },
  ];

  return `
    <section class="hollr-dot-bg pt-8 pb-16 md:pt-12 md:pb-24">
      <div class="mx-auto max-w-[1360px] px-5 md:px-8">
        ${renderBreadcrumb('Style Guide')}
        <p class="text-sm font-bold text-[#FF2D8B]">System Tokens &amp; Assets</p>
        <h1 class="font-display mt-2 text-[clamp(2.4rem,5vw,4rem)] leading-tight font-extrabold text-[#111015]">
          Hollr Style Guide
        </h1>
        <p class="mt-3 max-w-2xl text-base text-[#383542]">
          Color tokens, display typography scale, and graphic stickers behind this portfolio.
        </p>

        <h2 class="font-display mt-12 text-2xl font-extrabold text-[#111015]">Color Moods</h2>
        <div class="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          ${swatches
            .map(
              (s) => `
            <div class="overflow-hidden rounded-2xl border-2 border-[#111015] bg-white hollr-card-shadow-sm">
              <div class="flex h-24 items-end p-3 font-mono-num text-xs font-bold" style="background-color: ${esc(s.hex)}; color: ${esc(s.text)}">
                ${esc(s.hex)}
              </div>
              <div class="p-3 font-display text-sm font-bold text-[#111015]">${esc(s.name)}</div>
            </div>`
            )
            .join('')}
        </div>

        <h2 class="font-display mt-14 text-2xl font-extrabold text-[#111015]">Typography Scale</h2>
        <div class="mt-5 space-y-5 rounded-2xl border-2 border-[#111015] bg-white p-7 hollr-card-shadow">
          <div>
            <span class="font-mono-num text-xs font-bold text-[#FF2D8B]">Display · Bricolage Grotesque 800</span>
            <p class="font-display mt-1 text-4xl font-extrabold tracking-tight text-[#111015] md:text-5xl">
              Louder Work Leaves a Mark.
            </p>
          </div>
          <div class="border-t border-[#111015]/15 pt-5">
            <span class="font-mono-num text-xs font-bold text-[#555261]">Body · DM Sans 400 / 500</span>
            <p class="mt-1 max-w-2xl text-base leading-relaxed text-[#383542]">
              Clean editorial prose pairing Swiss grid discipline with vibrant display accents.
            </p>
          </div>
        </div>

        <h2 class="font-display mt-14 text-2xl font-extrabold text-[#111015]">Portfolio Stickers</h2>
        <div class="mt-5 flex flex-wrap items-center gap-8 rounded-2xl border-2 border-[#111015] bg-white p-8 hollr-card-shadow">
          ${boltSticker('h-20 w-20')}
          ${starburstSticker('h-24 w-24', '2026')}
          ${smileSticker('h-20 w-20')}
          ${megaphoneSticker('h-20 w-20')}
        </div>
      </div>
    </section>
  `;
}
