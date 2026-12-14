import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { formatRupiah, PRODUCTS, TESTIMONIALS } from '../data/catalog';
import { PageRoute, Product, ProductCategory } from '../types/store';
import { ProductArtwork } from './ProductArtwork';

interface HomePageProps {
  wishlistIds: string[];
  onNavigate: (page: PageRoute) => void;
  onNavigateCategory: (category: ProductCategory) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

const FEATURES = [
  { icon: Truck, title: 'Free Shipping', desc: 'Free express courier on orders over Rp 500.000' },
  { icon: RotateCcw, title: 'Money Back Guarantee', desc: '30-day hassle-free return policy' },
  { icon: ShieldCheck, title: 'Secure Payment', desc: '256-bit encrypted checkout protection' },
  { icon: Sparkles, title: '24/7 Support', desc: 'Dedicated concierge styling assistance' },
];

export function HomePage({
  wishlistIds,
  onNavigate,
  onNavigateCategory,
  onOpenProduct,
  onAddToCart,
  onToggleWishlist,
}: HomePageProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'bestsellers' | 'new'>('all');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);

  // Exact 3 hero products matching screenshot 1 (image_78f3b147.png)
  const heroCardLeft = PRODUCTS[0]; // Best Seller
  const heroCardRight = PRODUCTS[1]; // Trending Now
  const heroCardBottom = PRODUCTS[2]; // Just Launched horizontal card

  const displayedProducts = PRODUCTS.filter((p) => {
    if (activeTab === 'bestsellers') return p.tag === 'Best Seller';
    if (activeTab === 'new') return p.tag === 'Just Launched' || p.tag === 'Limited Run';
    return true;
  });

