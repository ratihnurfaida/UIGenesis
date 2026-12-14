export const VALID_ROUTES = [
  'home',
  'about',
  'services',
  'work',
  'programs',
  'journal',
  'contact',
  'style-guide',
];

export const PAGE_TITLES = {
  home: 'Hollr — Creative Direction & Brand Coaching Studio',
  about: 'About — Hollr',
  services: 'Services — Hollr',
  work: 'Work — Hollr',
  programs: 'Programs — Hollr',
  journal: 'Journal — Hollr',
  contact: 'Contact — Hollr',
  'style-guide': 'Style Guide — Hollr',
};

export const IMAGES = {
  founderPortrait: './src/assets/images/hero_founder_portrait_1797000141821.jpg',
  studioWorkshop: './src/assets/images/hero_coaching_workshop_1797000142228.jpg',
  softdaySkincare: './src/assets/images/work_softday_skincare_1797000142382.jpg',
  tamiOkaforStudio: './src/assets/images/work_tami_okafor_studio_1797000143805.jpg',
  elevateCoffee: './src/assets/images/work_kinetix_coffee_1797000142459.jpg',
  melloAudio: './src/assets/images/work_mello_audio_1797000142427.jpg',
  fashionEditorial: './src/assets/images/portfolio_fashion_editorial_1797001608184.jpg',
  kineticType: './src/assets/images/portfolio_kinetic_type_1797001609476.jpg',
  filmSet: './src/assets/images/portfolio_film_set_1797001608268.jpg',
  digitalInterface: './src/assets/images/portfolio_digital_interface_1797001609388.jpg',
  journalPodcastMic: './src/assets/images/journal_podcast_mic_1797087633022.jpg',
  journalPricingSwatches: './src/assets/images/journal_pricing_swatches_1797087634394.jpg',
  journalContentDesk: './src/assets/images/journal_content_desk_1797087635587.jpg',
  journalPlanningCalendar: './src/assets/images/journal_planning_calendar_1797087632667.jpg',
  avatarAma: './src/assets/images/hero_founder_portrait_1797000141821.jpg',
  avatarKemi: './src/assets/images/author_kemi_avatar_1797087633750.jpg',
  avatarJordan: './src/assets/images/author_jordan_avatar_1797087636173.jpg',
  serviceBrandStrategy: './src/assets/images/service_brand_strategy_1797088925321.jpg',
};

export const DISCIPLINES = [
  {
    id: 'creative-direction',
    number: '01',
    title: 'Creative Direction',
    tagline: 'Visual worlds built around a singular, sharp point of view.',
    accentColor: 'pink',
    description:
      'Leading photo shoots, film sets, spatial exhibitions, and cultural campaigns from raw treatment decks through final color grading.',
    craftFocus: [
      'Moodboards, visual treatments & casting direction',
      'On-set styling, lighting & art supervision',
      'Editorial narrative & multi-channel rollout',
    ],
    tools: 'Capture One · DaVinci Resolve · Figma',
  },
  {
    id: 'identity-typography',
    number: '02',
    title: 'Identity & Typography',
    tagline: 'Expressive type systems, custom marks, and fearless color.',
    accentColor: 'lime',
    description:
      'Designing custom wordmarks, Swiss-inspired poster grids, tactile print monographs, and custom sticker iconography that refuse to fade into the background.',
    craftFocus: [
      'Custom logotypes & variable display lettering',
      'Editorial layout systems & print monographs',
      'Color architecture & graphic sticker kits',
    ],
    tools: 'Glyphs · Illustrator · InDesign',
  },
  {
    id: 'film-motion',
    number: '03',
    title: 'Film & Motion',
    tagline: 'Tactile 35mm cinematography and kinetic title sequences.',
    accentColor: 'lilac',
    description:
      'Directing short-form cultural films, title design, and rhythm-driven motion essays where typography and live camera movement act as one instrument.',
    craftFocus: [
      'Director treatments & storyboard sequencing',
      '35mm / digital cinema framing & gel lighting',
      'Kinetic title cards & sound-synced edits',
    ],
    tools: 'After Effects · Premiere · 35mm Film',
  },
  {
    id: 'digital-craft',
    number: '04',
    title: 'Interactive Web',
    tagline: 'Editorial websites with tactile motion and zero template stiffness.',
    accentColor: 'tangerine',
    description:
      'Translating bold print sensibility to the browser using fluid grids, custom micro-interactions, and responsive typographic scale.',
    craftFocus: [
      'Interactive editorial layouts & bento grids',
      'Motion choreography & scroll pacing',
      'Design systems & production front-end handoff',
    ],
    tools: 'HTML/JS · CSS · Motion · Webflow',
  },
];

