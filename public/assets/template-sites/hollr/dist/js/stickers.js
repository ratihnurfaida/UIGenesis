export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function smartImg(src, alt, className = '', fallbackLabel = 'Hollr Studio Visual') {
  return `<img src="${esc(src)}" alt="${esc(alt)}" referrerPolicy="no-referrer" data-fallback-label="${esc(fallbackLabel)}" data-smart-img="true" class="${esc(className)}" />`;
}

export function renderBreadcrumb(label) {
  return `
    <nav aria-label="Breadcrumb" class="mb-6">
      <div class="inline-flex items-center gap-2.5 rounded-full border-[1.5px] border-[#111015] bg-[#FFFBF7] px-4 py-1.5 text-sm font-medium">
        <button
          type="button"
          data-nav="home"
          class="cursor-pointer text-[#6B6878] transition-colors hover:text-[#111015]"
        >
          Home
        </button>
        <span class="text-[#FF2D8B]" aria-hidden="true">✦</span>
        <span class="font-bold text-[#111015]">${esc(label)}</span>
      </div>
    </nav>
  `;
}

/* Crisp Icons */
export const iconArrowUpRight = (cls = 'h-4 w-4') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`;

export const iconArrowRight = (cls = 'h-4 w-4') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;

export const iconArrowDownRight = (cls = 'h-4 w-4') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><path d="m7 7 10 10"/><path d="M17 7v10H7"/></svg>`;

export const iconChevronDown = (cls = 'h-4 w-4') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;

export const iconMenu = (cls = 'h-5 w-5') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;

export const iconX = (cls = 'h-5 w-5') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;

export const iconPlus = (cls = 'h-4 w-4') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`;

export const iconCheck = (cls = 'h-4 w-4') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;

export const iconCheckCircle = (cls = 'h-5 w-5') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`;

export const iconAward = (cls = 'h-4 w-4') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`;

export const iconMail = (cls = 'h-5 w-5') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;

export const iconCalendar = (cls = 'h-5 w-5') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>`;

export const iconMapPin = (cls = 'h-6 w-6') =>
  `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${esc(cls)}" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3" fill="#FF2D8B"/></svg>`;

/* Hollr Stickers */
export const boltSticker = (cls = 'w-16 h-16') => `
  <svg viewBox="0 0 80 80" fill="none" class="${esc(cls)}" aria-hidden="true">
    <circle cx="42" cy="42" r="34" fill="#111015" />
    <circle cx="38" cy="38" r="34" fill="#D9FF4B" stroke="#111015" stroke-width="3" />
    <path d="M43 16L25 41H38L34 60L53 34H40L43 16Z" fill="#FF2D8B" stroke="#111015" stroke-width="2.5" stroke-linejoin="round" />
  </svg>
`;

export const starburstSticker = (cls = 'w-20 h-20', label = '2026') => `
  <svg viewBox="0 0 100 100" fill="none" class="${esc(cls)}" aria-hidden="true">
    <path d="M50 4L61 20L80 12L79 31L97 38L85 53L95 70L76 74L76 93L58 84L47 98L37 83L19 91L21 72L4 64L16 49L6 32L25 28L25 9L43 18L50 4Z" fill="#111015" transform="translate(3,3)" />
    <path d="M50 4L61 20L80 12L79 31L97 38L85 53L95 70L76 74L76 93L58 84L47 98L37 83L19 91L21 72L4 64L16 49L6 32L25 28L25 9L43 18L50 4Z" fill="#FF2D8B" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
    <text x="50" y="56" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Bricolage Grotesque, sans-serif" transform="rotate(-8 50 50)">${esc(label)}</text>
  </svg>
`;

export const smileSticker = (cls = 'w-12 h-12') => `
  <svg viewBox="0 0 80 80" fill="none" class="${esc(cls)}" aria-hidden="true">
    <circle cx="42" cy="42" r="32" fill="#111015" />
    <circle cx="38" cy="38" r="32" fill="#8E54FF" stroke="#111015" stroke-width="3" />
    <circle cx="28" cy="32" r="3.5" fill="#D9FF4B" />
    <circle cx="48" cy="32" r="3.5" fill="#D9FF4B" />
    <path d="M24 44C27.5 52 48.5 52 52 44" stroke="#D9FF4B" stroke-width="4" stroke-linecap="round" />
  </svg>
`;

