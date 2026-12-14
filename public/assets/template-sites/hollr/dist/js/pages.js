import {
  CONTACT_FAQS,
  IMAGES,
  JOURNAL_POPULAR_TAGS,
  JOURNAL_POSTS,
  KICKOFF_STEPS,
  STUDIO_FAQS,
  STUDIO_SERVICES,
} from './data.js';
import {
  chatBubbleSticker,
  esc,
  heartSticker,
  iconArrowRight,
  iconArrowUpRight,
  iconCalendar,
  iconCheck,
  iconCheckCircle,
  iconMail,
  iconMapPin,
  iconPlus,
  iconX,
  limeBurstSticker,
  limeLightningSticker,
  megaphoneSticker,
  pinkArrowSticker,
  pinkBurstSticker,
  purpleArrowSticker,
  renderBreadcrumb,
  rocketSticker,
  smartImg,
} from './stickers.js';

/* ===================== SERVICES PAGE ===================== */
const SERVICES_TAPE_LIME = [
  'SENIOR TEAM',
  'BRAND STRATEGY',
  'VISUAL IDENTITY',
  'CONTENT DAYS',
  'LAUNCH CAMPAIGNS',
];

const SERVICES_TAPE_DARK = [
  { text: 'CAMPAIGNS', color: 'text-[#FF2D8B]' },
  { text: 'BRAND STRATEGY', color: 'text-[#D9FF4B]' },
  { text: 'VISUAL IDENTITY', color: 'text-[#FF2D8B]' },
  { text: 'CONTENT DAYS', color: 'text-white' },
  { text: 'SENIOR TEAM', color: 'text-[#D9FF4B]' },
];