export const PORTFOLIO_PROJECTS = [
  {
    id: 'softday-skincare',
    slug: 'softday-skincare',
    title: 'Softday Skincare',
    client: 'Softday',
    category: 'Branding',
    filterCategories: ['Branding', 'Content'],
    tagline: 'Your calmest five minutes — rebranded for modern shelves and repeat buyers.',
    metricValue: '+184%',
    metricSubtext: 'online sales in the first quarter',
    recognition: 'Branding · 2026',
    year: '2026',
    role: ['Brand Strategy', 'Visual Identity', 'Content Day'],
    image: IMAGES.softdaySkincare,
    accentBg: '#D9FF4B',
    summary:
      'Repositioned Softday from clinical clean-beauty into a tactile morning ritual with blush travertine art direction and a full launch media library.',
    concept:
      'Swap sterile pharmacy layouts for sun-drenched mineral textures and unmistakably calm product storytelling.',
    execution:
      'Delivered packaging architecture, custom wordmark, and 45 studio photographs captured in a single Content Day.',
    details: [
      { label: 'Online Sales', value: '+184%' },
      { label: 'Blended ROAS', value: '3.8x' },
      { label: 'Repeat Buyers', value: '46%' },
    ],
    quote: {
      text: 'Our acquisition cost dropped by a third within six weeks of launching the new identity.',
      author: 'Maya Lin-Sato',
      role: 'Co-Founder, Softday Skincare',
    },
  },
  {
    id: 'kick-club-coffee',
    slug: 'kick-club-drop',
    title: 'Kick Club',
    client: 'Elevate / Kick Club',
    category: 'Launch',
    filterCategories: ['Launch', 'Branding'],
    tagline: 'Color-coded seasonal roast drops engineered to sell out on launch weekend.',
    metricValue: '36h',
    metricSubtext: 'to sell out',
    recognition: 'Launch · 2026',
    year: '2026',
    role: ['Packaging System', 'Launch Campaign', 'Web Drop'],
    image: IMAGES.elevateCoffee,
    accentBg: '#D9FF4B',
    summary:
      'A kinetic launch campaign and anodized canister packaging system built for limited-edition specialty drops.',
    concept:
      'Bold lime and cobalt color-blocking paired with tight countdown messaging for instant shelf and feed recognition.',
    execution:
      'Designed limited-run tins, drop landing page, and SMS hype sequence that cleared Batch 01 in 36 hours.',
    details: [
      { label: 'Sell-Out Time', value: '36 Hours' },
      { label: 'Subscriptions', value: '+128%' },
      { label: 'Retail Partners', value: '+24' },
    ],
    quote: {
      text: 'Stockists put our canisters straight into front window displays—our fastest drop ever.',
      author: 'Devon Brooks',
      role: 'Head Roaster',
    },
  },
  {
    id: 'tami-okafor-studio',
    slug: 'tami-okafor-studio',
    title: 'Tami Okafor Studio',
    client: 'Tami Okafor',
    category: 'Branding',
    filterCategories: ['Branding', 'Coaching'],
    tagline: 'Tactile architectural positioning and digital monograph for high-ticket commissions.',
    metricValue: '3.4x',
    metricSubtext: 'inbound studio inquiries',
    recognition: 'Branding · 2026',
    year: '2026',
    role: ['Positioning', 'Digital Monograph', '1:1 Advisory'],
    image: IMAGES.tamiOkaforStudio,
    accentBg: '#D9FF4B',
    summary:
      'Rebuilt Tami Okafor’s portfolio positioning and digital flagship to attract international architectural and hospitality briefs.',
    concept:
      'Let limestone warmth, linen textures, and sharp project metrics sit side by side without noisy UI clutter.',
    execution:
      'Directed architectural photography across three spaces and paired it with a streamlined commission inquiry flow.',
    details: [
      { label: 'Inbound Lift', value: '3.4x' },
      { label: 'Avg. Brief', value: '$210k' },
      { label: 'Waitlist', value: '5 Months' },
    ],
    quote: {
      text: 'Almost every inquiry now arrives already sold on our process and minimum investment.',
      author: 'Tami Okafor',
      role: 'Principal Architect',
    },
  },
  {
    id: 'kunsthalle-swiss',
    slug: 'radical-concrete-exhibition',
    title: 'Kunsthalle Modern',
    client: 'Kunsthalle Zurich',
    category: 'Content',
    filterCategories: ['Content', 'Branding'],
    tagline: 'Monumental lime and hot-pink Swiss typography posters for a six-month retrospective.',
    metricValue: '84k+',
    metricSubtext: 'exhibition visitors',
    recognition: 'Type Directors Club · 2026',
    year: '2026',
    role: ['Exhibition Identity', 'Poster Series', 'Wayfinding'],
    image: IMAGES.kineticType,
    accentBg: '#D9FF4B',
    summary:
      'Commissioned to craft the complete visual identity and 3-meter gallery posters for a brutalist typography exhibition.',
    concept:
      'Juxtapose raw poured concrete gallery walls with acid lime and electric pink oversized letterforms.',
    execution:
      'Delivered a 12-poster modular system, wayfinding signage, and print catalog.',
    details: [
      { label: 'Visitors', value: '84,000+' },
      { label: 'Posters', value: '12 Editions' },
      { label: 'Award', value: 'TDC Winner' },
    ],
    quote: {
      text: 'Hollr gave historical Swiss typography a pulse that stopped visitors from across the atrium.',
      author: 'Lukas Meyer',
      role: 'Chief Curator',
    },
  },
  {
    id: 'forma-editorial',
    slug: 'unearthed-cobalt-editorial',
    title: 'Forma Magazine',
    client: 'Forma Print',
    category: 'Content',
    filterCategories: ['Content'],
    tagline: 'A 28-page sculptural fashion editorial shot on medium format against concrete.',
    metricValue: '15k',
    metricSubtext: 'print copies sold out',
    recognition: 'Communication Arts · 2026',
    year: '2026',
    role: ['Art Direction', 'Editorial Layout', 'Set Design'],
    image: IMAGES.fashionEditorial,
    accentBg: '#D9FF4B',
    summary:
      'Directed a full fashion editorial story for Forma Print’s autumn volume, contrasting pleated cobalt wool against gallery concrete.',
    concept:
      'Treat silhouettes like kinetic architecture under crisp directional studio strobes.',
    execution:
      'Handled casting, set direction, and 28 full-bleed editorial spreads.',
    details: [
      { label: 'Print Run', value: '15,000' },
      { label: 'Spreads', value: '28 Pages' },
      { label: 'Format', value: 'Medium Format' },
    ],
    quote: {
      text: 'Our fastest-selling print issue in five years.',
      author: 'Eliza Vance',
      role: 'Editor-in-Chief, Forma',
    },
  },
  {
    id: 'mello-audio-launch',
    slug: 'mello-audio-launch',
    title: 'Mello Audio Labs',
    client: 'Mello Audio',
    category: 'Launch',
    filterCategories: ['Launch'],
    tagline: 'Hardware launch art direction and early-access waitlist campaign on matte lilac.',
    metricValue: '+210%',
    metricSubtext: 'pre-order waitlist growth',
    recognition: 'Launch · 2025',
    year: '2025',
    role: ['Launch Campaign', 'Product Art Direction', 'Landing Build'],
    image: IMAGES.melloAudio,
    accentBg: '#D9FF4B',
    summary:
      'Built a high-converting hardware launch campaign for Mello’s debut wireless headphones and portable speaker.',
    concept:
      'Replace dry acoustic spec sheets with tactile anodized aluminum photography on matte lilac surfaces.',
    execution:
      'Produced hero product renders, launch landing page, and referral waitlist loop.',
    details: [
      { label: 'Waitlist Lift', value: '+210%' },
      { label: 'Conversion', value: '14.2%' },
      { label: 'Batch 1', value: '100% Funded' },
    ],
    quote: {
      text: 'Hollr helped us look like a category leader on day one.',
      author: 'Soren Lindqvist',
      role: 'Founder, Mello Audio',
    },
  },
  {
    id: 'loud-lab-cohort',
    slug: 'loud-lab-founder-sprint',
    title: 'The Loud Lab — Founders',
    client: 'Cohort Alumni',
    category: 'Coaching',
    filterCategories: ['Coaching', 'Launch'],
    tagline: 'Eight weeks of live brand sprints helping twelve studios ship louder positioning.',
    metricValue: '94%',
    metricSubtext: 'shipped within 8 weeks',
    recognition: 'Coaching · 2025',
    year: '2025',
    role: ['8-Week Cohort', 'Live Teardowns', 'Launch Playbook'],
    image: IMAGES.studioWorkshop,
    accentBg: '#D9FF4B',
    summary:
      'Guided twelve independent founders and creative studios through rebuilding their positioning, offers, and launch sites.',
    concept:
      'Replace endless strategy PDFs with live weekly critiques and fixed shipping milestones.',
    execution:
      'Ran 8 live workshops with Ama Boateng plus complete Figma and Notion launch toolkits.',
    details: [
      { label: 'Ship Rate', value: '94%' },
      { label: 'Cohort Size', value: '12 Founders' },
      { label: 'Duration', value: '8 Weeks' },
    ],
    quote: {
      text: 'I repackaged my consulting and closed two new clients within ten days of Cohort Week 4.',
      author: 'Jules Mercer',
      role: 'Alumni, Cohort 06',
    },
  },
];

