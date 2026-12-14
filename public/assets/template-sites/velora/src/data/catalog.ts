import { CartItem, OrderRecord, Product, Testimonial } from '../types/store';

export const HERO_IMAGE = '/src/assets/images/hero_velora_showcase_1797160020262.jpg';

export const FREE_SHIPPING_THRESHOLD = 500000;
export const STANDARD_SHIPPING_FEE = 25000;

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export const PRODUCTS: Product[] = [
  {
    id: 'vl-cognac-tote',
    name: 'Structured Full-Grain Carryall',
    brand: 'Toscana Craft',
    category: 'Leather Goods',
    price: 1850000,
    originalPrice: 2390000,
    rating: 4.9,
    reviewCount: 142,
    tag: 'Best Seller',
    image: '/src/assets/images/product_leather_tote_1797160020072.jpg',
    sku: 'VLR-LG-014',
    description:
      'Hand-stitched vegetable-tanned Italian calfskin tote with solid brushed-brass clasps, padded 14-inch laptop sleeve, and reinforced protective feet.',
    material: 'Full-Grain Vegetable-Tanned Leather · Brushed Brass',
    colors: [
      { name: 'Cognac Tan', hex: '#8F4E27' },
      { name: 'Midnight Cobalt', hex: '#1E3A8A' },
      { name: 'Espresso', hex: '#38251C' },
    ],
    sizes: ['Medium', 'Large'],
    inStock: true,
  },
  {
    id: 'vl-emerald-watch',
    name: 'Atelier Automatic Field Watch',
    brand: 'Aeterna',
    category: 'Footwear & Watches',
    price: 1490000,
    originalPrice: 1950000,
    rating: 4.8,
    reviewCount: 98,
    tag: 'Trending Now',
    image: '/src/assets/images/product_chronograph_watch_1797160021317.jpg',
    sku: 'VLR-WT-082',
    description:
      'Brushed 316L stainless steel 39mm case framing a sunburst forest dial, sapphire crystal, 100m water resistance, and quick-release saddle leather strap.',
    material: '316L Stainless Steel · Sapphire Crystal · Automatic',
    colors: [
      { name: 'Saddle Tan', hex: '#9A5B2C' },
      { name: 'Slate Cobalt', hex: '#1E40AF' },
    ],
    sizes: ['39mm', '41mm'],
    inStock: true,
  },
  {
    id: 'vl-merino-polo',
    name: 'Essential Daily Knit Polo',
    brand: 'Velora Studio',
    category: 'Apparel',
    price: 890000,
    originalPrice: 1150000,
    rating: 4.9,
    reviewCount: 76,
    tag: 'Just Launched',
    artworkId: 'knit-polo',
    sku: 'VLR-AP-031',
    description:
      'Spun from ultra-fine 19.5-micron merino wool with an open collar, breathable gauge weave, and tailored drape designed for work and travel.',
    material: '100% Extra-Fine Merino Wool (19.5 Micron)',
    colors: [
      { name: 'Royal Cobalt', hex: '#1E40AF' },
      { name: 'Oatmeal', hex: '#D8D1C5' },
      { name: 'Obsidian', hex: '#1E293B' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    inStock: true,
  },
  {
    id: 'vl-linen-blazer',
    name: 'Tailored European Linen Blazer',
    brand: 'Loom & Flax',
    category: 'Apparel',
    price: 2150000,
    originalPrice: 2590000,
    rating: 4.9,
    reviewCount: 118,
    tag: 'Best Seller',
    image: '/src/assets/images/product_linen_blazer_1797160021288.jpg',
    sku: 'VLR-AP-007',
    description:
      'Cut from breathable European flax linen with a half-canvas structure, horn buttons, and a relaxed tailored drape built for year-round layering.',
    material: '100% Belgian Flax Linen · Cupro Half-Lining',
    colors: [
      { name: 'Botanical Pine', hex: '#0F5132' },
      { name: 'Navy Slate', hex: '#1E293B' },
      { name: 'Warm Sand', hex: '#C7B8A1' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    inStock: true,
  },
  {
    id: 'vl-suede-sneakers',
    name: 'Court Low Suede & Leather Trainers',
    brand: 'Velora Studio',
    category: 'Footwear & Watches',
    price: 1290000,
    originalPrice: 1590000,
    rating: 4.8,
    reviewCount: 189,
    tag: 'Best Seller',
    image: '/src/assets/images/product_suede_sneakers_1797160022248.jpg',
    sku: 'VLR-FW-045',
    description:
      'Supple off-white Italian nappa leather upper accented with calf-suede panels over a stitched rubber cupsole for all-day walking comfort.',
    material: 'Nappa Leather & Calf Suede · Natural Rubber Sole',
    colors: [
      { name: 'Chalk / Suede', hex: '#1B5E3F' },
      { name: 'Chalk / Cobalt', hex: '#1E40AF' },
    ],
    sizes: ['40', '41', '42', '43', '44'],
    inStock: true,
  },
  {
    id: 'vl-ceramic-lamp',
    name: 'Sculpted Travertine Table Lamp',
    brand: 'Nordic Form',
    category: 'Home & Living',
    price: 1350000,
    rating: 4.9,
    reviewCount: 64,
    tag: 'Just Launched',
    image: '/src/assets/images/product_ceramic_lamp_1797160020887.jpg',
    sku: 'VLR-HL-022',
    description:
      'Wheel-thrown matte stoneware ceramic base paired with a raw Belgian linen drum shade and warm dimmable LED brass rotary switch.',
    material: 'Matte Stoneware Ceramic · Woven Natural Linen',
    colors: [
      { name: 'Warm Ivory', hex: '#EFECE6' },
      { name: 'Raw Travertine', hex: '#D6CFC2' },
    ],
    sizes: ['Standard (42cm)'],
    inStock: true,
  },
  {
    id: 'vl-brass-tray',
    name: 'Architectural Brushed Brass Desk Tray',
    brand: 'Nordic Form',
    category: 'Home & Living',
    price: 590000,
    rating: 4.9,
    reviewCount: 41,
    artworkId: 'brass-tray',
    sku: 'VLR-HL-058',
    description:
      'Precision-milled solid brass catchall tray lined with subtle vegetable-tanned suede to organize timepieces, eyewear, and daily tools.',
    material: 'Solid Unlacquered Brass · Suede Base',
    colors: [
      { name: 'Brushed Brass', hex: '#B08D57' },
      { name: 'Aged Bronze', hex: '#5A4A3A' },
    ],
    sizes: ['24cm × 12cm'],
    inStock: true,
  },
  {
    id: 'vl-botanical-scent',
    name: 'Cedar & Vetiver Eau de Parfum',
    brand: 'Toscana Craft',
    category: 'Leather Goods',
    price: 780000,
    originalPrice: 950000,
    rating: 4.8,
    reviewCount: 112,
    tag: 'Limited Run',
    artworkId: 'botanical-scent',
    sku: 'VLR-LG-091',
    description:
      'Small-batch botanical fragrance blending Atlas cedarwood, crushed bergamot leaf, smoky Haitian vetiver, and crisp juniper berry in a 50ml apothecary flacon.',
    material: '50ml Heavy Apothecary Glass · 22% Extrait Oil',
    colors: [{ name: '50ml Flacon', hex: '#1E40AF' }],
    sizes: ['50ml', '100ml'],
    inStock: true,
  },
];

export const INITIAL_CART_ITEMS: CartItem[] = [
  {
    key: 'vl-cognac-tote__Cognac Tan__Medium',
    productId: 'vl-cognac-tote',
    name: 'Structured Full-Grain Carryall',
    category: 'Leather Goods',
    price: 1850000,
    image: '/src/assets/images/product_leather_tote_1797160020072.jpg',
    selectedColor: 'Cognac Tan',
    selectedSize: 'Medium',
    quantity: 1,
  },
  {
    key: 'vl-merino-polo__Royal Cobalt__L',
    productId: 'vl-merino-polo',
    name: 'Essential Daily Knit Polo',
    category: 'Apparel',
    price: 890000,
    artworkId: 'knit-polo',
    selectedColor: 'Royal Cobalt',
    selectedSize: 'L',
    quantity: 1,
  },
  {
    key: 'vl-suede-sneakers__Chalk / Suede__40',
    productId: 'vl-suede-sneakers',
    name: 'Court Low Suede Trainers',
    category: 'Footwear & Watches',
    price: 1290000,
    image: '/src/assets/images/product_suede_sneakers_1797160022248.jpg',
    selectedColor: 'Chalk / Suede',
    selectedSize: '40',
    quantity: 1,
  },
];

export const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: '#ORD-2025-4781',
    date: 'Mar 12, 2025',
    status: 'Processing',
    total: 4690000,
    itemCount: 3,
    paymentMethod: 'Credit Card (•••• 4821)',
    address: 'Jl. Kemang Raya No. 88, South Jakarta 12730',
    items: [
      {
        name: 'Structured Full-Grain Carryall',
        image: '/src/assets/images/product_leather_tote_1797160020072.jpg',
        qty: 1,
        price: 1850000,
      },
      {
        name: 'Atelier Automatic Field Watch',
        image: '/src/assets/images/product_chronograph_watch_1797160021317.jpg',
        qty: 1,
        price: 1490000,
      },
      {
        name: 'Sculpted Travertine Table Lamp',
        image: '/src/assets/images/product_ceramic_lamp_1797160020887.jpg',
        qty: 1,
        price: 1350000,
      },
    ],
  },
  {
    id: '#ORD-2025-3910',
    date: 'Feb 19, 2025',
    status: 'Delivered',
    total: 3440000,
    itemCount: 2,
    paymentMethod: 'QRIS / Virtual Account',
    address: 'Jl. Kemang Raya No. 88, South Jakarta 12730',
    items: [
      {
        name: 'Tailored European Linen Blazer',
        image: '/src/assets/images/product_linen_blazer_1797160021288.jpg',
        qty: 1,
        price: 2150000,
      },
      {
        name: 'Court Low Suede & Leather Trainers',
        image: '/src/assets/images/product_suede_sneakers_1797160022248.jpg',
        qty: 1,
        price: 1290000,
      },
    ],
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'rev-1',
    author: 'Elena Mitchell',
    role: 'Creative Director',
    location: 'Singapore',
    purchasedItem: 'Structured Full-Grain Carryall',
    quote:
      'Replaced my daily work bag with the Velora carryall six months ago. The leather patina has deepened beautifully and it holds my laptop without losing structure.',
    rating: 5,
  },
  {
    id: 'rev-2',
    author: 'Daniel Lindqvist',
    role: 'Industrial Architect',
    location: 'Jakarta',
    purchasedItem: 'Atelier Automatic Field Watch',
    quote:
      'The brushed steel case and saddle strap feel balanced on the wrist. Delivery arrived in two days with plastic-free recyclable packaging.',
    rating: 5,
  },
  {
    id: 'rev-3',
    author: 'Maya Hartono',
    role: 'Interior Stylist',
    location: 'Bandung',
    purchasedItem: 'Sculpted Travertine Table Lamp',
    quote:
      'We sourced three stoneware lamps for a studio apartment project. The linen shade diffuses warm evening light without glare.',
    rating: 5,
  },
];
