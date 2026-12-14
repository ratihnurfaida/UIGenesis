export type BookCategory = 'All' | 'Novels' | 'Poetry' | 'Short Fiction';

export interface BookItem {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<BookCategory, 'All'>;
  year: string;
  publisher: string;
  pages: number;
  isbn: string;
  coverImage?: string;
  typographicCover?: {
    bgClass: string;
    accentClass: string;
    editionNote: string;
  };
  synopsis: string;
  praise: {
    quote: string;
    source: string;
  };
  excerptTitle: string;
  excerptParagraphs: string[];
  retailers: { name: string; url: string }[];
}

export type EventFormat = 'All' | 'In-Person' | 'Virtual';

export interface AuthorEvent {
  id: string;
  title: string;
  format: Exclude<EventFormat, 'All'>;
  daysToEventLabel: string;
  shortDateLabel: string;
  locationShort: string;
  dateLabel: string;
  timeLabel: string;
  city: string;
  venue: string;
  priceLabel: string;
  seatsRemaining: number;
  image: string;
  description: string;
}

export interface JournalDispatch {
  id: string;
  title: string;
  kicker: string;
  date: string;
  readTime: string;
  summary: string;
  body: string[];
}

export interface LegalDoc {
  id: 'accessibility' | 'terms' | 'privacy';
  title: string;
  body: string[];
}

export const LEGAL_DOCUMENTS: Record<LegalDoc['id'], LegalDoc> = {
  accessibility: {
    id: 'accessibility',
    title: 'Accessibility Statement',
    body: [
      'Aurelia Finch is committed to ensuring digital accessibility for all readers and dreamers. We continually improve the reading experience for everyone and apply relevant accessibility standards.',
      'All interactive forms, book excerpts, and event registration dialogs support full keyboard navigation, visible focus indicators, and clear text contrast.',
    ],
  },
  terms: {
    id: 'terms',
    title: 'Terms & Conditions',
    body: [
      'All literary excerpts, essays, and original photography presented on this site belong to Aurelia Finch and her respective publishers unless otherwise noted.',
      'Event ticket reservations are subject to venue seating capacity and confirmation via email.',
    ],
  },
  privacy: {
    id: 'privacy',
    title: 'Privacy Policy',
    body: [
      'Information submitted through the contact form or event RSVP registration is used solely to reply to your correspondence or confirm your event pass.',
      'Reader details are never sold, rented, or shared with third-party marketers.',
    ],
  },
};

export const AUTHOR_PROFILE = {
  name: 'Aurelia Finch',
  tagline: 'Novelist, Essayist & Poet',
  heroHeadline: 'Stories written at the quiet edge of twilight and memory.',
  heroSubcopy:
    'Aurelia Finch writes lyrical literary fiction and contemplative essays about inherited silences, coastal towns, and the small luminous rituals that hold ordinary lives together.',
  heroImage: '/src/assets/images/hero_dreamy_library_1796990414973.jpg',
  portraitImage: '/src/assets/images/author_portrait_dreamy_1796990415710.jpg',
  salonImage: '/src/assets/images/event_reading_salon_1796990415223.jpg',
  bioParagraphs: [
    'Born in a rain-washed harbour town in Maine and now dividing her year between Edinburgh and San Francisco, Aurelia Finch spent a decade working in rare-book conservation before publishing her debut fiction.',
    'Her novels linger on the unhurried architecture of memory—how an unanswered letter, a weathered orchard, or a single winter spent by the sea can reshape an entire family across three generations. Her essays and poems have appeared in Granta, The Paris Review, and Kenyon Review.',
  ],
  accolades: [
    { year: '2026', title: 'Shortlisted, Folio Literary Prize', work: 'Silent Chronicles' },
    { year: '2024', title: 'Winner, Northern Poetry Fellowship', work: 'Wind & Stone' },
    { year: '2023', title: 'MacDowell Colony Writing Fellow', work: 'Winter Residency' },
    { year: '2022', title: 'Pushcart Prize Nominee', work: 'The Salt Botanist' },
  ],
  pullQuote:
    '“We do not write to preserve what happened; we write to hear the quiet note that was playing underneath it all along.”',
};