export const AWARDS_AND_EXHIBITIONS = [
  {
    id: 'aw-1',
    year: '2026',
    award: 'Certificate of Typographic Excellence',
    project: 'Kunsthalle Modern',
    organization: 'Type Directors Club (TDC)',
    category: 'Exhibition & Poster',
  },
  {
    id: 'aw-2',
    year: '2026',
    award: 'Photography Annual Winner',
    project: 'Forma Magazine — Vol. IX',
    organization: 'Communication Arts',
    category: 'Editorial Fashion',
  },
  {
    id: 'aw-3',
    year: '2025',
    award: 'Site of the Day Nominee',
    project: 'Tami Okafor Studio',
    organization: 'Awwwards',
    category: 'Digital Architecture',
  },
  {
    id: 'aw-4',
    year: '2025',
    award: 'Graphite Pencil — Art Direction',
    project: 'Softday Skincare',
    organization: 'D&AD Awards',
    category: 'Branding & Packaging',
  },
];

export const SELECTED_CLIENTS = [
  'Softday Skincare',
  'Kick Club',
  'Tami Okafor Studio',
  'Kunsthalle Modern',
  'Forma Magazine',
  'Mello Audio Labs',
  'Kvadrat Textiles',
  'MoMA Design Store',
];

export const TESTIMONIALS = [
  {
    id: 't1',
    quote:
      'Our acquisition cost dropped by a third within six weeks of launching the new identity and Content Day shoot.',
    name: 'Maya Lin-Sato',
    role: 'Co-Founder',
    company: 'Softday Skincare',
    projectContext: '+184% online sales in Q1',
  },
  {
    id: 't2',
    quote:
      'Almost every inquiry now arrives already sold on our process and minimum investment.',
    name: 'Tami Okafor',
    role: 'Principal Architect',
    company: 'Tami Okafor Studio',
    projectContext: '3.4x inbound studio inquiries',
  },
  {
    id: 't3',
    quote:
      'Hollr gave historical Swiss typography a pulse that stopped visitors from across the atrium.',
    name: 'Lukas Meyer',
    role: 'Chief Curator',
    company: 'Kunsthalle Modern',
    projectContext: '84,000+ exhibition visitors',
  },
];