export const megaphoneSticker = (cls = 'w-16 h-16') => `
  <svg viewBox="0 0 84 84" fill="none" class="${esc(cls)}" aria-hidden="true">
    <rect x="10" y="10" width="66" height="66" rx="18" fill="#111015" />
    <rect x="6" y="6" width="66" height="66" rx="18" fill="#FF6B35" stroke="#111015" stroke-width="3" />
    <path d="M23 35L49 23V53L23 41V35Z" fill="#D9FF4B" stroke="#111015" stroke-width="2.5" stroke-linejoin="round" />
    <path d="M28 43L32 56H25L22 42" fill="#FFFFFF" stroke="#111015" stroke-width="2.5" stroke-linejoin="round" />
    <path d="M55 30C58 32 59 35 59 38C59 41 58 44 55 46" stroke="#111015" stroke-width="3" stroke-linecap="round" />
  </svg>
`;

export const heartSticker = (cls = 'w-14 h-14') => `
  <svg viewBox="0 0 80 80" fill="none" class="${esc(cls)}" aria-hidden="true">
    <path d="M42 66C42 66 14 48 14 29C14 20 21 14 29 14C34.5 14 39.2 17 42 21.5C44.8 17 49.5 14 55 14C63 14 70 20 70 29C70 48 42 66 42 66Z" fill="#111015" transform="translate(2, 3)" />
    <path d="M40 64C40 64 12 46 12 27C12 18 19 12 27 12C32.5 12 37.2 15 40 19.5C42.8 15 47.5 12 53 12C61 12 68 18 68 27C68 46 40 64 40 64Z" fill="#FF2D8B" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
    <path d="M22 23C24 20 27 19 30 19" stroke="#FFD6EA" stroke-width="3" stroke-linecap="round" />
  </svg>
`;

export const chatBubbleSticker = (cls = 'w-20 h-20') => `
  <svg viewBox="0 0 110 96" fill="none" class="${esc(cls)}" aria-hidden="true">
    <path d="M24 14H86C94 14 100 20 100 28V60C100 68 94 74 86 74H44L22 88V74H24C16 74 10 68 10 60V28C10 20 16 14 24 14Z" fill="#111015" transform="translate(3, 4)" />
    <path d="M24 12H86C94 12 100 18 100 26V58C100 66 94 72 86 72H44L22 86V72H24C16 72 10 66 10 58V26C10 18 16 12 24 12Z" fill="#FFFBF7" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
    <circle cx="37" cy="42" r="5" fill="#111015" />
    <circle cx="55" cy="42" r="5" fill="#111015" />
    <circle cx="73" cy="42" r="5" fill="#111015" />
  </svg>
`;

export const limeBurstSticker = (cls = 'w-16 h-16') => `
  <svg viewBox="0 0 90 90" fill="none" class="${esc(cls)}" aria-hidden="true">
    <path d="M45 6L55 21L73 14L72 32L88 41L74 54L82 70L64 71L57 86L44 74L30 85L26 68L9 66L17 50L7 35L24 29L25 11L40 20L45 6Z" fill="#111015" transform="translate(3,3)" />
    <path d="M45 6L55 21L73 14L72 32L88 41L74 54L82 70L64 71L57 86L44 74L30 85L26 68L9 66L17 50L7 35L24 29L25 11L40 20L45 6Z" fill="#B8E62E" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
    <path d="M45 35L49 43L57 45L49 48L45 56L41 48L33 45L41 43L45 35Z" fill="#111015" />
  </svg>
`;

export const rocketSticker = (cls = 'w-24 h-28') => `
  <svg viewBox="0 0 110 130" fill="none" class="${esc(cls)}" aria-hidden="true">
    <g transform="rotate(14 55 65)">
      <path d="M55 12C70 28 74 54 70 82H40C36 54 40 28 55 12Z" fill="#111015" transform="translate(5, 5)" />
      <path d="M43 84C40 99 45 114 55 120C65 114 70 99 67 84H43Z" fill="#D9FF4B" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
      <path d="M39 62L22 76L27 89L42 81Z" fill="#9AD9FF" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
      <path d="M71 62L88 76L83 89L68 81Z" fill="#9AD9FF" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
      <path d="M55 12C70 28 74 54 70 82H40C36 54 40 28 55 12Z" fill="#FF2D8B" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
      <circle cx="55" cy="48" r="10" fill="#9AD9FF" stroke="#111015" stroke-width="3" />
      <circle cx="53" cy="46" r="3.5" fill="#FFFFFF" />
    </g>
  </svg>
`;

