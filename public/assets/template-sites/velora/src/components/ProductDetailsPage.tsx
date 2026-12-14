import { useEffect, useState } from 'react';
import { Check, Heart, Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { formatRupiah, PRODUCTS } from '../data/catalog';
import { PageRoute, Product } from '../types/store';
import { PageHeader } from './PageHeader';
import { ProductArtwork } from './ProductArtwork';

interface ProductDetailsPageProps {
  product: Product;
  isWishlisted: boolean;
  onNavigate: (page: PageRoute) => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, color: string, size: string, quantity: number) => void;
}

export function ProductDetailsPage({
  product,
  isWishlisted,
  onNavigate,
  onSelectProduct,
  onToggleWishlist,
  onAddToCart,
}: ProductDetailsPageProps) {
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name ?? 'Default');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] ?? 'Standard');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'specs' | 'reviews'>('description');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setSelectedColor(product.colors[0]?.name ?? 'Default');
    setSelectedSize(product.sizes[0] ?? 'Standard');
    setQuantity(1);
    setAddedFeedback(false);
  }, [product]);

  const related = PRODUCTS.filter((p) => p.id !== product.id).slice(0, 4);

  const handleAdd = () => {
    onAddToCart(product, selectedColor, selectedSize, quantity);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1600);
  };

  return (
    <div className="bg-white">
      <PageHeader title="Product Details" onNavigateHome={() => onNavigate('home')} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 mb-16">
          {/* Left Visual Showcase */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/3] bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl overflow-hidden">
              <ProductArtwork
                image={product.image}
                artworkId={product.artworkId}
                alt={product.name}
              />
            </div>

            <div className="grid grid-cols-4 gap-3">
              {PRODUCTS.slice(0, 4).map((thumb) => (
                <button
                  key={thumb.id}
                  type="button"
                  onClick={() => onSelectProduct(thumb)}
                  className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors cursor-pointer bg-[#F8FAFC] ${
                    thumb.id === product.id ? 'border-[#1E40AF]' : 'border-[#E2E8F0] opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductArtwork
                    image={thumb.image}
                    artworkId={thumb.artworkId}
                    alt={thumb.name}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right Purchase Module */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#1E40AF] mb-2">
              <span>{product.category}</span>
              <span className="text-[#CBD5E1]">·</span>
              <span className="text-[#64748B]">SKU: {product.sku}</span>
            </div>

            <h2 className="font-display text-3xl font-bold text-[#0F172A] tracking-tight mb-3">
              {product.name}
            </h2>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.round(product.rating)
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-[#CBD5E1]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-[#0F172A] tabular-nums">
                {product.rating.toFixed(1)}
              </span>
              <span className="text-sm text-[#64748B] tabular-nums">
                ({product.reviewCount} verified reviews)
              </span>
            </div>

            <div className="flex items-baseline gap-3 pb-5 mb-5 border-b border-[#E2E8F0]">
              <span className="text-3xl font-bold text-[#1E40AF] tabular-nums">
                {formatRupiah(product.price)}
              </span>
              {product.originalPrice && (
                <span className="text-lg text-[#94A3B8] line-through tabular-nums">
                  {formatRupiah(product.originalPrice)}
                </span>
              )}
              <span className="ml-auto text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                In Stock
              </span>
            </div>

            <p className="text-sm sm:text-base text-[#475569] leading-relaxed mb-6">
              {product.description}
            </p>

            {/* Color Swatches */}
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2.5">
                Colorway: <span className="font-medium text-[#64748B]">{selectedColor}</span>
              </p>
              <div className="flex items-center gap-3">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    aria-label={`Color ${c.name}`}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                      selectedColor === c.name ? 'border-[#1E40AF] scale-110' : 'border-[#CBD5E1]'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Size Selector */}
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2.5">
                Size / Edition
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      selectedSize === size
                        ? 'bg-[#1E40AF] border-[#1E40AF] text-white'
                        : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#1E40AF]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Row */}
            <div className="flex flex-wrap items-center gap-3 pb-6 mb-6 border-b border-[#E2E8F0]">
              <div className="inline-flex items-center border border-[#E2E8F0] rounded-lg bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-[#0F172A] hover:text-[#1E40AF] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="p-3 text-[#0F172A] hover:text-[#1E40AF] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Bag · {formatRupiah(product.price * quantity)}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Save to favorites"
                className={`p-3 rounded-lg border transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'bg-[#EFF6FF] border-[#1E40AF] text-[#1E40AF]'
                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#1E40AF]'
                }`}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Shipping Guarantees */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#64748B]">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#1E40AF]" />
                <span>Free Express over Rp 500rb</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-[#1E40AF]" />
                <span>30-Day Returns</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#1E40AF]" />
                <span>2-Year Guarantee</span>
              </div>
            </div>
          </div>
        </div>

        {/* Product Info Tabs */}
        <div className="mb-16">
          <div className="flex items-center gap-6 border-b border-[#E2E8F0] mb-6">
            {(
              [
                ['description', 'Description'],
                ['specs', 'Specifications'],
                ['reviews', `Reviews (${product.reviewCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === key
                    ? 'border-[#1E40AF] text-[#1E40AF]'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'description' && (
            <div className="text-sm text-[#475569] leading-relaxed max-w-3xl space-y-3">
              <p>{product.description}</p>
              <p>
                Every Velora piece undergoes multi-stage inspection at our workshop to ensure
                consistent finishing, hardware durability, and comfortable daily ergonomics.
              </p>
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="max-w-2xl border border-[#E2E8F0] rounded-xl overflow-hidden text-sm">
              <div className="grid grid-cols-3 px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <span className="font-semibold text-[#0F172A]">Material</span>
                <span className="col-span-2 text-[#475569]">{product.material}</span>
              </div>
              <div className="grid grid-cols-3 px-4 py-3 border-b border-[#E2E8F0]">
                <span className="font-semibold text-[#0F172A]">Available Sizes</span>
                <span className="col-span-2 text-[#475569]">{product.sizes.join(', ')}</span>
              </div>
              <div className="grid grid-cols-3 px-4 py-3 bg-[#F8FAFC]">
                <span className="font-semibold text-[#0F172A]">SKU Reference</span>
                <span className="col-span-2 text-[#475569] tabular-nums">{product.sku}</span>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl">
              <div className="border border-[#E2E8F0] rounded-xl p-5 bg-[#F8FAFC]">
                <div className="flex gap-1 mb-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-amber-500 fill-amber-500" />
                  ))}
                </div>
                <p className="text-sm text-[#0F172A] font-semibold mb-1">
                  Exceptional finish and everyday utility
                </p>
                <p className="text-sm text-[#475569] mb-2">
                  The material texture feels substantial right out of the cotton dust bag. Sizing
                  matched the atelier guide accurately.
                </p>
                <p className="text-xs text-[#64748B]">Elena M. · Verified Buyer</p>
              </div>
              <div className="border border-[#E2E8F0] rounded-xl p-5 bg-[#F8FAFC]">
                <div className="flex gap-1 mb-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-amber-500 fill-amber-500" />
                  ))}
                </div>
                <p className="text-sm text-[#0F172A] font-semibold mb-1">
                  Fast courier delivery &amp; clean packaging
                </p>
                <p className="text-sm text-[#475569] mb-2">
                  Arrived within two business days. Worth every penny for the build quality.
                </p>
                <p className="text-xs text-[#64748B]">Daniel L. · Verified Buyer</p>
              </div>
            </div>
          )}
        </div>

        {/* Related Products */}
        <div>
          <h3 className="font-display text-xl font-bold text-[#0F172A] mb-6">You May Also Like</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProduct(item)}
                className="group text-left bg-white border border-[#E2E8F0] rounded-xl overflow-hidden hover:shadow-md transition-all cursor-pointer"
              >
                <div className="aspect-[4/3] bg-[#F8FAFC] overflow-hidden">
                  <ProductArtwork
                    image={item.image}
                    artworkId={item.artworkId}
                    alt={item.name}
                    className="group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#64748B]">{item.category}</p>
                  <p className="font-display text-sm font-semibold text-[#0F172A] group-hover:text-[#1E40AF] mt-0.5 truncate">
                    {item.name}
                  </p>
                  <p className="text-sm font-bold text-[#1E40AF] mt-1 tabular-nums">
                    {formatRupiah(item.price)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