export const JOURNAL_POSTS = [
  {
    id: 'pitch-yourself-onto-podcasts',
    title: 'How to pitch yourself onto podcasts, with the email I use',
    category: 'Visibility',
    date: 'December 18, 2026',
    readTime: '8 min read',
    author: 'Ama Boateng',
    authorAvatar: IMAGES.avatarAma,
    image: IMAGES.journalPodcastMic,
    tags: ['#podcasts', '#solo-founders', '#positioning'],
    excerpt:
      'Five sentences, one clear angle and a follow-up that doesn’t feel needy.',
    body: [
      'Most founder podcast pitches fail in the first two lines because they read like a LinkedIn bio pasted into an email. Hosts are not looking for your resume—they want an episode topic their listeners will save and share.',
      'Keep your pitch to five sentences: reference a specific episode you genuinely listened to, state one sharp contrarian angle you can unpack in 25 minutes, and offer two concrete takeaways for their audience.',
      'Always send a single relaxed follow-up six days later with one fresh hook. Half of our studio’s highest-converting guest appearances came from that second note.',
    ],
  },
  {
    id: 'raise-your-prices-kindly',
    title: 'Raise your prices without losing your best clients',
    category: 'Pricing',
    date: 'December 2, 2026',
    readTime: '5 min read',
    author: 'Kemi Adeyemi',
    authorAvatar: IMAGES.avatarKemi,
    image: IMAGES.journalPricingSwatches,
    tags: ['#pricing', '#offers', '#mindset'],
    excerpt:
      'The three-step script we use to move existing clients to new rates, kindly.',
    body: [
      'Underpricing quietly erodes your best creative work because it forces you to take on too many parallel retainers just to stay afloat.',
      'Give loyal retainer clients 60 days of clear runway, anchor the new rate around the expanded deliverables or faster turnaround you already deliver, and offer a simple one-quarter bridge option if their budget cycle is locked.',
      'In three years of coaching independent studio owners, fewer than 10% of dream clients walked away when the transition was handled transparently and early.',
    ],
  },
  {
    id: 'film-a-month-of-reels',
    title: 'Film a month of reels in one morning',
    category: 'Content',
    date: 'November 20, 2026',
    readTime: '7 min read',
    author: 'Jordan Price',
    authorAvatar: IMAGES.avatarJordan,
    image: IMAGES.journalContentDesk,
    tags: ['#content', '#reels', '#batching'],
    excerpt:
      'A shot list, two outfits and one window. Our content-day setup, scaled down for solo founders.',
    body: [
      'You do not need a three-person production crew or five outfit changes to build a quarter of magnetic founder video.',
      'Block one sunlit morning between 9am and noon: write eight hooks grouped into two core themes, keep your tripod locked by a single north-facing window, and swap just your outer layer halfway through so the edit feels fresh across four weeks.',
      'Batching frees the rest of your month for shipping client work instead of scrambling for camera angles every Tuesday.',
    ],
  },
  {
    id: 'four-hour-content-week',
    title: 'The 4-hour content week',
    category: 'Content',
    date: 'November 8, 2026',
    readTime: '6 min read',
    author: 'Jordan Price',
    authorAvatar: IMAGES.avatarJordan,
    image: IMAGES.filmSet,
    tags: ['#content', '#batching', '#solo-founders'],
    excerpt:
      'Turn one Sunday newsletter essay into five sharp social posts, a carousel, and a client prompt without burning out.',
    body: [
      'Consistency collapses when every social channel demands a brand-new idea from scratch.',
      'Start with one anchor piece each week—a real teardown from a client call or a pricing lesson you tested—and slice it into a founder perspective reel, two text slides, and one direct offer invitation.',
      'Four focused hours on Monday morning leaves the rest of your calendar clear for delivery.',
    ],
  },
  {
    id: 'steal-this-launch-calendar',
    title: 'Steal this launch calendar',
    category: 'Planning',
    date: 'October 24, 2026',
    readTime: '5 min read',
    author: 'Ama Boateng',
    authorAvatar: IMAGES.avatarAma,
    image: IMAGES.journalPlanningCalendar,
    tags: ['#launches', '#positioning', '#content'],
    excerpt:
      'The exact 21-day runway we map before any brand drop, cohort opening, or signature offer release.',
    body: [
      'Quiet launches happen when founders announce an offer once on launch morning and hope people notice.',
      'Split your 21-day runway into three clean chapters: warm curiosity behind the scenes in Week 1, specific proof and client transformations in Week 2, and clear deadlines plus FAQ teardowns in Week 3.',
      'When every post points toward one unmistakable action, launch week feels calm instead of frantic.',
    ],
  },
  {
    id: 'hooks-for-camera-shy-founders',
    title: 'Hooks for camera-shy founders',
    category: 'Planning',
    date: 'October 11, 2026',
    readTime: '4 min read',
    author: 'Kemi Adeyemi',
    authorAvatar: IMAGES.avatarKemi,
    image: IMAGES.digitalInterface,
    tags: ['#reels', '#mindset', '#content'],
    excerpt:
      'Twelve low-ego opening lines and over-the-shoulder formats that convert without pointing at trending audio.',
    body: [
      'You do not have to perform high-energy skits to build authority on video. Quiet clarity outperforms forced charisma every single week.',
      'Film your hands sketching a client layout, walk through a live Figma teardown, or start mid-thought with "Here is the exact slide that won a $45k brand sprint."',
      'Let the craft and specificity carry the attention.',
    ],
  },
  {
    id: 'your-bio-is-a-sales-page',
    title: 'Why your bio is a sales page (and how to fix it)',
    category: 'Coaching',
    date: 'September 28, 2026',
    readTime: '5 min read',
    author: 'Ama Boateng',
    authorAvatar: IMAGES.avatarAma,
    image: IMAGES.studioWorkshop,
    tags: ['#positioning', '#offers', '#solo-founders'],
    excerpt:
      'How three sharp lines in your profile header turn curious lurkers into booked discovery calls.',
    body: [
      'Most creative bios read like poetic riddles—vague adjectives with zero clue about who you help or how someone can hire you.',
      'Use a three-part formula: state who you build for, name the tangible shift you create, and point to one clear next step such as your weekly letter or discovery calendar.',
      'Clarity converts faster than cleverness.',
    ],
  },
];