  const handleNewsletter = (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim().includes('@')) return;
    setNewsletterDone(true);
    setNewsletterEmail('');
  };

  return (
    <div>
      {/* HERO SECTION: Exact match to ShopWise screenshot 1 */}
      <section className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-5">
              <span className="inline-block px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1E40AF] bg-[#EFF6FF] border border-[#DBEAFE] rounded-full mb-5">
                Curated Selection
              </span>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0F172A] tracking-tight leading-[1.12] text-balance mb-5">
                Discover What Defines Modern Living
              </h1>
              <p className="text-base text-[#64748B] leading-relaxed mb-8 max-w-lg">
                Thoughtfully crafted essentials across tailored apparel, vegetable-tanned leather
                carryalls, precision horology, and architectural home objects.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 mb-8">
                <button
                  type="button"
                  onClick={() => onNavigate('category')}
                  className="px-6 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Browse Items
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('category')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] hover:border-[#1E40AF] hover:text-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  <span>See All Categories</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#64748B]">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#1E40AF]" /> Free Shipping
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#1E40AF]" /> Secure Checkout
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4 text-[#1E40AF]" /> 30-Day Returns
                </span>
              </div>
            </div>

            {/* Right Asymmetric 3-Card Bento Grid matching screenshot 1 */}
            <div className="lg:col-span-7 space-y-5">
              {/* Top 2 Equal Product Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Card 1: Best Seller */}
                <div
                  onClick={() => onOpenProduct(heroCardLeft)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && onOpenProduct(heroCardLeft)}
                  className="group bg-white border border-[#E2E8F0] rounded-xl p-5 hover:shadow-md transition-all cursor-pointer flex flex-col"
                >
                  <div className="mb-3">
                    <span className="inline-block px-2.5 py-1 text-[11px] font-semibold text-[#475569] bg-white border border-[#E2E8F0] rounded-md">
                      {heroCardLeft.tag}
                    </span>
                  </div>
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F8FAFC] mb-4">
                    <ProductArtwork
                      image={heroCardLeft.image}
                      artworkId={heroCardLeft.artworkId}
                      alt={heroCardLeft.name}
                      className="group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h2 className="font-display text-base font-semibold text-[#0F172A] group-hover:text-[#1E40AF] transition-colors">
                    {heroCardLeft.name}
                  </h2>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-lg font-bold text-[#1E40AF] tabular-nums">
                      {formatRupiah(heroCardLeft.price)}
                    </span>
                    {heroCardLeft.originalPrice && (
                      <span className="text-xs text-[#94A3B8] line-through tabular-nums">
                        {formatRupiah(heroCardLeft.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Card 2: Trending Now (subtle accent border matching screenshot 1) */}
                <div
                  onClick={() => onOpenProduct(heroCardRight)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && onOpenProduct(heroCardRight)}
                  className="group bg-white border border-[#93C5FD] rounded-xl p-5 hover:shadow-md transition-all cursor-pointer flex flex-col"
                >
                  <div className="mb-3">
                    <span className="inline-block px-2.5 py-1 text-[11px] font-semibold text-[#1E40AF] bg-[#EFF6FF] border border-[#BFDBFE] rounded-md">
                      {heroCardRight.tag}
                    </span>
                  </div>
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F8FAFC] mb-4">
                    <ProductArtwork
                      image={heroCardRight.image}
                      artworkId={heroCardRight.artworkId}
                      alt={heroCardRight.name}
                      className="group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h2 className="font-display text-base font-semibold text-[#0F172A] group-hover:text-[#1E40AF] transition-colors">
                    {heroCardRight.name}
                  </h2>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-lg font-bold text-[#1E40AF] tabular-nums">
                      {formatRupiah(heroCardRight.price)}
                    </span>
                    {heroCardRight.originalPrice && (
                      <span className="text-xs text-[#94A3B8] line-through tabular-nums">
                        {formatRupiah(heroCardRight.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Wide Horizontal Card: Just Launched */}
              <div
                onClick={() => onOpenProduct(heroCardBottom)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onOpenProduct(heroCardBottom)}
                className="group bg-white border border-[#E2E8F0] rounded-xl p-5 hover:shadow-md transition-all cursor-pointer grid grid-cols-1 sm:grid-cols-12 gap-5 items-center"
              >
                <div className="sm:col-span-5 relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F8FAFC]">
                  <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 text-[11px] font-semibold text-[#475569] bg-white border border-[#E2E8F0] rounded-md">
                    {heroCardBottom.tag}
                  </span>
                  <ProductArtwork
                    image={heroCardBottom.image}
                    artworkId={heroCardBottom.artworkId}
                    alt={heroCardBottom.name}
                    className="group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="sm:col-span-7">
                  <h2 className="font-display text-lg font-semibold text-[#0F172A] group-hover:text-[#1E40AF] transition-colors mb-1.5">
                    {heroCardBottom.name}
                  </h2>
                  <p className="text-sm text-[#64748B] leading-relaxed mb-3 line-clamp-2">
                    {heroCardBottom.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold text-[#1E40AF] tabular-nums">
                        {formatRupiah(heroCardBottom.price)}
                      </span>
                      {heroCardBottom.originalPrice && (
                        <span className="text-xs text-[#94A3B8] line-through tabular-nums">
                          {formatRupiah(heroCardBottom.originalPrice)}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#1E40AF] group-hover:underline">
                      View Details →
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Store Features Strip */}
      <section className="py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="flex items-start gap-3.5 p-2">
                <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#1E40AF] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">{feat.title}</h3>
                  <p className="text-xs text-[#64748B] mt-0.5">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Shop by Department Grid */}
      <section className="py-14 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                Shop by Category
              </h2>
              <p className="text-sm text-[#64748B] mt-1">
                Explore dedicated departments curated for timeless daily utility.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('category')}
              className="text-sm font-semibold text-[#1E40AF] hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {(
              [
                {
                  cat: 'Apparel' as const,
                  title: 'Tailored Apparel',
                  count: '24 Items',
                  image: '/src/assets/images/product_linen_blazer_1797160021288.jpg',
                },
                {
                  cat: 'Leather Goods' as const,
                  title: 'Leather & Carry',
                  count: '18 Items',
                  image: '/src/assets/images/product_leather_tote_1797160020072.jpg',
                },
                {
                  cat: 'Footwear & Watches' as const,
                  title: 'Footwear & Watches',
                  count: '14 Items',
                  image: '/src/assets/images/product_suede_sneakers_1797160022248.jpg',
                },
                {
                  cat: 'Home & Living' as const,
                  title: 'Home & Living',
                  count: '16 Items',
                  image: '/src/assets/images/product_ceramic_lamp_1797160020887.jpg',
                },
              ] as const
            ).map((dept) => (
              <button
                key={dept.cat}
                type="button"
                onClick={() => onNavigateCategory(dept.cat)}
                className="group text-left bg-white border border-[#E2E8F0] rounded-xl overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer"
              >
                <div className="aspect-[4/3] bg-[#F1F5F9] overflow-hidden">
                  <img
                    src={dept.image}
                    alt={dept.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0F172A] group-hover:text-[#1E40AF]">
                      {dept.title}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">{dept.count}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#1E40AF]" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Best Sellers & Featured Products Grid */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                Best Sellers
              </h2>
              <p className="text-sm text-[#64748B] mt-1">
                Customer-favorite pieces crafted for long-term wear.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-[#F8FAFC] p-1 rounded-lg border border-[#E2E8F0]">
              {(
                [
                  ['all', 'All Featured'],
                  ['bestsellers', 'Best Sellers'],
                  ['new', 'New & Limited'],
                ] as const
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    activeTab === tabKey
                      ? 'bg-[#1E40AF] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedProducts.map((product) => {
              const saved = wishlistIds.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-all"
                >
                  <div className="relative aspect-[4/3] bg-[#F8FAFC] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product)}
                      className="w-full h-full block cursor-pointer"
                    >
                      <ProductArtwork
                        image={product.image}
                        artworkId={product.artworkId}
                        alt={product.name}
                        className="group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>

                    {product.tag && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold bg-white/95 text-[#0F172A] border border-[#E2E8F0] rounded-md">
                        {product.tag}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label={saved ? 'Remove from favorites' : 'Save to favorites'}
                      className={`absolute top-3 right-3 w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                        saved
                          ? 'bg-[#1E40AF] border-[#1E40AF] text-white'
                          : 'bg-white/95 border-[#E2E8F0] text-[#475569] hover:text-[#1E40AF]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <div className="p-4 flex flex-col flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                      {product.category}
                    </p>
                    <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="text-left hover:text-[#1E40AF] transition-colors cursor-pointer"
                      >
                        {product.name}
                      </button>
                    </h3>
                    <div className="flex items-center gap-1 text-xs text-[#64748B] mb-3">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span className="font-semibold text-[#0F172A] tabular-nums">
                        {product.rating.toFixed(1)}
                      </span>
                      <span className="tabular-nums">({product.reviewCount})</span>
                    </div>

                    <div className="mt-auto pt-3 border-t border-[#F1F5F9] flex items-center justify-between">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-base font-bold text-[#1E40AF] tabular-nums">
                          {formatRupiah(product.price)}
                        </span>
                        {product.originalPrice && (
                          <span className="text-xs text-[#94A3B8] line-through tabular-nums">
                            {formatRupiah(product.originalPrice)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onAddToCart(product)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Mid-Page Cobalt Promo Banner */}
      <section className="py-12 bg-[#F8FAFC] border-y border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#0F172A] text-white rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <span className="text-xs font-bold uppercase tracking-wider text-[#93C5FD]">
                Seasonal Archive Offer
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold mt-2 mb-3">
                Save 15% Across All Tailored &amp; Carry Essentials
              </h2>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                Apply promo code <span className="font-bold text-white">VELORA15</span> on the
                Cart or Checkout page. Complimentary express shipping included above Rp 500.000.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('category')}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Shop Archive Now
            </button>
          </div>
        </div>
      </section>

      {/* Client Testimonials & Newsletter */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
            {TESTIMONIALS.map((t) => (
              <div key={t.id} className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-6">
                <div className="flex gap-1 mb-3">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-amber-500 fill-amber-500" />
                  ))}
                </div>
                <p className="text-sm text-[#334155] leading-relaxed mb-4">“{t.quote}”</p>
                <p className="text-sm font-bold text-[#0F172A]">{t.author}</p>
                <p className="text-xs text-[#64748B]">
                  {t.role} · {t.location}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                Join the Velora Newsletter
              </h3>
              <p className="text-sm text-[#475569] mt-1">
                Receive restock alerts and early seasonal privileges directly to your inbox.
              </p>
            </div>
            {newsletterDone ? (
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E40AF]">
                <CheckCircle2 className="w-5 h-5" />
                <span>Subscribed! Use VELORA15 at checkout.</span>
              </div>
            ) : (
              <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="px-4 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg min-w-[260px] focus:outline-none focus:border-[#1E40AF]"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                >
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