export const BOOKS_CATALOG: BookItem[] = [
  {
    id: 'silent-chronicles',
    title: 'Silent Chronicles',
    subtitle: 'A Novel',
    category: 'Novels',
    year: '2026',
    publisher: 'Alder & Finch Press',
    pages: 342,
    isbn: '978-1-948210-44-2',
    coverImage: '/src/assets/images/book_cover_silences_1796990415681.jpg',
    synopsis:
      'When archivist Clara Mercer inherits a shuttered botanical conservatory on an Atlantic peninsula, she discovers forty years of unmailed notebooks tucked between pressed ferns—forcing her to untangle a half-century secret linking two estranged sisters.',
    praise: {
      quote:
        'Luminous, unhurried, and devastatingly tender. Finch turns silence itself into a living character.',
      source: 'The Literary Review',
    },
    excerptTitle: 'Chapter One · The Conservatory in October',
    excerptParagraphs: [
      'The glasshouse held the warmth of an older season long after the harbour had turned to slate. Even with three panes cracked along the eastern gable, the air inside smelled of damp cedar, crushed rosemary, and rain that had fallen weeks before.',
      'Clara set her valise beside the potting bench and unlatched the tin dispatch box her aunt had left on the upper shelf. Inside, wrapped in pale linen ribbon, lay seven stitched notebooks bound in faded slate cloth—each dated by month, never by year.',
      'On the first flyleaf, written in neat iron-gall ink that had softened to the colour of walnut husk, a single line awaited her: Keep the north windows unlatched when the tide turns; light arrives earliest from the water.',
    ],
    retailers: [
      { name: 'Bookshop.org', url: '#books' },
      { name: 'IndieBound', url: '#books' },
      { name: 'Waterstones', url: '#books' },
    ],
  },
  {
    id: 'wind-and-stone',
    title: 'Wind & Stone',
    subtitle: 'Collected Poems',
    category: 'Poetry',
    year: '2024',
    publisher: 'Vespera Editions',
    pages: 128,
    isbn: '978-1-948210-29-9',
    coverImage: '/src/assets/images/book_cover_letters_1796990416962.jpg',
    synopsis:
      'Thirty-eight spare, resonant poems composed during a solitary autumn in the Outer Hebrides. Exploring stone walls, tidal calendars, and the quiet resilience of things built to outlast weather.',
    praise: {
      quote:
        'Each line reads like sea-glass held up to morning light—pared back to pure clarity and music.',
      source: 'Poetry Quarterly',
    },
    excerptTitle: 'I · Morning Light on Limestone',
    excerptParagraphs: [
      'The morning light gathers quietly / Here on the edge of silence, / Where peat smoke learns the shape of wind / And the dry-stone wall keeps its own counsel.',
      'Before the kettle wakes the kitchen, / Three gulls stitch silver across the firth— / Nothing asks to be remembered, / Only witnessed while it stays.',
    ],
    retailers: [
      { name: 'Bookshop.org', url: '#books' },
      { name: 'Vespera Direct', url: '#books' },
    ],
  },
  {
    id: 'night-tides',
    title: 'Night Tides',
    subtitle: 'Featured Novella & Stories',
    category: 'Short Fiction',
    year: '2023',
    publisher: 'Harbourlight Anthology',
    pages: 216,
    isbn: '978-1-948210-18-3',
    coverImage: '/src/assets/images/book_cover_starlight_1796990413191.jpg',
    synopsis:
      'Anchored by Aurelia Finch’s titular novella, this moonlit collection gathers eight stories of midnight ferry crossings, nocturnal letter-writers, and strangers meeting under observatory domes.',
    praise: {
      quote:
        'A spellbinding meditation on longing and distance that lingers long after the final page closes.',
      source: 'Boston Globe Books',
    },
    excerptTitle: 'From Night Tides · The Watchmaker’s Ferry',
    excerptParagraphs: [
      'At eleven-forty, when the fog bell began its slow conversation with the breakwater, only four passengers remained on the upper deck. Nobody spoke; in winter, the crossing taught even old acquaintances the courtesy of stillness.',
      'Across the narrow cabin, a girl in a wool coat held an open pocket watch whose hands moved backwards whenever the engine slowed—a keepsake, she explained later, meant for measuring distance rather than hours.',
    ],
    retailers: [
      { name: 'Bookshop.org', url: '#books' },
      { name: 'IndieBound', url: '#books' },
    ],
  },
  {
    id: 'the-glass-orchard',
    title: 'The Glass Orchard',
    subtitle: 'Monograph & Essays on Craft',
    category: 'Poetry',
    year: '2021',
    publisher: 'Alder & Finch Press',
    pages: 184,
    isbn: '978-1-948210-05-3',
    typographicCover: {
      bgClass: 'bg-[#EBE5EB]',
      accentClass: 'text-[#4B3D60]',
      editionNote: 'First Archival Printing · Linen Folio',
    },
    synopsis:
      'Twelve lyrical essays on slow reading, marginalia, quiet rooms, and how landscape shapes sentence rhythm. Written from winter desks across Maine, Kyoto, and Edinburgh.',
    praise: {
      quote:
        'Essential company for anyone who loves the physical weight of paper and the patience of craft.',
      source: 'Edinburgh Book Review',
    },
    excerptTitle: 'Essay III · On Marginalia & Borrowed Books',
    excerptParagraphs: [
      'To open a second-hand novel and discover a pencil bracket along a quiet paragraph is to shake hands with a reader across thirty winters. They did not leave their name—only proof that a particular sentence once steadied them.',
      'Good prose leaves room in the margin for a stranger’s breath.',
    ],
    retailers: [
      { name: 'Alder & Finch', url: '#books' },
      { name: 'Bookshop.org', url: '#books' },
    ],
  },
];