export const JOURNAL_POPULAR_TAGS = [
  { tag: '#content', count: 14 },
  { tag: '#pricing', count: 9 },
  { tag: '#positioning', count: 8 },
  { tag: '#batching', count: 7 },
  { tag: '#podcasts', count: 5 },
  { tag: '#launches', count: 6 },
  { tag: '#solo-founders', count: 11 },
  { tag: '#offers', count: 6 },
  { tag: '#mindset', count: 4 },
  { tag: '#reels', count: 5 },
];

export const FAQS = [
  {
    id: 'faq-1',
    question: 'How soon can you start?',
    answer:
      'Studio projects usually start within two weeks of saying yes. Coaching starts with the next cohort, or within a week for 1:1.',
  },
  {
    id: 'faq-2',
    question: 'Do you work with clients outside Portugal?',
    answer:
      'Yes—recent commissions and cohorts span New York, Zurich, London, Lagos, and remote teams worldwide.',
  },
  {
    id: 'faq-3',
    question: 'Is the intro call really free?',
    answer:
      'Completely free and zero pressure. It is a focused 20-minute chat to map scope, fit, and kickoff week.',
  },
  {
    id: 'faq-4',
    question: 'What is included in every project handoff?',
    answer:
      'Full Figma brand guidelines, exported typography and sticker kits, retouched photo/video libraries, and a 30-day post-launch check-in.',
  },
];