export const trophySticker = (cls = 'w-24 h-28') => `
  <svg viewBox="0 0 110 120" fill="none" class="${esc(cls)}" aria-hidden="true">
    <path d="M32 22H78V48C78 63 68 74 55 74C42 74 32 63 32 48V22Z" fill="#111015" transform="translate(5, 5)" />
    <path d="M32 28C20 28 16 38 19 47C22 55 30 56 35 54" stroke="#111015" stroke-width="6" stroke-linecap="round" />
    <path d="M32 28C20 28 16 38 19 47C22 55 30 56 35 54" stroke="#B8E62E" stroke-width="3" stroke-linecap="round" />
    <path d="M78 28C90 28 94 38 91 47C88 55 80 56 75 54" stroke="#111015" stroke-width="6" stroke-linecap="round" />
    <path d="M78 28C90 28 94 38 91 47C88 55 80 56 75 54" stroke="#B8E62E" stroke-width="3" stroke-linecap="round" />
    <rect x="49" y="72" width="12" height="16" fill="#111015" />
    <path d="M32 88H78L84 104H26L32 88Z" fill="#2A2628" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
    <path d="M30 20H80V46C80 62 69 74 55 74C41 74 30 62 30 46V20Z" fill="#B8E62E" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
    <ellipse cx="55" cy="20" rx="25" ry="6" fill="#D9FF4B" stroke="#111015" stroke-width="3" />
    <path d="M74 42L79 49L87 47L84 55L90 61L82 64L81 72L73 68L67 74L65 65L57 63L63 57L60 49L68 49L74 42Z" fill="#FF2D8B" stroke="#111015" stroke-width="2" stroke-linejoin="round" />
  </svg>
`;

export const blueSmileSticker = (cls = 'w-12 h-12') => `
  <svg viewBox="0 0 70 70" fill="none" class="${esc(cls)}" aria-hidden="true">
    <circle cx="37" cy="37" r="26" fill="#111015" />
    <circle cx="34" cy="34" r="26" fill="#9AD9FF" stroke="#111015" stroke-width="3" />
    <line x1="27" y1="25" x2="27" y2="33" stroke="#111015" stroke-width="3" stroke-linecap="round" />
    <line x1="41" y1="25" x2="41" y2="33" stroke="#111015" stroke-width="3" stroke-linecap="round" />
  </svg>
`;

export const pinkArrowSticker = (cls = 'w-14 h-14') => `
  <svg viewBox="0 0 80 80" fill="none" class="${esc(cls)}" aria-hidden="true">
    <path d="M22 14L49 41L59 31L63 63L31 59L41 49L14 22L22 14Z" fill="#111015" transform="translate(3, 4)" />
    <path d="M22 14L49 41L59 31L63 63L31 59L41 49L14 22L22 14Z" fill="#FF2D8B" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
  </svg>
`;

export const purpleArrowSticker = (cls = 'w-14 h-14') => `
  <svg viewBox="0 0 80 80" fill="none" class="${esc(cls)}" aria-hidden="true">
    <path d="M14 58L41 31L31 21L63 17L59 49L49 39L22 66L14 58Z" fill="#111015" transform="translate(3, 4)" />
    <path d="M14 58L41 31L31 21L63 17L59 49L49 39L22 66L14 58Z" fill="#7C4DFF" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
  </svg>
`;

export const limeLightningSticker = (cls = 'w-24 h-28') => `
  <svg viewBox="0 0 96 112" fill="none" class="${esc(cls)}" aria-hidden="true">
    <path d="M54 10L20 58H46L34 102L76 50H49L54 10Z" fill="#111015" transform="translate(4, 5)" />
    <path d="M54 10L20 58H46L34 102L76 50H49L54 10Z" fill="#B8E62E" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
  </svg>
`;

export const pinkBurstSticker = (cls = 'w-16 h-16') => `
  <svg viewBox="0 0 90 90" fill="none" class="${esc(cls)}" aria-hidden="true">
    <path d="M45 6L55 21L73 14L72 32L88 41L74 54L82 70L64 71L57 86L44 74L30 85L26 68L9 66L17 50L7 35L24 29L25 11L40 20L45 6Z" fill="#111015" transform="translate(3, 3)" />
    <path d="M45 6L55 21L73 14L72 32L88 41L74 54L82 70L64 71L57 86L44 74L30 85L26 68L9 66L17 50L7 35L24 29L25 11L40 20L45 6Z" fill="#F9A8D4" stroke="#111015" stroke-width="3" stroke-linejoin="round" />
    <path d="M45 35L49 43L57 45L49 48L45 56L41 48L33 45L41 43L45 35Z" fill="#111015" />
  </svg>
`;