export function renderServicePreviewCard(activeIdx) {
  const activeService = STUDIO_SERVICES[activeIdx] || STUDIO_SERVICES[0];
  return `
    <div class="overflow-hidden rounded-[26px] border-2 border-[#111015] bg-[#FFFBF7] shadow-[6px_6px_0px_#111015]">
      <div class="relative aspect-[4/3] w-full overflow-hidden border-b-2 border-[#111015] bg-[#111015]">
        ${smartImg(
          activeService.image,
          activeService.title,
          'h-full w-full object-cover animate-page-enter',
          activeService.title
        )}
        <span class="absolute top-4 left-4 rounded-full bg-[#111015] px-4 py-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-white">
          ${esc(activeService.badge)}
        </span>
      </div>

      <div class="p-6">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-display text-xl font-extrabold text-[#111015]">
            ${esc(activeService.title)}
          </h3>
          <span class="rounded-full border border-[#111015] bg-[#D9FF4B] px-3 py-0.5 font-mono-num text-xs font-bold text-[#111015]">
            ${esc(activeService.price)}
          </span>
        </div>

        <p class="mt-2.5 text-sm leading-relaxed text-[#4E4B59]">
          ${esc(activeService.summary)}
        </p>

        <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#111015]/25 pt-4">
          <span class="text-xs font-semibold text-[#555261]">
            ${esc(activeService.deliverables)}
          </span>
          <button
            type="button"
            data-open-contact="${esc(activeService.title)}"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] border-[#111015] bg-[#FF2D8B] px-4 py-1.5 font-display text-xs font-bold text-[#111015] whitespace-nowrap transition-colors hover:bg-[#D9FF4B]"
          >
            <span>Start ${esc(activeService.title.toLowerCase())}</span>
            ${iconArrowUpRight('h-3.5 w-3.5')}
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderServicesPage(state) {
  const activeIdx = state.serviceIdx ?? 0;

  return `
    <div class="hollr-dot-bg text-[#111015]">
      <section class="pt-8 pb-10 md:pt-12 md:pb-14">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          ${renderBreadcrumb('Services')}

          <div class="mt-2 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div class="lg:col-span-7">
              <h1 class="font-display text-[clamp(3.25rem,7.2vw,5.75rem)] leading-[0.94] font-extrabold tracking-tight text-[#111015]">
                Brands built
                <br />
                to be
                <span class="hollr-pop-word inline-block -rotate-2 text-[#FF2D8B]">heard.</span>
              </h1>
            </div>

            <div class="flex items-center justify-around gap-4 pt-2 lg:col-span-5 lg:justify-end lg:gap-10">
              ${purpleArrowSticker('h-14 w-14 -rotate-6 md:h-16 md:w-16')}
              ${limeLightningSticker('h-24 w-24 md:h-28 md:w-28')}
              ${pinkBurstSticker('h-16 w-16 translate-y-10 md:h-20 md:w-20')}
            </div>
          </div>

          <div class="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <p class="max-w-lg text-base leading-relaxed text-[#383542] md:text-lg">
              Four services, one small senior team. Pick one, or let us run the whole
              thing from first idea to launch day. Every project is tied to one number
              that matters.
            </p>

            <div class="flex flex-wrap items-center gap-6">
              <button
                type="button"
                data-open-contact=""
                class="inline-flex min-h-[50px] cursor-pointer items-center gap-3 rounded-full border-[1.5px] border-[#111015] bg-[#FF2D8B] py-1.5 pr-1.5 pl-6 font-display text-sm font-bold text-[#111015] whitespace-nowrap shrink-0 transition-colors hover:bg-[#D9FF4B]"
              >
                <span>Start a project</span>
                <span class="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#111015] text-[#FF2D8B]">
                  ${iconArrowUpRight('h-4 w-4')}
                </span>
              </button>

              <button
                type="button"
                data-scroll-to="services-faq"
                class="inline-flex cursor-pointer items-center gap-1.5 border-b-2 border-[#111015] pb-1 font-display text-sm font-bold text-[#111015] whitespace-nowrap transition-colors hover:border-[#FF2D8B] hover:text-[#FF2D8B]"
              >
                <span>See pricing</span>
                ${iconArrowUpRight('h-4 w-4')}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div aria-hidden="true" class="relative z-10 overflow-hidden py-7 select-none">
        <div class="relative -mx-6 rotate-2 border-y-2 border-[#111015] bg-[#D9FF4B] py-3">
          <div class="animate-marquee-left flex w-max items-center whitespace-nowrap">
            ${[...SERVICES_TAPE_LIME, ...SERVICES_TAPE_LIME, ...SERVICES_TAPE_LIME, ...SERVICES_TAPE_LIME]
              .map(
                (item) => `
              <span class="font-display inline-flex items-center text-lg font-extrabold tracking-wide text-[#111015] uppercase md:text-xl">
                <span class="px-5">${esc(item)}</span>
                <span class="text-[#FF2D8B]">✦</span>
              </span>`
              )
              .join('')}
          </div>
        </div>

        <div class="relative -mx-6 -mt-5 -rotate-2 border-y-2 border-[#111015] bg-[#111015] py-3.5">
          <div class="animate-marquee-right flex w-max items-center whitespace-nowrap">
            ${[...SERVICES_TAPE_DARK, ...SERVICES_TAPE_DARK, ...SERVICES_TAPE_DARK]
              .map(
                (item) => `
              <span class="font-display inline-flex items-center text-lg font-extrabold tracking-wide uppercase md:text-xl">
                <span class="px-5 ${esc(item.color)}">${esc(item.text)}</span>
                <span class="text-white">✦</span>
              </span>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <section class="py-16 md:py-24">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          <div class="flex items-center gap-2 text-xs font-bold tracking-[0.14em] uppercase text-[#111015]">
            <span aria-hidden="true" class="inline-block h-2.5 w-2.5 rounded-full bg-[#FF2D8B]"></span>
            <span>Pick Your Service</span>
          </div>

          <div class="mt-3 grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
            <div class="lg:col-span-6">
              <h2 class="font-display text-[clamp(2.4rem,5vw,3.9rem)] leading-[1.04] font-extrabold tracking-tight text-[#111015]">
                Four ways we
                <br />
                make you
                <span class="inline-block -rotate-2 rounded-2xl border-2 border-[#111015] bg-[#D9FF4B] px-4 py-0.5 shadow-[4px_4px_0px_#111015]">louder.</span>
              </h2>
            </div>

            <div class="lg:col-span-6">
              <p class="max-w-md text-sm leading-relaxed text-[#4E4B59] md:text-base">
                Hover a service to preview it. Each one runs on its own, or together as one launch.
              </p>
            </div>
          </div>

          <div class="mt-12 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div class="border-b-[1.5px] border-[#111015] lg:col-span-6">
              ${STUDIO_SERVICES.map((service, idx) => {
                const isActive = idx === activeIdx;
                return `
                  <button
                    type="button"
                    data-service-row="${idx}"
                    data-open-contact="${esc(service.title)}"
                    class="group flex w-full cursor-pointer items-center justify-between gap-4 border-t-[1.5px] border-[#111015] px-2 py-6 text-left transition-colors ${
                      isActive ? 'bg-[#FFFBF7]/75' : 'hover:bg-[#FFFBF7]/50'
                    }"
                  >
                    <div class="flex items-center gap-5 sm:gap-8">
                      <span class="font-mono-num text-xs font-bold text-[#6B6878] tabular-nums">${esc(service.num)}</span>
                      <span class="font-display text-2xl font-extrabold tracking-tight transition-colors sm:text-[1.9rem] ${
                        isActive ? 'text-[#111015]' : 'text-[#111015]/85 group-hover:text-[#FF2D8B]'
                      }">
                        ${esc(service.title)}
                      </span>
                    </div>

                    <div class="flex items-center gap-3 sm:gap-4 shrink-0">
                      <span class="rounded-full border-[1.5px] border-[#111015] bg-[#FFFBF7] px-3.5 py-1 text-xs font-medium text-[#111015] whitespace-nowrap">
                        ${esc(service.timeline)}
                      </span>

                      <span class="inline-flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-[#111015] transition-colors ${
                        isActive
                          ? 'bg-[#111015] text-[#D9FF4B]'
                          : 'bg-[#FFFBF7] text-[#111015] group-hover:bg-[#FF2D8B] group-hover:text-white'
                      }">
                        ${isActive ? iconArrowRight('h-4 w-4') : iconArrowUpRight('h-4 w-4')}
                      </span>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>

            <div id="service-preview-slot" class="lg:col-span-6">
              ${renderServicePreviewCard(activeIdx)}
            </div>
          </div>
        </div>
      </section>

      <section id="services-faq" class="pt-8 pb-20 md:pt-12 md:pb-28">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          <div class="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            <div class="lg:col-span-5">
              <div class="flex items-center gap-2 text-xs font-bold tracking-[0.14em] uppercase text-[#111015]">
                <span aria-hidden="true" class="inline-block h-2.5 w-2.5 rounded-full bg-[#FF2D8B]"></span>
                <span>Studio FAQ</span>
              </div>

              <h2 class="font-display mt-3 text-[clamp(2.5rem,5vw,3.9rem)] leading-[1.03] font-extrabold tracking-tight text-[#111015]">
                Good
                <br />
                <span class="mt-1 inline-block -rotate-2 rounded-2xl border-2 border-[#111015] bg-[#FFC2DF] px-4 py-0.5 shadow-[4px_4px_0px_#111015]">questions.</span>
              </h2>

              <div class="mt-9 -rotate-1 rounded-[26px] border-2 border-[#111015] bg-[#A5DCFF] p-6 shadow-[5px_5px_0px_#111015]">
                <div class="flex items-center gap-3.5">
                  <div class="h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#111015] bg-[#FF2D8B]">
                    ${smartImg(IMAGES.founderPortrait, 'Ama Boateng', 'h-full w-full object-cover object-top', 'AB')}
                  </div>
                  <div>
                    <div class="font-display text-base font-extrabold text-[#111015]">Not sure what you need?</div>
                    <div class="text-xs font-medium text-[#2C2938]">We’ll tell you in 20 minutes</div>
                  </div>
                </div>

                <p class="mt-4 text-sm leading-relaxed text-[#111015]">
                  Book a free call and we’ll point you to the one service that moves your number, or tell you to wait.
                </p>

                <button
                  type="button"
                  data-open-contact="Free 20-min Intro Call"
                  class="mt-5 inline-flex min-h-[46px] cursor-pointer items-center gap-3 rounded-full bg-[#111015] py-1.5 pr-1.5 pl-5 font-display text-sm font-bold text-white whitespace-nowrap transition-transform duration-150 hover:scale-[1.02]"
                >
                  <span>Book a free call</span>
                  <span class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FF2D8B] text-[#111015]">
                    ${iconArrowUpRight('h-4 w-4')}
                  </span>
                </button>
              </div>
            </div>

            <div class="border-b-[1.5px] border-[#111015] lg:col-span-7">
              ${STUDIO_FAQS.map((faq) => {
                const isOpen = state.servicesFaqId === faq.id;
                return `
                  <div class="border-t-[1.5px] border-[#111015]">
                    <button
                      type="button"
                      data-services-faq="${esc(faq.id)}"
                      aria-expanded="${isOpen ? 'true' : 'false'}"
                      class="flex w-full cursor-pointer items-center justify-between gap-4 py-6 text-left"
                    >
                      <span class="font-display text-xl font-extrabold text-[#111015] sm:text-2xl">${esc(faq.question)}</span>
                      <span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#111015] transition-colors ${
                        isOpen
                          ? 'bg-[#FF2D8B] text-[#111015]'
                          : 'bg-[#FFFBF7] text-[#111015] hover:bg-[#D9FF4B]'
                      }">
                        ${isOpen ? iconX('h-4 w-4') : iconPlus('h-4 w-4')}
                      </span>
                    </button>
                    ${
                      isOpen
                        ? `<div class="pb-6 pr-12 text-sm leading-relaxed text-[#4E4B59] sm:text-base">${esc(faq.answer)}</div>`
                        : ''
                    }
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

/* ===================== PROGRAMS PAGE ===================== */
const PROGRAMS_TAPE_LIME = ['SAY IT LOUDER', 'LEARN TO BE LOUD', 'AMA BOATENG', 'LIVE ONLINE'];
const PROGRAMS_TAPE_DARK = [
  { text: 'FREE WORKSHOPS', color: 'text-[#FF2D8B]' },
  { text: 'FREE MASTERCLASS', color: 'text-[#D9FF4B]' },
  { text: 'THE LOUD LAB', color: 'text-[#FF2D8B]' },
  { text: '1:1 COACHING', color: 'text-[#D9FF4B]' },
];

export function renderProgramsPage(state) {
  const paymentMode = state.paymentMode || 'full';

  return `
    <div class="hollr-dot-bg text-[#111015]">
      <section class="relative overflow-hidden pt-8 pb-16 md:pt-12 md:pb-20">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          ${renderBreadcrumb('Programs')}

          <div class="relative mt-4">
            <div class="pointer-events-none absolute -top-12 right-4 hidden items-center gap-10 lg:flex">
              ${limeBurstSticker('h-16 w-16 -translate-x-28 translate-y-2')}
              ${rocketSticker('h-28 w-24 translate-y-4')}
            </div>

            <h1 class="font-display text-[clamp(3.3rem,7.8vw,6.1rem)] leading-[0.95] font-extrabold tracking-tight text-[#111015]">
              Learn to be
              <span class="hollr-pop-word inline-block -rotate-2 text-[#FF2D8B]">loud.</span>
            </h1>
          </div>

          <div class="mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div class="lg:col-span-7">
              <p class="max-w-xl text-lg leading-relaxed text-[#383542] md:text-xl">
                The same playbook our studio uses for paying clients, taught by head coach
                Ama Boateng. Start with a free class, learn with a group of twelve, or go
                all in with 1:1.
              </p>

              <div class="mt-8 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  data-scroll-to="compare-programs"
                  class="inline-flex min-h-[56px] cursor-pointer items-center gap-4 rounded-full border-2 border-[#111015] bg-[#FF2D8B] py-2 pr-2 pl-6 font-display text-base font-bold text-[#111015] hollr-card-shadow-sm transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#D9FF4B]"
                >
                  <span>Compare programs</span>
                  <span class="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#111015] text-[#FF2D8B]">
                    ${iconArrowUpRight('h-4 w-4')}
                  </span>
                </button>

                <button
                  type="button"
                  data-open-contact="One-Day Workshop"
                  class="inline-flex cursor-pointer items-center gap-1.5 border-b-2 border-[#111015] pb-1 font-display text-base font-bold text-[#111015] transition-colors hover:border-[#FF2D8B] hover:text-[#FF2D8B]"
                >
                  <span>Or try a one-day workshop</span>
                  ${iconArrowUpRight('h-4 w-4')}
                </button>
              </div>

              <div class="mt-10 hidden justify-end pr-12 lg:flex">
                ${chatBubbleSticker('h-20 w-24 -rotate-6')}
              </div>
            </div>

            <div class="lg:col-span-5">
              <div
                data-open-contact="The Loud Lab — Cohort No. 07"
                class="group mx-auto max-w-md rotate-2 cursor-pointer rounded-[1.75rem] border-2 border-[#111015] bg-[#FFFBF7] p-6 hollr-card-shadow transition-transform duration-200 hover:rotate-0 md:p-7"
              >
                <div class="flex items-center justify-between text-xs font-extrabold tracking-widest text-[#111015] uppercase">
                  <span class="inline-flex items-center gap-2">
                    <span aria-hidden="true" class="inline-block h-2.5 w-2.5 rounded-full bg-[#22C55E]"></span>
                    Next Cohort
                  </span>
                  <span class="font-mono-num text-[#555261]">NO. 07</span>
                </div>

                <div class="mt-4 flex flex-wrap items-baseline gap-3">
                  <span class="hollr-pop-word-sm font-display text-4xl font-extrabold text-[#FF2D8B] md:text-5xl">Jan 12</span>
                  <span class="text-sm font-medium text-[#555261]">8 weeks · live · online</span>
                </div>

                <h2 class="font-display mt-3 text-2xl font-extrabold text-[#111015]">The Loud Lab</h2>

                <div class="mt-6 flex items-center justify-between text-xs font-bold text-[#111015]">
                  <span>Seats left</span>
                  <span class="font-mono-num">6 / 12</span>
                </div>

                <div class="mt-2 h-4 w-full overflow-hidden rounded-full border-[1.5px] border-[#111015] bg-white">
                  <div class="hollr-stripe-pink h-full w-1/2 border-r-[1.5px] border-[#111015]"></div>
                </div>

                <div class="mt-6 flex items-center justify-between">
                  <div class="flex -space-x-2.5">
                    <div class="h-10 w-10 overflow-hidden rounded-full border-2 border-[#111015] bg-[#FFD6EA]">
                      ${smartImg(IMAGES.founderPortrait, 'Cohort member', 'h-full w-full object-cover object-top', 'AB')}
                    </div>
                    <div class="h-10 w-10 overflow-hidden rounded-full border-2 border-[#111015] bg-[#D9FF4B]">
                      ${smartImg(IMAGES.studioWorkshop, 'Cohort member', 'h-full w-full object-cover', 'NK')}
                    </div>
                    <div class="h-10 w-10 overflow-hidden rounded-full border-2 border-[#111015] bg-[#E3D4FF]">
                      ${smartImg(IMAGES.fashionEditorial, 'Cohort member', 'h-full w-full object-cover object-top', 'EM')}
                    </div>
                  </div>

                  <span class="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#111015] text-white transition-transform duration-150 group-hover:scale-105 group-hover:bg-[#FF2D8B]">
                    ${iconArrowUpRight('h-5 w-5')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div aria-hidden="true" class="relative z-10 overflow-hidden py-6 select-none">
        <div class="relative -mx-6 rotate-2 border-y-2 border-[#111015] bg-[#D9FF4B] py-3">
          <div class="animate-marquee-left flex w-max items-center whitespace-nowrap">
            ${[...PROGRAMS_TAPE_LIME, ...PROGRAMS_TAPE_LIME, ...PROGRAMS_TAPE_LIME, ...PROGRAMS_TAPE_LIME]
              .map(
                (item) => `
              <span class="font-display inline-flex items-center text-lg font-extrabold tracking-wide text-[#111015] uppercase md:text-xl">
                <span class="px-5">${esc(item)}</span>
                <span class="text-[#FF2D8B]">✦</span>
              </span>`
              )
              .join('')}
          </div>
        </div>

        <div class="relative -mx-6 -mt-5 -rotate-2 border-y-2 border-[#111015] bg-[#111015] py-3.5">
          <div class="animate-marquee-right flex w-max items-center whitespace-nowrap">
            ${[...PROGRAMS_TAPE_DARK, ...PROGRAMS_TAPE_DARK, ...PROGRAMS_TAPE_DARK]
              .map(
                (item) => `
              <span class="font-display inline-flex items-center text-lg font-extrabold tracking-wide uppercase md:text-xl">
                <span class="px-5 ${esc(item.color)}">${esc(item.text)}</span>
                <span class="text-white">✦</span>
              </span>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <section id="compare-programs" class="py-16 md:py-24">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          <div class="text-center">
            <div class="inline-flex items-center gap-2 text-xs font-extrabold tracking-widest text-[#111015] uppercase">
              <span class="inline-block h-2 w-2 rounded-full bg-[#FF2D8B]" aria-hidden="true"></span>
              <span>Three Ways In</span>
            </div>

            <h2 class="font-display mt-3 text-[clamp(2.4rem,5.2vw,4.35rem)] leading-[1.04] font-extrabold tracking-tight text-[#111015]">
              Start free.
              <span class="inline-block -rotate-2 rounded-2xl border-2 border-[#111015] bg-[#D9FF4B] px-5 py-1 text-[#111015] hollr-card-shadow-sm">
                Go all in.
              </span>
            </h2>

            <p class="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#555261] md:text-lg">
              Every program runs on the LOUD method: Listen, Own it, Unmute, Deliver. The
              difference is how much of Ama you get.
            </p>

            <div role="group" aria-label="Choose payment schedule" class="mt-7 inline-flex items-center rounded-full border-2 border-[#111015] bg-white p-1.5">
              <button
                type="button"
                data-payment-mode="full"
                class="min-h-[40px] cursor-pointer rounded-full px-5 py-1.5 font-display text-sm font-bold transition-colors ${
                  paymentMode === 'full'
                    ? 'bg-[#111015] text-white'
                    : 'text-[#111015] hover:bg-[#FAF8F5]'
                }"
              >
                Pay in full
              </button>
              <button
                type="button"
                data-payment-mode="split"
                class="min-h-[40px] cursor-pointer rounded-full px-5 py-1.5 font-display text-sm font-bold transition-colors ${
                  paymentMode === 'split'
                    ? 'bg-[#111015] text-white'
                    : 'text-[#111015] hover:bg-[#FAF8F5]'
                }"
              >
                3 payments
              </button>
            </div>
          </div>

          <div class="mt-12 grid grid-cols-1 items-stretch gap-7 lg:grid-cols-3">
            <article class="flex flex-col justify-between rounded-[2rem] border-2 border-[#111015] bg-[#FFFBF7] p-7 hollr-card-shadow">
              <div>
                <div class="inline-flex rounded-full border-[1.5px] border-[#111015] bg-white px-3.5 py-1 font-mono-num text-xs font-extrabold tracking-wider text-[#111015] uppercase">
                  Step 1
                </div>

                <h3 class="font-display mt-5 text-3xl font-extrabold text-[#111015]">Free Masterclass</h3>
                <p class="mt-2 text-sm leading-relaxed text-[#555261]">
                  A 60-minute live teardown on positioning, voice, and making quiet brands
                  impossible to ignore.
                </p>

                <div class="font-display font-mono-num mt-6 text-4xl font-extrabold text-[#111015]">Free</div>
                <div class="mt-1 text-xs font-medium text-[#555261]">Monthly live session · replay included</div>

                <ul class="mt-6 space-y-2.5 border-t-2 border-[#111015]/15 pt-5 text-sm font-medium text-[#111015]">
                  <li class="flex items-start gap-2.5">${iconCheck('mt-0.5 h-4 w-4 shrink-0')}<span>Live LOUD method walkthrough</span></li>
                  <li class="flex items-start gap-2.5">${iconCheck('mt-0.5 h-4 w-4 shrink-0')}<span>Hot-seat brand audit Q&amp;A</span></li>
                  <li class="flex items-start gap-2.5">${iconCheck('mt-0.5 h-4 w-4 shrink-0')}<span>Downloadable positioning worksheet</span></li>
                </ul>
              </div>

              <button
                type="button"
                data-open-contact="Free Masterclass Seat"
                class="mt-8 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-[#111015] bg-white px-5 py-3 font-display text-sm font-bold text-[#111015] transition-colors hover:bg-[#D9FF4B]"
              >
                <span>Save free seat</span>
                ${iconArrowUpRight('h-4 w-4')}
              </button>
            </article>

            <article class="relative flex flex-col justify-between rounded-[2rem] border-2 border-[#111015] bg-[#FF2D8B] p-7 text-[#111015] hollr-card-shadow">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex rounded-full border-[1.5px] border-[#111015] bg-white px-3.5 py-1 font-mono-num text-xs font-extrabold tracking-wider text-[#111015] uppercase">
                  Step 2
                </span>
                <span class="-rotate-2 rounded-xl border-2 border-[#111015] bg-[#D9FF4B] px-3 py-1 font-display text-xs font-extrabold text-[#111015]">
                  Next: Jan 12
                </span>
              </div>

              <div class="mt-5">
                <h3 class="font-display text-3xl font-extrabold text-[#111015]">The Loud Lab</h3>
                <p class="mt-2 text-sm leading-relaxed text-[#111015]/90">
                  Our signature 8-week live group cohort with twelve founders rebuilding
                  their brand, pitch, and creative direction together.
                </p>

                <div class="font-display font-mono-num mt-6 text-4xl font-extrabold text-[#111015]">
                  ${paymentMode === 'full' ? '$1,800' : '3 × $600'}
                </div>
                <div class="mt-1 text-xs font-bold text-[#111015]/80">
                  ${paymentMode === 'full' ? 'One-time cohort tuition · 6 of 12 seats left' : 'Monthly installments · 0% interest'}
                </div>

                <ul class="mt-6 space-y-2.5 border-t-2 border-[#111015]/20 pt-5 text-sm font-bold text-[#111015]">
                  <li class="flex items-start gap-2.5">${iconCheck('mt-0.5 h-4 w-4 shrink-0')}<span>8 weekly live critiques with Ama Boateng</span></li>
                  <li class="flex items-start gap-2.5">${iconCheck('mt-0.5 h-4 w-4 shrink-0')}<span>Complete LOUD studio Notion &amp; Figma kit</span></li>
                  <li class="flex items-start gap-2.5">${iconCheck('mt-0.5 h-4 w-4 shrink-0')}<span>Private peer group of 12 founders</span></li>
                </ul>
              </div>

              <button
                type="button"
                data-open-contact="The Loud Lab — Cohort No. 07"
                class="mt-8 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-[#111015] bg-[#D9FF4B] px-5 py-3 font-display text-sm font-bold text-[#111015] transition-colors hover:bg-white"
              >
                <span>Join Cohort No. 07</span>
                ${iconArrowUpRight('h-4 w-4')}
              </button>
            </article>

            <article class="flex flex-col justify-between rounded-[2rem] border-2 border-[#111015] bg-[#6D28D9] p-7 text-white hollr-card-shadow">
              <div>
                <div class="inline-flex rounded-full border-[1.5px] border-white/60 px-3.5 py-1 font-mono-num text-xs font-extrabold tracking-wider text-white uppercase">
                  Step 3
                </div>

                <h3 class="font-display mt-5 text-3xl font-extrabold text-white">1:1 Intensive</h3>
                <p class="mt-2 text-sm leading-relaxed text-white/85">
                  Private creative direction and brand coaching directly with Ama Boateng
                  for founders ready to move fast.
                </p>

                <div class="font-display font-mono-num mt-6 text-4xl font-extrabold text-[#D9FF4B]">
                  ${paymentMode === 'full' ? '$4,200' : '3 × $1,400'}
                </div>
                <div class="mt-1 text-xs font-medium text-white/80">
                  ${paymentMode === 'full' ? '6-week private advisory · 2 spots per month' : 'Split across 3 monthly payments'}
                </div>

                <ul class="mt-6 space-y-2.5 border-t-2 border-white/20 pt-5 text-sm font-medium text-white">
                  <li class="flex items-start gap-2.5">${iconCheck('mt-0.5 h-4 w-4 shrink-0 text-[#D9FF4B]')}<span>Bi-weekly 1:1 private working sessions</span></li>
                  <li class="flex items-start gap-2.5">${iconCheck('mt-0.5 h-4 w-4 shrink-0 text-[#D9FF4B]')}<span>Async Loom reviews on decks &amp; copy</span></li>
                  <li class="flex items-start gap-2.5">${iconCheck('mt-0.5 h-4 w-4 shrink-0 text-[#D9FF4B]')}<span>Custom launch &amp; creative roadmap</span></li>
                </ul>
              </div>

              <button
                type="button"
                data-open-contact="1:1 Intensive Coaching"
                class="mt-8 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-[#111015] bg-white px-5 py-3 font-display text-sm font-bold text-[#111015] transition-colors hover:bg-[#D9FF4B]"
              >
                <span>Apply for 1:1</span>
                ${iconArrowUpRight('h-4 w-4')}
              </button>
            </article>
          </div>
        </div>
      </section>
    </div>
  `;
}

/* ===================== JOURNAL PAGE ===================== */
const JOURNAL_FILTERS = ['All', 'Planning', 'Content', 'Pricing', 'Visibility', 'Coaching'];

const FEATURED_ISSUES = [
  {
    issue: '#112',
    title: 'Your bio is a sales page',
    meta: 'Sunday · 3 min',
    bg: 'bg-[#FFFBF7]',
    rotate: '-rotate-3',
    articleId: 'your-bio-is-a-sales-page',
  },
  {
    issue: '#111',
    title: 'The 2-minute pricing test',
    meta: 'Sunday · 4 min',
    bg: 'bg-[#D9FF4B]',
    rotate: 'rotate-2',
    articleId: 'raise-your-prices-kindly',
  },
  {
    issue: '#110',
    title: 'Steal this launch calendar',
    meta: 'Sunday · 3 min',
    bg: 'bg-[#FFD6EA]',
    rotate: '-rotate-2',
    articleId: 'steal-this-launch-calendar',
  },
];

const TOP_READS = [
  {
    num: '01',
    title: 'The 4-hour content week',
    reads: '2.4k reads this month',
    articleId: 'four-hour-content-week',
  },
  {
    num: '02',
    title: 'Raise your prices kindly',
    reads: '1.8k reads this month',
    articleId: 'raise-your-prices-kindly',
  },
  {
    num: '03',
    title: 'Hooks for camera-shy founders',
    reads: '1.5k reads this month',
    articleId: 'hooks-for-camera-shy-founders',
  },
];

export function renderJournalPage(state) {
  const selectedCategory = state.journalCategory || 'All';
  const selectedTag = state.journalTag || null;

  const getCategoryCount = (cat) =>
    cat === 'All'
      ? JOURNAL_POSTS.length
      : JOURNAL_POSTS.filter((p) => p.category === cat).length;

  const filteredPosts = JOURNAL_POSTS.filter((post) => {
    const matchesCat = selectedCategory === 'All' || post.category === selectedCategory;
    const matchesTag =
      !selectedTag ||
      post.tags.includes(selectedTag) ||
      post.title.toLowerCase().includes(selectedTag.replace('#', '').toLowerCase());
    return matchesCat && matchesTag;
  });

  return `
    <div class="hollr-dot-bg text-[#111015]">
      <section class="pt-8 pb-12 md:pt-12 md:pb-16">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          ${renderBreadcrumb('Journal')}

          <div class="mt-2 grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            <div class="lg:col-span-6">
              <h1 class="font-display text-[clamp(3.1rem,6.6vw,5.25rem)] leading-[0.96] font-extrabold tracking-tight text-[#111015]">
                Notes on
                <br />
                growing
                <span class="hollr-pop-word inline-block -rotate-2 text-[#FF2D8B] whitespace-nowrap">out loud.</span>
              </h1>

              <p class="mt-7 max-w-lg text-base leading-relaxed text-[#383542] md:text-lg">
                Short, practical reads on brand, content, pricing and visibility. Written
                by the studio team and tested inside the Loud Lab.
              </p>
            </div>

            <div class="lg:col-span-6">
              <div class="mb-8 flex items-center justify-around gap-6 sm:justify-end sm:gap-10">
                ${limeBurstSticker('h-14 w-14 -rotate-6 md:h-16 md:w-16')}
                ${chatBubbleSticker('h-20 w-24 -mt-4 md:h-24 md:w-28')}
                ${pinkArrowSticker('h-12 w-12 translate-y-6 md:h-14 md:w-14')}
              </div>

              <div class="grid grid-cols-3 gap-3 sm:gap-4">
                <div class="-rotate-1 rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-4 hollr-card-shadow-sm">
                  <div class="hollr-pop-word-sm font-display font-mono-num text-2xl font-extrabold text-[#FF2D8B] md:text-3xl">48</div>
                  <div class="mt-1 text-xs font-medium text-[#383542]">Articles</div>
                </div>
                <div class="rotate-1 rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-4 hollr-card-shadow-sm">
                  <div class="hollr-pop-word-sm font-display font-mono-num text-2xl font-extrabold text-[#FF2D8B] md:text-3xl">6 min</div>
                  <div class="mt-1 text-xs font-medium text-[#383542]">Average read</div>
                </div>
                <div class="-rotate-1 rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-4 hollr-card-shadow-sm">
                  <div class="hollr-pop-word-sm font-display font-mono-num text-2xl font-extrabold text-[#FF2D8B] md:text-3xl">12k</div>
                  <div class="mt-1 text-xs font-medium text-[#383542]">Newsletter readers</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="journal-articles-grid" class="pt-6 pb-16 md:pb-20">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          <div class="flex items-center gap-2 text-xs font-bold tracking-[0.14em] uppercase text-[#111015]">
            <span aria-hidden="true" class="inline-block h-2.5 w-2.5 rounded-full bg-[#FF2D8B]"></span>
            <span>All Articles</span>
          </div>

          <h2 class="font-display mt-3 text-[clamp(2.3rem,5vw,3.9rem)] leading-[1.06] font-extrabold tracking-tight text-[#111015]">
            Fresh from the
            <span class="inline-block -rotate-2 rounded-2xl border-2 border-[#111015] bg-[#D9FF4B] px-4 py-0.5 shadow-[4px_4px_0px_#111015]">journal.</span>
          </h2>

          <div class="mt-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div role="group" aria-label="Filter journal articles" class="flex flex-wrap items-center gap-2.5">
              ${JOURNAL_FILTERS.map((cat) => {
                const isActive = selectedCategory === cat;
                return `
                  <button
                    type="button"
                    data-journal-filter="${esc(cat)}"
                    class="inline-flex min-h-[42px] cursor-pointer items-baseline gap-1 rounded-full border-[1.5px] border-[#111015] px-4 py-2 text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                      isActive ? 'bg-[#111015] text-white' : 'bg-[#FFFBF7] text-[#111015] hover:bg-[#D9FF4B]'
                    }"
                  >
                    <span>${esc(cat)}</span>
                    <sup class="font-mono-num text-[10px] font-bold opacity-80">${getCategoryCount(cat)}</sup>
                  </button>
                `;
              }).join('')}
            </div>

            <div class="flex items-center gap-3 text-sm font-medium text-[#555261]">
              ${
                selectedTag
                  ? `<button type="button" data-journal-tag="${esc(selectedTag)}" class="cursor-pointer rounded-full border border-[#111015] bg-[#D9FF4B] px-3 py-1 text-xs font-bold text-[#111015] hover:bg-[#FF2D8B] hover:text-white">Tag: ${esc(selectedTag)} ×</button>`
                  : ''
              }
              <span>
                Showing <strong class="font-mono-num font-bold text-[#111015] tabular-nums">${String(filteredPosts.length).padStart(2, '0')}</strong> ${filteredPosts.length === 1 ? 'article' : 'articles'}
              </span>
            </div>
          </div>

          <hr class="mt-6 border-t border-dashed border-[#111015]/40" />

          ${
            filteredPosts.length === 0
              ? `
            <div class="mt-12 rounded-3xl border-2 border-[#111015] bg-[#FFFBF7] p-10 text-center shadow-[4px_4px_0px_#111015]">
              <p class="font-display text-xl font-extrabold text-[#111015]">No articles match both filters.</p>
              <button type="button" data-reset-journal class="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-[#111015] bg-[#D9FF4B] px-5 py-2 font-display text-sm font-bold text-[#111015]">
                Reset filters
              </button>
            </div>`
              : `
            <div class="mt-10 grid grid-cols-1 gap-x-7 gap-y-11 md:grid-cols-2 lg:grid-cols-3">
              ${filteredPosts
                .map(
                  (post) => `
                <article class="group flex flex-col">
                  <button
                    type="button"
                    data-open-article="${esc(post.id)}"
                    class="flex h-full cursor-pointer flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF2D8B]"
                  >
                    <div class="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] border-[1.5px] border-[#111015] bg-[#111015] shadow-[4px_4px_0px_#111015] transition-transform duration-200 group-hover:-translate-y-1">
                      ${smartImg(post.image, post.title, 'h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]', post.category)}
                      <span class="absolute top-3.5 left-3.5 rounded-full border-[1.5px] border-[#111015] bg-[#FFFBF7] px-3.5 py-1 text-[11px] font-bold tracking-[0.08em] uppercase text-[#111015]">
                        ${esc(post.category)}
                      </span>
                    </div>

                    <div class="mt-5 flex items-center gap-2 text-xs font-medium text-[#555261]">
                      <span>${esc(post.date)}</span>
                      <span class="text-[#FF2D8B]" aria-hidden="true">✦</span>
                      <span>${esc(post.readTime)}</span>
                    </div>

                    <h3 class="font-display mt-2.5 text-[22px] leading-[1.22] font-extrabold tracking-tight text-[#111015] transition-colors group-hover:text-[#FF2D8B]">
                      ${esc(post.title)}
                    </h3>

                    <p class="mt-2.5 text-sm leading-relaxed text-[#4E4B59]">
                      ${esc(post.excerpt)}
                    </p>

                    <div class="mt-auto flex items-center gap-2.5 pt-4">
                      ${smartImg(post.authorAvatar, post.author, 'h-7 w-7 rounded-full border border-[#111015] object-cover', post.author)}
                      <span class="text-xs font-bold text-[#111015]">${esc(post.author)}</span>
                    </div>
                  </button>
                </article>`
                )
                .join('')}
            </div>`
          }
        </div>
      </section>

      <section class="pt-4 pb-20 md:pb-28">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          <div class="grid grid-cols-1 items-stretch gap-7 lg:grid-cols-12">
            <div class="relative overflow-hidden rounded-[28px] border-2 border-[#111015] bg-[#591EFF] p-7 text-white shadow-[6px_6px_0px_#111015] sm:p-9 lg:col-span-7 lg:p-10">
              <div class="flex items-center gap-2 text-xs font-bold tracking-[0.14em] uppercase text-white">
                <span aria-hidden="true" class="inline-block h-2.5 w-2.5 rounded-full bg-[#D9FF4B]"></span>
                <span>The Loud Letter</span>
              </div>

              <div class="mt-5 grid grid-cols-1 items-center gap-7 md:grid-cols-12">
                <div class="md:col-span-7">
                  <h2 class="font-display text-[clamp(2.15rem,4.2vw,3.3rem)] leading-[1.03] font-extrabold tracking-tight text-white">
                    One useful
                    <br />
                    idea,
                    <br />
                    <span class="mt-2 inline-block -rotate-2 rounded-2xl border-2 border-[#111015] bg-[#D9FF4B] px-4 py-1 text-[#111015] shadow-[4px_4px_0px_#111015]">
                      every Sunday.
                    </span>
                  </h2>

                  <p class="mt-6 max-w-md text-sm leading-relaxed text-white/90 sm:text-[15px]">
                    Join 12,000 founders who get one short, practical email a week. No
                    fluff, no sales sequences, unsubscribe in one click.
                  </p>

                  ${
                    state.newsletterSubscribed
                      ? `
                    <div class="mt-6 flex items-start gap-3 rounded-2xl border-2 border-[#111015] bg-[#D9FF4B] p-4 text-[#111015] shadow-[3px_3px_0px_#111015]">
                      ${iconCheckCircle('mt-0.5 h-5 w-5 shrink-0')}
                      <div>
                        <p class="font-display text-sm font-extrabold">You’re on the list, ${esc(state.newsletterFirstName)}!</p>
                        <p class="mt-0.5 text-xs font-medium text-[#111015]/80">Look out for Issue #113 in ${esc(state.newsletterEmail)} this Sunday morning.</p>
                      </div>
                    </div>`
                      : `
                    <form id="loud-letter-form" novalidate class="mt-6 space-y-3">
                      <div>
                        <label for="loud-first-name" class="sr-only">First name</label>
                        <input
                          id="loud-first-name"
                          type="text"
                          value="${esc(state.newsletterFirstName)}"
                          placeholder="First name"
                          class="w-full max-w-[260px] rounded-full border-[1.5px] border-[#111015] bg-[#FFFBF7] px-5 py-3 text-sm font-medium text-[#111015] placeholder:text-[#7D798A] focus:outline-none focus:ring-2 focus:ring-[#D9FF4B]"
                        />
                      </div>

                      <div class="flex flex-wrap items-center gap-2.5">
                        <label for="loud-email" class="sr-only">Email address</label>
                        <input
                          id="loud-email"
                          type="email"
                          value="${esc(state.newsletterEmail)}"
                          placeholder="you@brand.com"
                          class="min-w-[200px] flex-1 rounded-full border-[1.5px] border-[#111015] bg-[#FFFBF7] px-5 py-3 text-sm font-medium text-[#111015] placeholder:text-[#7D798A] focus:outline-none focus:ring-2 focus:ring-[#D9FF4B]"
                        />
                        <button
                          type="submit"
                          class="inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-full border-[1.5px] border-[#111015] bg-[#FF2D8B] py-1.5 pr-1.5 pl-5 font-display text-sm font-bold text-[#111015] whitespace-nowrap shrink-0 transition-colors hover:bg-[#D9FF4B]"
                        >
                          <span>Subscribe</span>
                          <span class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#111015] text-[#FF2D8B]">
                            ${iconArrowUpRight('h-4 w-4')}
                          </span>
                        </button>
                      </div>

                      ${state.newsletterError ? `<p class="text-xs font-bold text-[#D9FF4B]">${esc(state.newsletterError)}</p>` : ''}
                    </form>`
                  }
                </div>

                <div class="flex flex-col gap-3 md:col-span-5">
                  ${FEATURED_ISSUES.map(
                    (item) => `
                    <button
                      type="button"
                      data-open-article="${esc(item.articleId)}"
                      class="group cursor-pointer rounded-2xl border-2 border-[#111015] p-4 text-left text-[#111015] shadow-[4px_4px_0px_#111015] transition-transform duration-150 hover:rotate-0 hover:-translate-y-0.5 ${esc(item.bg)} ${esc(item.rotate)}"
                    >
                      <span class="inline-block rounded-full bg-[#111015] px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-white">${esc(item.issue)}</span>
                      <div class="font-display mt-2 text-base leading-snug font-extrabold text-[#111015] group-hover:text-[#FF2D8B]">${esc(item.title)}</div>
                      <div class="mt-1 text-xs font-medium text-[#555261]">${esc(item.meta)}</div>
                    </button>`
                  ).join('')}
                </div>
              </div>
            </div>

            <aside class="flex flex-col justify-between rounded-[28px] border-[1.5px] border-[#111015] bg-[#FFFBF7] p-7 shadow-[5px_5px_0px_#111015] sm:p-8 lg:col-span-5">
              <div>
                <h2 class="font-display text-xl font-extrabold text-[#111015]">Popular tags</h2>
                <div class="mt-5 flex flex-wrap gap-2.5">
                  ${JOURNAL_POPULAR_TAGS.map((item) => {
                    const isActive = selectedTag === item.tag;
                    return `
                      <button
                        type="button"
                        data-journal-tag="${esc(item.tag)}"
                        class="inline-flex cursor-pointer items-baseline gap-1 rounded-full border-[1.5px] border-[#111015] px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                          isActive ? 'bg-[#111015] text-[#D9FF4B]' : 'bg-[#FFFBF7] text-[#111015] hover:bg-[#D9FF4B]'
                        }"
                      >
                        <span>${esc(item.tag)}</span>
                        <sup class="font-mono-num text-[10px] font-bold opacity-75">${item.count}</sup>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>

              <div>
                <hr class="my-6 border-t border-dashed border-[#111015]/40" />
                <div class="space-y-4">
                  ${TOP_READS.map(
                    (entry) => `
                    <button
                      type="button"
                      data-open-article="${esc(entry.articleId)}"
                      class="group flex w-full cursor-pointer items-start gap-4 rounded-xl text-left transition-colors hover:bg-[#FDF6F8]"
                    >
                      <span class="font-mono-num pt-0.5 text-sm font-extrabold text-[#FF2D8B] tabular-nums">${esc(entry.num)}</span>
                      <div>
                        <div class="font-display text-base font-extrabold text-[#111015] group-hover:text-[#FF2D8B]">${esc(entry.title)}</div>
                        <div class="mt-0.5 text-xs font-medium text-[#6B6878]">${esc(entry.reads)}</div>
                      </div>
                    </button>`
                  ).join('')}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function renderJournalModal(post) {
  if (!post) return '';
  return `
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-modal-title"
      data-modal-backdrop="journal-article"
      class="fixed inset-0 z-50 flex items-center justify-center bg-[#111015]/80 p-4 backdrop-blur-xs"
    >
      <div
        data-modal-card
        class="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border-2 border-[#111015] bg-[#FFFBF7] p-6 shadow-[6px_6px_0px_#111015] md:p-9"
      >
        <button
          type="button"
          aria-label="Close article"
          data-close-article
          class="absolute top-4 right-4 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#111015] bg-white text-[#111015] hover:bg-[#D9FF4B]"
        >
          ${iconX('h-5 w-5')}
        </button>

        <div class="overflow-hidden rounded-2xl border-[1.5px] border-[#111015] bg-[#111015]">
          ${smartImg(post.image, post.title, 'aspect-[16/9] w-full object-cover', post.category)}
        </div>

        <div class="mt-5 flex flex-wrap items-center gap-2 text-xs font-bold text-[#555261]">
          <span class="rounded-full border border-[#111015] bg-[#D9FF4B] px-3 py-0.5 uppercase tracking-wider text-[#111015]">
            ${esc(post.category)}
          </span>
          <span>${esc(post.date)}</span>
          <span class="text-[#FF2D8B]" aria-hidden="true">✦</span>
          <span>${esc(post.readTime)}</span>
        </div>

        <h3 id="journal-modal-title" class="font-display mt-3 text-2xl leading-tight font-extrabold text-[#111015] md:text-3xl">
          ${esc(post.title)}
        </h3>

        <div class="mt-3 flex items-center gap-2.5">
          ${smartImg(post.authorAvatar, post.author, 'h-8 w-8 rounded-full border border-[#111015] object-cover', post.author)}
          <span class="text-xs font-bold text-[#111015]">By ${esc(post.author)}</span>
        </div>

        <div class="mt-6 space-y-4 text-base leading-relaxed text-[#2C2938]">
          ${post.body.map((p) => `<p>${esc(p)}</p>`).join('')}
        </div>

        <div class="mt-7 flex flex-wrap gap-2">
          ${post.tags
            .map(
              (tag) => `
            <button
              type="button"
              data-modal-tag="${esc(tag)}"
              class="cursor-pointer rounded-full border border-[#111015] bg-white px-3 py-1 text-xs font-bold text-[#111015] hover:bg-[#D9FF4B]"
            >
              ${esc(tag)}
            </button>`
            )
            .join('')}
        </div>

        <div class="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-[#111015]/30 pt-5">
          <span class="text-sm font-medium text-[#555261]">Want to build a louder brand together?</span>
          <button
            type="button"
            data-open-contact="Editorial / Strategy"
            class="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-[#111015] bg-[#FF2D8B] px-5 py-2 font-display text-sm font-bold text-[#111015] hover:bg-[#D9FF4B]"
          >
            <span>Book a call</span>
            ${iconArrowRight('h-4 w-4')}
          </button>
        </div>
      </div>
    </div>
  `;
}

/* ===================== CONTACT PAGE ===================== */
const NEED_OPTIONS = [
  'Brand strategy',
  'Visual identity',
  'Content days',
  'Launch campaign',
  'Coaching',
  'Not sure yet',
];
const BUDGET_OPTIONS = ['Under $5k', '$5k–$10k', '$10k–$25k', '$25k+'];
const TIMELINE_OPTIONS = ['ASAP (2–3 weeks)', 'Next 1–2 months', 'Later this quarter', 'Flexible'];

export function renderContactPage(state) {
  const c = state.contact;

  return `
    <div class="hollr-dot-bg text-[#111015]">
      <section class="pt-8 pb-12 md:pt-12 md:pb-16">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          ${renderBreadcrumb('Contact')}

          <div class="mt-2 grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            <div class="lg:col-span-6">
              <h1 class="font-display text-[clamp(3.3rem,7.2vw,5.75rem)] leading-[0.95] font-extrabold tracking-tight text-[#111015]">
                Say
                <span class="hollr-pop-word inline-block -rotate-2 text-[#FF2D8B]">hello.</span>
              </h1>

              <p class="mt-7 max-w-xl text-base leading-relaxed text-[#383542] md:text-lg">
                Tell us where you are and where you want to be. A real person reads every
                message and replies within one business day, with honest next steps.
              </p>
            </div>

            <div class="lg:col-span-6">
              <div class="mb-8 flex items-center justify-around gap-4 sm:justify-end sm:gap-10">
                ${heartSticker('h-14 w-14 -rotate-12 md:h-16 md:w-16')}
                ${chatBubbleSticker('h-20 w-24 -mt-6 md:h-24 md:w-28')}
                ${megaphoneSticker('h-16 w-16 rotate-12 md:h-20 md:w-20')}
              </div>

              <div class="grid grid-cols-3 gap-3 sm:gap-4">
                <div class="-rotate-1 rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-4 hollr-card-shadow-sm">
                  <div class="font-display font-mono-num text-2xl font-extrabold text-[#FF2D8B] md:text-3xl">&lt;24h</div>
                  <div class="mt-1 text-xs font-medium text-[#383542]">Average reply</div>
                </div>
                <div class="rotate-1 rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-4 hollr-card-shadow-sm">
                  <div class="font-display font-mono-num text-2xl font-extrabold text-[#FF2D8B] md:text-3xl">20 min</div>
                  <div class="mt-1 text-xs font-medium text-[#383542]">Free intro call</div>
                </div>
                <div class="-rotate-1 rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-4 hollr-card-shadow-sm">
                  <div class="font-display font-mono-num text-2xl font-extrabold text-[#FF2D8B] md:text-3xl">0</div>
                  <div class="mt-1 text-xs font-medium text-[#383542]">Pushy sales calls</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="pb-16 md:pb-24">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div class="rounded-3xl border-2 border-[#111015] bg-[#FFFBF7] p-6 md:p-10 hollr-card-shadow lg:col-span-7">
              ${
                c.submitted
                  ? `
                <div class="py-12 text-center">
                  <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#111015] bg-[#D9FF4B]">
                    ${iconCheckCircle('h-9 w-9 text-[#111015]')}
                  </div>
                  <h2 class="font-display mt-5 text-3xl font-extrabold text-[#111015]">Message received!</h2>
                  <p class="mx-auto mt-3 max-w-md text-base leading-relaxed text-[#383542]">
                    Thanks, <span class="font-bold text-[#111015]">${esc(c.name)}</span>. Rosa
                    will reply to <span class="font-bold text-[#111015]">${esc(c.email)}</span>
                    within one business day with honest next steps.
                  </p>
                  <button
                    type="button"
                    data-contact-reset
                    class="mt-7 inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-full border-2 border-[#111015] bg-[#FF2D8B] px-6 py-2.5 font-display text-sm font-bold text-white hover:bg-[#111015] hover:text-[#D9FF4B]"
                  >
                    Send another note
                  </button>
                </div>`
                  : `
                <h2 class="font-display text-2xl font-extrabold text-[#111015] md:text-3xl">Tell us about your brand</h2>
                <p class="mt-1.5 text-sm text-[#555261]">Takes about two minutes. Fields marked * are required.</p>

                <form id="contact-form" class="mt-7 space-y-6" novalidate>
                  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label for="c-name" class="block text-xs font-extrabold tracking-wider text-[#111015] uppercase">Your Name *</label>
                      <input
                        id="c-name"
                        type="text"
                        value="${esc(c.name)}"
                        placeholder="Jane Doe"
                        class="mt-2 w-full rounded-full border-[1.5px] border-[#111015] bg-white px-5 py-3 text-sm text-[#111015] placeholder:text-[#8E8A99] focus:border-[#FF2D8B] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label for="c-email" class="block text-xs font-extrabold tracking-wider text-[#111015] uppercase">Email *</label>
                      <input
                        id="c-email"
                        type="email"
                        value="${esc(c.email)}"
                        placeholder="jane@yourbrand.com"
                        class="mt-2 w-full rounded-full border-[1.5px] border-[#111015] bg-white px-5 py-3 text-sm text-[#111015] placeholder:text-[#8E8A99] focus:border-[#FF2D8B] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label for="c-company" class="block text-xs font-extrabold tracking-wider text-[#111015] uppercase">Company or Website</label>
                    <input
                      id="c-company"
                      type="text"
                      value="${esc(c.company)}"
                      placeholder="yourbrand.com"
                      class="mt-2 w-full rounded-full border-[1.5px] border-[#111015] bg-white px-5 py-3 text-sm text-[#111015] placeholder:text-[#8E8A99] focus:border-[#FF2D8B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div class="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#111015] uppercase">
                      <span>What do you need?</span>
                      <span class="font-normal text-[#555261] normal-case">Pick any</span>
                    </div>
                    <div class="mt-2.5 flex flex-wrap gap-2.5">
                      ${NEED_OPTIONS.map((item) => {
                        const active = c.selectedNeeds.includes(item);
                        return `
                          <button
                            type="button"
                            data-contact-need="${esc(item)}"
                            class="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-[#111015] px-4 py-1.5 text-sm font-medium transition-colors ${
                              active ? 'bg-[#D9FF4B] font-bold text-[#111015]' : 'bg-white text-[#111015] hover:bg-[#FAF8F5]'
                            }"
                          >
                            <span class="inline-flex h-4 w-4 items-center justify-center rounded border border-[#111015] text-[10px] ${
                              active ? 'bg-[#111015] text-[#D9FF4B]' : 'bg-white'
                            }" aria-hidden="true">${active ? '✓' : ''}</span>
                            <span>${esc(item)}</span>
                          </button>
                        `;
                      }).join('')}
                    </div>
                  </div>

                  <div>
                    <span class="block text-xs font-extrabold tracking-wider text-[#111015] uppercase">Budget</span>
                    <div class="mt-2.5 flex flex-wrap gap-2.5">
                      ${BUDGET_OPTIONS.map((option) => {
                        const active = c.budget === option;
                        return `
                          <button
                            type="button"
                            data-contact-budget="${esc(option)}"
                            class="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-[#111015] px-4 py-1.5 text-sm font-medium transition-colors ${
                              active ? 'bg-[#FF2D8B] font-bold text-white' : 'bg-white text-[#111015] hover:bg-[#FAF8F5]'
                            }"
                          >
                            <span class="inline-block h-3.5 w-3.5 rounded-full border border-[#111015] ${
                              active ? 'bg-[#D9FF4B]' : 'bg-white'
                            }" aria-hidden="true"></span>
                            <span>${esc(option)}</span>
                          </button>
                        `;
                      }).join('')}
                    </div>
                  </div>

                  <div>
                    <label for="c-timeline" class="block text-xs font-extrabold tracking-wider text-[#111015] uppercase">Timeline</label>
                    <select
                      id="c-timeline"
                      class="mt-2 w-full rounded-full border-[1.5px] border-[#111015] bg-white px-5 py-3 text-sm font-medium text-[#111015] focus:border-[#FF2D8B] focus:outline-none"
                    >
                      ${TIMELINE_OPTIONS.map(
                        (t) => `<option value="${esc(t)}" ${c.timeline === t ? 'selected' : ''}>${esc(t)}</option>`
                      ).join('')}
                    </select>
                  </div>

                  <div>
                    <label for="c-notes" class="block text-xs font-extrabold tracking-wider text-[#111015] uppercase">Project Notes</label>
                    <textarea
                      id="c-notes"
                      rows="3"
                      placeholder="Share your goals, links, or questions..."
                      class="mt-2 w-full rounded-2xl border-[1.5px] border-[#111015] bg-white p-4 text-sm text-[#111015] placeholder:text-[#8E8A99] focus:border-[#FF2D8B] focus:outline-none"
                    >${esc(c.notes)}</textarea>
                  </div>

                  ${
                    c.error
                      ? `<p role="alert" class="rounded-xl border border-[#FF2D8B] bg-[#FFD6EA] px-4 py-2.5 text-xs font-bold text-[#111015]">${esc(c.error)}</p>`
                      : ''
                  }

                  <button
                    type="submit"
                    class="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-3 rounded-full border-2 border-[#111015] bg-[#FF2D8B] px-7 py-3 font-display text-base font-bold text-[#111015] hollr-card-shadow-sm transition-colors hover:bg-[#D9FF4B]"
                  >
                    <span>Send message</span>
                    <span class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#111015] text-[#FF2D8B]">
                      ${iconArrowUpRight('h-4 w-4')}
                    </span>
                  </button>
                </form>`
              }
            </div>

            <div class="space-y-5 lg:col-span-5">
              <div class="flex items-center justify-between gap-4 rounded-3xl border-2 border-[#111015] bg-[#FFFBF7] p-5 hollr-card-shadow-sm">
                <div class="flex items-center gap-4">
                  <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#111015] bg-[#FF2D8B] text-[#111015]">
                    ${iconMail('h-5 w-5')}
                  </div>
                  <div>
                    <div class="text-[11px] font-extrabold tracking-wider text-[#555261] uppercase">Email</div>
                    <div class="font-display text-base font-extrabold text-[#111015]">hello@hollr.studio</div>
                  </div>
                </div>
                <button
                  type="button"
                  data-copy-email
                  class="min-h-[36px] cursor-pointer rounded-full border-[1.5px] border-[#111015] bg-white px-4 py-1 text-xs font-bold text-[#111015] hover:bg-[#D9FF4B]"
                >
                  ${c.copiedEmail ? 'Copied!' : 'Email'}
                </button>
              </div>

              <div class="flex items-center justify-between gap-4 rounded-3xl border-2 border-[#111015] bg-[#FFFBF7] p-5 hollr-card-shadow-sm">
                <div class="flex items-center gap-4">
                  <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#111015] bg-[#D9FF4B] text-[#111015]">
                    ${iconCalendar('h-5 w-5')}
                  </div>
                  <div>
                    <div class="text-[11px] font-extrabold tracking-wider text-[#555261] uppercase">Prefer to talk?</div>
                    <div class="font-display text-base font-extrabold text-[#111015]">Free 20-min call</div>
                  </div>
                </div>
                <span class="text-xs font-medium text-[#555261]">Mon–Thu</span>
              </div>

              <div class="overflow-hidden rounded-3xl border-2 border-[#111015] bg-[#FFFBF7] hollr-card-shadow">
                <div class="relative h-52 w-full overflow-hidden border-b-2 border-[#111015] bg-[#8CD6FF]">
                  <svg viewBox="0 0 480 220" class="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    <rect width="480" height="220" fill="#9BD7FA" />
                    <path d="M-20 40 L500 90" stroke="#FFFBF7" stroke-width="14" />
                    <path d="M-20 155 L500 120" stroke="#FFFBF7" stroke-width="10" />
                    <path d="M135 -10 L110 230" stroke="#FFFBF7" stroke-width="12" />
                    <path d="M310 -10 L265 230" stroke="#FFFBF7" stroke-width="14" />
                    <path d="M-20 40 L500 90" stroke="#111015" stroke-width="1.5" />
                    <path d="M-20 155 L500 120" stroke="#111015" stroke-width="1.5" />
                    <path d="M135 -10 L110 230" stroke="#111015" stroke-width="1.5" />
                    <path d="M310 -10 L265 230" stroke="#111015" stroke-width="1.5" />
                  </svg>

                  <div class="absolute top-7 left-1/2 -translate-x-1/2">
                    <div class="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#111015] bg-[#FF2D8B] text-[#111015] hollr-card-shadow-sm">
                      ${iconMapPin('h-6 w-6 text-[#111015]')}
                    </div>
                  </div>

                  <div class="font-display font-mono-num absolute right-5 bottom-4 rotate-6 rounded-lg border-2 border-dashed border-[#111015] bg-[#D9FF4B] px-3 py-1.5 text-center text-xs leading-tight font-extrabold text-[#111015]">
                    LIS<br />2016
                  </div>
                </div>

                <div class="p-6">
                  <div class="text-[11px] font-extrabold tracking-wider text-[#555261] uppercase">The Studio</div>
                  <div class="font-display mt-1.5 text-lg leading-snug font-extrabold text-[#111015]">
                    Rua das Flores 28, 3rd floor
                    <br />
                    1200-195 Lisbon, Portugal
                  </div>
                  <p class="mt-2.5 text-xs font-medium text-[#555261]">
                    Open Mon–Fri, 09:30–18:00 · Coffee’s on us
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="pb-16 md:pb-24">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          <div class="rounded-[2rem] border-2 border-[#111015] bg-[#111015] p-8 text-white md:p-14">
            <div class="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
              <div class="lg:col-span-7">
                <p class="text-xs font-extrabold tracking-widest text-[#D9FF4B] uppercase">What Happens Next</p>
                <h2 class="font-display mt-3 text-[clamp(2.4rem,5vw,4.1rem)] leading-[1.02] font-extrabold text-white">
                  From hello
                  <br />
                  to
                  <span class="inline-block -rotate-2 rounded-2xl border-2 border-[#111015] bg-[#D9FF4B] px-4 py-1 text-[#111015] hollr-card-shadow-pink">kickoff.</span>
                </h2>
              </div>
              <div class="lg:col-span-5">
                <p class="text-sm leading-relaxed text-[#D4D0DE] md:text-base">
                  No sales funnel, no pressure. Three simple steps, and you can stop at any of them.
                </p>
              </div>
            </div>

            <div class="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              ${KICKOFF_STEPS.map(
                (step) => `
                <div class="rounded-2xl border-2 border-[#111015] bg-[#FFFBF7] p-7 text-[#111015]" style="box-shadow: 5px 5px 0px 0px ${esc(step.shadow)}">
                  <div class="font-display font-mono-num text-5xl font-extrabold text-transparent" style="-webkit-text-stroke: 1.75px #111015">
                    ${esc(step.num)}
                  </div>
                  <h3 class="font-display mt-4 text-xl font-extrabold text-[#111015]">${esc(step.title)}</h3>
                  <p class="mt-2 text-sm leading-relaxed text-[#383542]">${esc(step.body)}</p>
                </div>`
              ).join('')}
            </div>
          </div>
        </div>
      </section>

      <section class="pb-20 md:pb-28">
        <div class="mx-auto max-w-[1320px] px-5 md:px-8">
          <div class="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div class="lg:col-span-5">
              <p class="text-xs font-extrabold tracking-widest text-[#FF2D8B] uppercase">Before You Write</p>
              <h2 class="font-display mt-3 text-[clamp(2.3rem,4.5vw,3.5rem)] leading-[1.02] font-extrabold text-[#111015]">
                Quick
                <br />
                <span class="mt-1 inline-block -rotate-2 rounded-2xl border-2 border-[#111015] bg-[#FFC2DF] px-4 py-1 text-[#111015] hollr-card-shadow-sm">answers.</span>
              </h2>
              <p class="mt-6 text-sm text-[#555261]">
                More on
                <button type="button" data-nav="services" class="cursor-pointer font-bold text-[#111015] underline underline-offset-4 hover:text-[#FF2D8B]">services ↗</button>
                and
                <button type="button" data-nav="programs" class="cursor-pointer font-bold text-[#111015] underline underline-offset-4 hover:text-[#FF2D8B]">programs ↗</button>
              </p>
            </div>

            <div class="divide-y-[1.5px] divide-[#111015] border-y-[1.5px] border-[#111015] lg:col-span-7">
              ${CONTACT_FAQS.map((faq) => {
                const isOpen = c.openFaqId === faq.id;
                return `
                  <div class="py-5">
                    <button
                      type="button"
                      data-contact-faq="${esc(faq.id)}"
                      aria-expanded="${isOpen ? 'true' : 'false'}"
                      class="flex w-full cursor-pointer items-center justify-between gap-4 text-left font-display text-lg font-extrabold text-[#111015] md:text-xl"
                    >
                      <span>${esc(faq.question)}</span>
                      <span class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#111015] transition-colors ${
                        isOpen ? 'bg-[#FF2D8B] text-[#111015]' : 'bg-white text-[#111015]'
                      }">
                        ${isOpen ? iconX('h-4 w-4') : iconPlus('h-4 w-4')}
                      </span>
                    </button>
                    ${isOpen ? `<p class="mt-3 max-w-xl text-sm leading-relaxed text-[#555261] md:text-base">${esc(faq.answer)}</p>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}