export const STUDIO_SERVICES = [
  {
    num: '01',
    title: 'Brand strategy',
    timeline: '2–3 weeks',
    badge: 'STRATEGY',
    price: 'From $4,800',
    summary:
      'Sharp positioning, voice architecture, and a category wedge so ideal buyers get you in five seconds.',
    deliverables: 'Positioning deck · Messaging matrix · Audience map',
    image: IMAGES.serviceBrandStrategy,
  },
  {
    num: '02',
    title: 'Visual identity',
    timeline: '4–6 weeks',
    badge: 'IDENTITY',
    price: 'From $7,500',
    summary:
      'Custom wordmarks, fearless color palettes, typography systems, and social templates built to stand out.',
    deliverables: 'Logo suite · Figma brand book · Sticker & type kit',
    image: IMAGES.journalPricingSwatches,
  },
  {
    num: '03',
    title: 'Content days',
    timeline: '1–2 days',
    badge: 'CONTENT',
    price: 'From $3,200',
    summary:
      'One focused shoot day in our Lisbon studio or on location that yields a full quarter of stills and reels.',
    deliverables: '45 retouched stills · 12 short reels · Shot playbook',
    image: IMAGES.journalContentDesk,
  },
  {
    num: '04',
    title: 'Launch campaigns',
    timeline: '3–4 weeks',
    badge: 'LAUNCH',
    price: 'From $9,800',
    summary:
      'End-to-end launch art direction, landing page build, email runway, and creative rollout on launch week.',
    deliverables: 'Landing build · 21-day launch plan · Ad creative kit',
    image: IMAGES.journalPlanningCalendar,
  },
];