export const INITIAL_EVENTS: AuthorEvent[] = [
  {
    id: 'world-building-conversation',
    title: 'A Conversation on World-Building',
    format: 'Virtual',
    daysToEventLabel: '3,060 days to the event',
    shortDateLabel: 'Sat, Apr 28',
    locationShort: 'Webinar',
    dateLabel: 'Sat, Apr 28',
    timeLabel: '19:00 EST',
    city: 'Online',
    venue: 'Webinar',
    priceLabel: 'Free RSVP',
    seatsRemaining: 45,
    image: '/src/assets/images/hero_dreamy_library_1796990414973.jpg',
    description:
      'Join Aurelia Finch for an atmospheric evening exploring how stone, weather, and quiet architectural detail shape fictional worlds that linger long after the final page.',
  },
  {
    id: 'starfall-key-launch',
    title: 'Digital Launch Party: The Starfall Key',
    format: 'Virtual',
    daysToEventLabel: '3,061 days to the event',
    shortDateLabel: 'Sun, Apr 29',
    locationShort: 'Online meet',
    dateLabel: 'Sun, Apr 29',
    timeLabel: '18:30 EST',
    city: 'Online',
    venue: 'Online meet',
    priceLabel: 'Free RSVP',
    seatsRemaining: 62,
    image: '/src/assets/images/book_cover_letters_1796990416962.jpg',
    description:
      'Celebrate the release of The Starfall Key with a live evening reading, behind-the-scenes notebook notes, and an interactive Q&A streamed from Aurelia’s studio.',
  },
  {
    id: 'local-library-signing',
    title: 'Local Library Reading & Signing',
    format: 'In-Person',
    daysToEventLabel: '3,062 days to the event',
    shortDateLabel: 'Mon, Apr 30',
    locationShort: 'Somerset County Library System of New Jersey',
    dateLabel: 'Mon, Apr 30',
    timeLabel: '18:00 EST',
    city: 'Bridgewater, NJ',
    venue: 'Somerset County Library System of New Jersey',
    priceLabel: 'Free Public Reading · RSVP Required',
    seatsRemaining: 18,
    image: '/src/assets/images/event_reading_salon_1796990415223.jpg',
    description:
      'An intimate evening reading and book signing hosted by the Somerset County Library System of New Jersey, followed by audience conversation and book signing.',
  },
];

export const JOURNAL_DISPATCHES: JournalDispatch[] = [
  {
    id: 'notes-from-rainy-desk',
    title: 'Notes from a Rainy Desk: On Finishing a Five-Year Manuscript',
    kicker: 'Studio Dispatch',
    date: 'October 2026',
    readTime: '5 min read',
    summary:
      'What changes in the final winter of revision when a book begins to speak in its own cadence rather than the author’s outline.',
    body: [
      'Every long manuscript reaches a quiet turning point somewhere near the fourth winter. The scaffolding you built with index cards and timeline charts begins to feel too loud for the rooms your characters actually inhabit.',
      'During the final draft of Silent Chronicles, I stopped revising at my study desk and carried a single fountain pen to the conservatory window each morning before seven. Reading the dialogue aloud into a cold room immediately revealed every false note—every sentence written to sound clever rather than true.',
      'Finishing a book feels less like closing a door and more like opening a window in a house you lived in for years: suddenly the harbour air moves through, and the story no longer belongs solely to your table.',
    ],
  },
  {
    id: 'pressed-ferns-archives',
    title: 'The Quiet Patience of Pressed Ferns & Nineteenth-Century Letters',
    kicker: 'Research Notes',
    date: 'September 2026',
    readTime: '4 min read',
    summary:
      'Inside the coastal botanical archives in New England that inspired the glasshouse setting of Silent Chronicles.',
    body: [
      'While researching nineteenth-century coastal herbariums, I was struck not by the Latin classifications, but by the pencil notes tucked along the margins of mounting paper: "Collected after fog cleared, Tuesday", or "Found near the old stone well with Mary."',
      'Those small annotations reminded me that archives are never merely catalogs of objects. They are records of attention—proof that someone knelt beside a damp wall and decided a brief hour was worth keeping.',
    ],
  },
  {
    id: 'autumn-reading-stack',
    title: 'Five Books Resting Beside My Teacup This Autumn',
    kicker: 'Reading List',
    date: 'August 2026',
    readTime: '3 min read',
    summary:
      'Slender novels, coastal memoirs, and translated poetry collections keeping me company during the shorter evenings.',
    body: [
      'Autumn always returns me to compact, luminous books—volumes under two hundred pages that reward reading over two rainy evenings with a pot of roasted barley tea.',
      'At the top of the stack sits Marilynne Robinson’s Housekeeping, alongside Tove Jansson’s The Summer Book, whose island dialogues remain an unmatched masterclass in emotional economy and unspoken affection.',
    ],
  },
];
