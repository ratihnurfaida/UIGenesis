import { useMemo, useState } from 'react';
import { Heart, Search, ShoppingBag, SlidersHorizontal, Star, X } from 'lucide-react';
import { formatRupiah, PRODUCTS } from '../data/catalog';
import { PageRoute, Product, ProductCategory, SortOption } from '../types/store';
import { PageHeader } from './PageHeader';
import { ProductArtwork } from './ProductArtwork';

interface CategoryPageProps {
  selectedCategory: ProductCategory;
  searchQuery: string;
  sortBy: SortOption;
  maxPrice: number;
  wishlistIds: string[];
  onNavigate: (page: PageRoute) => void;
  onCategoryChange: (cat: ProductCategory) => void;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: SortOption) => void;
  onMaxPriceChange: (price: number) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

const CATEGORIES: ProductCategory[] = [
  'All',
  'Apparel',
  'Leather Goods',
  'Footwear & Watches',
  'Home & Living',
];

export function CategoryPage({
  selectedCategory,
  searchQuery,
  sortBy,
  maxPrice,
  wishlistIds,
  onNavigate,
  onCategoryChange,
  onSearchChange,
  onSortChange,
  onMaxPriceChange,
  onOpenProduct,
  onAddToCart,
  onToggleWishlist,
}: CategoryPageProps) {
  const [brandSearch, setBrandSearch] = useState('');
  const [pendingBrands, setPendingBrands] = useState<string[]>([]);
  const [appliedBrands, setAppliedBrands] = useState<string[]>([]);

  const brandSummaries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of PRODUCTS) {
      counts.set(product.brand, (counts.get(product.brand) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, []);

  const visibleBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return brandSummaries;
    return brandSummaries.filter((b) => b.name.toLowerCase().includes(q));
  }, [brandSearch, brandSummaries]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (p.price > maxPrice) return false;
      if (appliedBrands.length > 0 && !appliedBrands.includes(p.brand)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    return sorted;
  }, [selectedCategory, searchQuery, sortBy, maxPrice, appliedBrands]);

  const togglePendingBrand = (brandName: string) => {
    setPendingBrands((prev) =>
      prev.includes(brandName) ? prev.filter((b) => b !== brandName) : [...prev, brandName],
    );
  };

  const applyBrandFilter = () => {
    setAppliedBrands(pendingBrands);
  };

  const clearBrandFilter = () => {
    setPendingBrands([]);
    setAppliedBrands([]);
    setBrandSearch('');
  };

  const resetAll = () => {
    onCategoryChange('All');
    onSearchChange('');
    onSortChange('featured');
    onMaxPriceChange(2500000);
    clearBrandFilter();
  };

  return (
    <div className="bg-white min-h-[70vh]">
      <PageHeader title="Category" onNavigateHome={() => onNavigate('home')} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Filter Sidebar */}
          <aside className="lg:col-span-3 space-y-6">
            {/* Categories & Price Range Widget */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                  <SlidersHorizontal className="w-4 h-4 text-[#1E40AF]" />
                  <span>Filter Products</span>
                </span>
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-xs font-semibold text-[#1E40AF] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>

              {/* Categories */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-3">
                  Categories
                </h3>
                <div className="space-y-1.5">
                  {CATEGORIES.map((cat) => {
                    const active = selectedCategory === cat;
                    const count =
                      cat === 'All'
                        ? PRODUCTS.length
                        : PRODUCTS.filter((p) => p.category === cat).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => onCategoryChange(cat)}
                        className={`w-full px-3 py-2 rounded-lg text-sm flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1E40AF] text-white font-semibold'
                            : 'text-[#334155] hover:bg-white'
                        }`}
                      >
                        <span>{cat}</span>
                        <span className="text-xs opacity-80 tabular-nums">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Range */}
              <div className="pt-4 border-t border-[#E2E8F0]">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Max Price
                  </h3>
                  <span className="text-sm font-bold text-[#1E40AF] tabular-nums">
                    {formatRupiah(maxPrice)}
                  </span>
                </div>
                <input
                  type="range"
                  min={500000}
                  max={2500000}
                  step={50000}
                  value={maxPrice}
                  onChange={(e) => onMaxPriceChange(Number(e.target.value))}
                  aria-label="Maximum price filter"
                  className="w-full accent-[#1E40AF] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#64748B] mt-1 tabular-nums">
                  <span>Rp 500rb</span>
                  <span>Rp 2,5jt</span>
                </div>
              </div>
            </div>

            {/* Filter by Brand Widget matching screenshot */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-[3px] h-5 bg-[#1E40AF] rounded-full shrink-0" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-[#0F172A]">Filter by Brand</h3>
              </div>

              {/* Brand Search Input */}
              <div className="relative">
                <input
                  type="search"
                  value={brandSearch}
                  onChange={(e) => setBrandSearch(e.target.value)}
                  placeholder="Search brands..."
                  aria-label="Search brands"
                  className="w-full pl-3.5 pr-9 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1E40AF]"
                />
                <Search
                  className="w-4 h-4 text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              </div>

              {/* Brand Checkboxes */}
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {visibleBrands.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-2">No matching brands.</p>
                ) : (
                  visibleBrands.map((brand) => {
                    const checked = pendingBrands.includes(brand.name);
                    return (
                      <label
                        key={brand.name}
                        className="flex items-center justify-between gap-2 text-sm text-[#475569] hover:text-[#0F172A] cursor-pointer select-none"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePendingBrand(brand.name)}
                            className="w-4 h-4 rounded border-[#CBD5E1] accent-[#1E40AF] cursor-pointer"
                          />
                          <span>{brand.name}</span>
                        </span>
                        <span className="text-xs text-[#94A3B8] tabular-nums">({brand.count})</span>
                      </label>
                    );
                  })
                )}
              </div>

              {/* Apply Filter & Clear All Actions */}
              <div className="pt-4 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={applyBrandFilter}
                  className="px-4 py-2 text-xs font-semibold text-[#1E40AF] bg-white border border-[#1E40AF] hover:bg-[#1E40AF] hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  Apply Filter
                </button>
                <button
                  type="button"
                  onClick={clearBrandFilter}
                  className="text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>
          </aside>

          {/* Right Catalog Grid */}
          <div className="lg:col-span-9">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E2E8F0]">
              <p className="text-sm text-[#64748B]">
                Showing{' '}
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {filteredProducts.length}
                </span>{' '}
                items in <span className="font-semibold text-[#1E40AF]">{selectedCategory}</span>
                {appliedBrands.length > 0 && (
                  <span> · Brand: {appliedBrands.join(', ')}</span>
                )}
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Filter by keyword..."
                    className="pl-9 pr-7 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value as SortOption)}
                  aria-label="Sort catalog"
                  className="px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#1E40AF] cursor-pointer"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="rating">Sort: Top Rated</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="border border-[#E2E8F0] rounded-xl p-12 text-center bg-[#F8FAFC]">
                <p className="font-display text-lg font-bold text-[#0F172A] mb-2">
                  No matching items found
                </p>
                <p className="text-sm text-[#64748B] mb-5">
                  Adjust your brand selection, price ceiling, or clear your search keyword to view
                  all pieces.
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] rounded-lg hover:bg-[#1D4ED8] cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product) => {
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
                          aria-label={saved ? 'Remove favorite' : 'Save favorite'}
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
                          {product.brand} · {product.category}
                        </p>
                        <h3 className="font-display text-base font-semibold text-[#0F172A] mb-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenProduct(product)}
                            className="text-left hover:text-[#1E40AF] cursor-pointer"
                          >
                            {product.name}
                          </button>
                        </h3>
                        <div className="flex items-center gap-1 text-xs text-[#64748B] mb-4">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          <span className="font-semibold text-[#0F172A] tabular-nums">
                            {product.rating.toFixed(1)}
                          </span>
                          <span>({product.reviewCount})</span>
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
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Add to Bag</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