export const STUDIO_FAQS = [
  {
    id: 'cost',
    question: 'How much does a project cost?',
    answer:
      'Strategy starts at $4,800, identity at $7,500, content days at $3,200 and launch campaigns at $9,800. Full brand-and-launch packages usually land between $18k and $30k.',
  },
  {
    id: 'combine',
    question: 'Can we combine services?',
    answer:
      'Yes—most founders pair Brand Strategy + Visual Identity or bundle all four into an 8-week Launch Sprint with one shared senior team.',
  },
  {
    id: 'startups',
    question: 'Do you work with early-stage startups?',
    answer:
      'We regularly partner with pre-seed, seed, and solo-founder teams who want category-defining clarity from day one instead of a generic template.',
  },
  {
    id: 'ownership',
    question: 'Who owns the work at the end?',
    answer:
      'You do, 100%. Once final payment clears, all source Figma files, raw photography, exported video clips, and brand assets belong completely to your team.',
  },
];

export const KICKOFF_STEPS = [
  {
    num: '01',
    title: 'You send a message',
    body: 'Share what you are working on, where you want to go, and your ideal timeline.',
    shadow: '#FF2D8B',
  },
  {
    num: '02',
    title: 'Rosa replies',
    body: 'Within one business day with honest next steps, scope notes, and open dates.',
    shadow: '#D9FF4B',
  },
  {
    num: '03',
    title: 'A call with Ama or Kemi',
    body: 'A relaxed 20-minute intro chat to map creative fit, deliverables, and kickoff week.',
    shadow: '#7DD3FC',
  },
];

export const CONTACT_FAQS = [
  {
    id: 'start',
    question: 'How soon can you start?',
    answer:
      'Studio projects usually start within two weeks of saying yes. Coaching starts with the next cohort, or within a week for 1:1.',
  },
  {
    id: 'outside-portugal',
    question: 'Do you work with clients outside Portugal?',
    answer:
      'Yes—over 80% of our studio commissions and coaching sessions are with founders and teams across Europe, North America, and Asia.',
  },
  {
    id: 'free-call',
    question: 'Is the intro call really free?',
    answer:
      'Completely free and zero pressure. It is a focused 20-minute conversation to see if we are the right creative match for your timeline.',
  },
];
