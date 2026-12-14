import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Headphones,
  Heart,
  LifeBuoy,
  MapPin,
  Receipt,
  RotateCcw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  User,
} from 'lucide-react';
import { AccountTab, CartItem, PageRoute, ProductCategory } from '../types/store';
import { formatRupiah } from '../data/catalog';
import { ProductArtwork } from './ProductArtwork';

interface HeaderProps {
  currentPage: PageRoute;
  cartItems: CartItem[];
  wishlistCount: number;
  searchQuery: string;
  isSignedIn: boolean;
  userName: string;
  onNavigate: (page: PageRoute) => void;
  onNavigateCategory: (category: ProductCategory) => void;
  onNavigateAccount: (tab: AccountTab) => void;
  onOpenAuthModal: (mode: 'login' | 'register') => void;
  onSearchSubmit: (query: string) => void;
  onRemoveCartItem: (key: string) => void;
}

export function Header({
  currentPage,
  cartItems,
  wishlistCount,
  searchQuery,
  isSignedIn,
  userName,
  onNavigate,
  onNavigateCategory,
  onNavigateAccount,
  onOpenAuthModal,
  onSearchSubmit,
  onRemoveCartItem,
}: HeaderProps) {
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [openMenu, setOpenMenu] = useState<'account' | 'bag' | 'dropdown' | 'mega1' | 'mega2' | null>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleSearchForm = (e: FormEvent) => {
    e.preventDefault();
    setOpenMenu(null);
    onSearchSubmit(localSearch);
  };

  const go = (page: PageRoute) => {
    setOpenMenu(null);
    onNavigate(page);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'text-[#1E40AF] font-semibold'
        : 'text-[#334155] font-medium hover:text-[#1E40AF]'
    }`;

  return (
    <header ref={headerRef} className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0]">
      {/* Row 1: Top Utility Strip */}
      <div className="border-b border-[#F1F5F9] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-xs text-[#64748B]">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => go('contact')}
              className="inline-flex items-center gap-1.5 hover:text-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Find a Store</span>
            </button>
            <span className="text-[#CBD5E1]" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => go('contact')}
              className="inline-flex items-center gap-1.5 hover:text-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Support</span>
            </button>
          </div>
          <p className="font-medium text-[#1E40AF] whitespace-nowrap">
            Free delivery on orders over Rp 500.000
          </p>
        </div>
      </div>

      {/* Row 2: Main Brand + Search + Account / Wishlist / Bag */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-3 sm:gap-5 lg:gap-8">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => go('home')}
          className="inline-flex items-center gap-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShoppingCart className="w-6 h-6 text-[#1E40AF]" aria-hidden="true" />
          <span>Velora</span>
        </button>

        {/* Center Search Input (visible across all viewports) */}
        <form
          onSubmit={handleSearchForm}
          className="order-3 md:order-2 w-full md:w-auto md:flex-1 max-w-xl flex items-center bg-white border border-[#E2E8F0] rounded-lg p-1 focus-within:border-[#1E40AF] transition-colors"
        >
          <Search className="w-4 h-4 text-[#94A3B8] ml-3 shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search for products, brands, and more..."
            aria-label="Search for products, brands, and more"
            className="flex-1 min-w-0 px-3 py-1.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] bg-transparent focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 sm:px-5 py-2 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Right Icons: Account, Wishlist, Bag */}
        <div className="order-2 md:order-3 flex items-center gap-3 sm:gap-4 shrink-0 relative">
          {/* Account Popover Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'account' ? null : 'account'))}
              aria-label="Account menu"
              aria-expanded={openMenu === 'account'}
              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer border ${
                openMenu === 'account' || currentPage === 'account'
                  ? 'border-[#1E40AF]/30 bg-[#EFF6FF] text-[#1E40AF]'
                  : 'border-transparent text-[#334155] hover:bg-[#F8FAFC] hover:text-[#1E40AF]'
              }`}
            >
              <User className="w-5 h-5" />
            </button>

            {/* Account Popover */}
            {openMenu === 'account' && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-[#E2E8F0] rounded-xl shadow-xl z-50 overflow-hidden">
                <div className="p-5 border-b border-[#F1F5F9]">
                  <p className="font-display text-base font-bold text-[#0F172A]">
                    {isSignedIn ? `Welcome Back, ${userName}` : 'Welcome Back'}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5 mb-4">
                    {isSignedIn
                      ? 'Gold Member · Manage orders & preferences'
                      : 'Log in for a personalized experience'}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {isSignedIn ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onNavigateAccount('orders');
                          }}
                          className="py-2 px-3 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                        >
                          My Account
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onOpenAuthModal('login');
                          }}
                          className="py-2 px-3 text-xs font-semibold text-[#334155] bg-white border border-[#E2E8F0] hover:border-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                        >
                          Switch User
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onOpenAuthModal('login');
                          }}
                          className="py-2 px-3 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                        >
                          Log In
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onOpenAuthModal('register');
                          }}
                          className="py-2 px-3 text-xs font-semibold text-[#334155] bg-white border border-[#E2E8F0] hover:border-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                        >
                          Register
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="py-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onNavigateAccount('orders');
                    }}
                    className="w-full px-5 py-2.5 text-left text-sm text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E40AF] flex items-center gap-3 transition-colors cursor-pointer"
                  >
                    <Receipt className="w-4 h-4 text-[#94A3B8]" />
                    <span>Order History</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onNavigateAccount('favorites');
                    }}
                    className="w-full px-5 py-2.5 text-left text-sm text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E40AF] flex items-center gap-3 transition-colors cursor-pointer"
                  >
                    <Heart className="w-4 h-4 text-[#94A3B8]" />
                    <span>Favorites</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onNavigateAccount('returns');
                    }}
                    className="w-full px-5 py-2.5 text-left text-sm text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E40AF] flex items-center gap-3 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-[#94A3B8]" />
                    <span>Returns &amp; Exchanges</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => go('contact')}
                    className="w-full px-5 py-2.5 text-left text-sm text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E40AF] flex items-center gap-3 transition-colors cursor-pointer"
                  >
                    <LifeBuoy className="w-4 h-4 text-[#94A3B8]" />
                    <span>Support Center</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Wishlist Icon */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onNavigateAccount('favorites');
            }}
            aria-label="View saved favorites"
            className="relative w-10 h-10 rounded-lg flex items-center justify-center text-[#334155] hover:bg-[#F8FAFC] hover:text-[#1E40AF] transition-colors cursor-pointer"
          >
            <Heart className="w-5 h-5" />
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1E40AF] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
              {wishlistCount}
            </span>
          </button>

          {/* Bag Popover Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'bag' ? null : 'bag'))}
              aria-label="Open shopping bag"
              aria-expanded={openMenu === 'bag'}
              className={`relative w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer border ${
                openMenu === 'bag' || currentPage === 'cart'
                  ? 'border-[#1E40AF]/30 bg-[#EFF6FF] text-[#1E40AF]'
                  : 'border-transparent text-[#334155] hover:bg-[#F8FAFC] hover:text-[#1E40AF]'
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1E40AF] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                {totalItems}
              </span>
            </button>

            {/* Your Bag Popover */}
            {openMenu === 'bag' && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E2E8F0] rounded-xl shadow-xl z-50 overflow-hidden">
                <div className="px-5 py-4 border-b border-[#F1F5F9] flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#0F172A]">Your Bag</h3>
                  <span className="px-2.5 py-0.5 text-xs font-medium text-[#64748B] bg-[#F1F5F9] rounded-full tabular-nums">
                    {totalItems} {totalItems === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {cartItems.length === 0 ? (
                  <div className="p-6 text-center">
                    <p className="text-sm text-[#64748B] mb-4">Your bag is currently empty.</p>
                    <button
                      type="button"
                      onClick={() => go('category')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                    >
                      Browse Store
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#F1F5F9]">
                      {cartItems.map((item) => (
                        <div key={item.key} className="px-5 py-3.5 flex items-center gap-3.5">
                          <div className="w-14 h-14 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] overflow-hidden shrink-0">
                            <ProductArtwork
                              image={item.image}
                              artworkId={item.artworkId}
                              alt={item.name}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#0F172A] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-[#64748B] truncate mt-0.5">
                              {item.selectedColor} / {item.selectedSize}
                            </p>
                            <p className="text-sm font-bold text-[#0F172A] mt-1 tabular-nums">
                              {formatRupiah(item.price)}{' '}
                              <span className="text-xs font-normal text-[#94A3B8]">
                                x{item.quantity}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveCartItem(item.key)}
                            aria-label={`Remove ${item.name}`}
                            className="p-1.5 text-[#94A3B8] hover:text-red-600 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="p-5 border-t border-[#F1F5F9] bg-[#F8FAFC]/60">
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm text-[#64748B]">Subtotal</span>
                        <span className="text-base font-bold text-[#0F172A] tabular-nums">
                          {formatRupiah(subtotal)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => go('checkout')}
                        className="w-full py-2.5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                      >
                        Proceed to Checkout
                      </button>
                      <button
                        type="button"
                        onClick={() => go('cart')}
                        className="w-full mt-3 text-center text-xs font-semibold text-[#1E40AF] hover:underline cursor-pointer block"
                      >
                        View full bag →
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Full 10-Item Multi-Page Navigation Bar (always visible across all viewports) */}
      <nav
        className="border-t border-[#F1F5F9] bg-white relative"
        aria-label="Main storefront navigation"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center gap-x-5 lg:gap-x-7 gap-y-2">
          <button type="button" onClick={() => go('home')} className={navLinkClass(currentPage === 'home')}>
            Home
          </button>
          <button type="button" onClick={() => go('about')} className={navLinkClass(currentPage === 'about')}>
            About
          </button>
          <button type="button" onClick={() => go('category')} className={navLinkClass(currentPage === 'category')}>
            Category
          </button>
          <button
            type="button"
            onClick={() => go('product-details')}
            className={navLinkClass(currentPage === 'product-details')}
          >
            Product Details
          </button>
          <button type="button" onClick={() => go('cart')} className={navLinkClass(currentPage === 'cart')}>
            Cart
          </button>
          <button type="button" onClick={() => go('checkout')} className={navLinkClass(currentPage === 'checkout')}>
            Checkout
          </button>

          {/* Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'dropdown' ? null : 'dropdown'))}
              className={`inline-flex items-center gap-1 ${navLinkClass(openMenu === 'dropdown')}`}
            >
              <span>Dropdown</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openMenu === 'dropdown' && (
              <div className="absolute left-0 top-full mt-2 w-52 bg-white border border-[#E2E8F0] rounded-xl shadow-lg py-2 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigateAccount('orders');
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#334155] hover:bg-[#EFF6FF] hover:text-[#1E40AF] cursor-pointer"
                >
                  My Account &amp; Orders
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigateAccount('favorites');
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#334155] hover:bg-[#EFF6FF] hover:text-[#1E40AF] cursor-pointer"
                >
                  Saved Wishlist
                </button>
                <button
                  type="button"
                  onClick={() => go('about')}
                  className="w-full px-4 py-2 text-left text-sm text-[#334155] hover:bg-[#EFF6FF] hover:text-[#1E40AF] cursor-pointer"
                >
                  Craftsmanship Story
                </button>
                <button
                  type="button"
                  onClick={() => go('contact')}
                  className="w-full px-4 py-2 text-left text-sm text-[#334155] hover:bg-[#EFF6FF] hover:text-[#1E40AF] cursor-pointer"
                >
                  Help &amp; Store Locator
                </button>
              </div>
            )}
          </div>

          {/* Megamenu 1 */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'mega1' ? null : 'mega1'))}
              className={`inline-flex items-center gap-1 ${navLinkClass(openMenu === 'mega1')}`}
            >
              <span>Megamenu 1</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openMenu === 'mega1' && (
              <div className="absolute left-0 top-full mt-2 w-[320px] sm:w-[540px] bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-6 z-50 grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1E40AF] mb-3">
                    Departments
                  </p>
                  <ul className="space-y-2 text-sm text-[#475569]">
                    {(
                      ['Apparel', 'Leather Goods', 'Footwear & Watches', 'Home & Living'] as const
                    ).map((cat) => (
                      <li key={cat}>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onNavigateCategory(cat);
                          }}
                          className="hover:text-[#1E40AF] cursor-pointer"
                        >
                          {cat}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1E40AF] mb-3">
                    Quick Links
                  </p>
                  <ul className="space-y-2 text-sm text-[#475569]">
                    <li>
                      <button type="button" onClick={() => go('category')} className="hover:text-[#1E40AF] cursor-pointer">
                        All Products
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => go('product-details')} className="hover:text-[#1E40AF] cursor-pointer">
                        Featured Piece
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => go('cart')} className="hover:text-[#1E40AF] cursor-pointer">
                        Shopping Bag
                      </button>
                    </li>
                  </ul>
                </div>
                <div className="bg-[#EFF6FF] rounded-lg p-4 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#1E40AF] mb-1">Seasonal Edit</p>
                    <p className="text-sm font-bold text-[#0F172A]">Up to 25% Off Archive</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onNavigateCategory('All');
                    }}
                    className="mt-4 text-xs font-semibold text-[#1E40AF] text-left hover:underline cursor-pointer"
                  >
                    Explore now →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Megamenu 2 */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'mega2' ? null : 'mega2'))}
              className={`inline-flex items-center gap-1 ${navLinkClass(openMenu === 'mega2')}`}
            >
              <span>Megamenu 2</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openMenu === 'mega2' && (
              <div className="absolute left-0 top-full mt-2 w-[300px] sm:w-[460px] bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-6 z-50 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1E40AF] mb-3">
                    Curated Edits
                  </p>
                  <ul className="space-y-2 text-sm text-[#475569]">
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onNavigateCategory('Apparel');
                        }}
                        className="hover:text-[#1E40AF] cursor-pointer"
                      >
                        Tailored Linen &amp; Merino
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onNavigateCategory('Leather Goods');
                        }}
                        className="hover:text-[#1E40AF] cursor-pointer"
                      >
                        Everyday Carryalls
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onNavigateCategory('Home & Living');
                        }}
                        className="hover:text-[#1E40AF] cursor-pointer"
                      >
                        Architectural Lighting
                      </button>
                    </li>
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1E40AF] mb-3">
                    Client Services
                  </p>
                  <ul className="space-y-2 text-sm text-[#475569]">
                    <li>
                      <button type="button" onClick={() => go('checkout')} className="hover:text-[#1E40AF] cursor-pointer">
                        Express Checkout
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onNavigateAccount('orders');
                        }}
                        className="hover:text-[#1E40AF] cursor-pointer"
                      >
                        Track an Order
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => go('contact')} className="hover:text-[#1E40AF] cursor-pointer">
                        Atelier Appointments
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>

          <button type="button" onClick={() => go('contact')} className={navLinkClass(currentPage === 'contact')}>
            Contact
          </button>
        </div>
      </nav>
    </header>
  );
}
