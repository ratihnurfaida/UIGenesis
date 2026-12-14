import { ShoppingCart } from 'lucide-react';
import { PageRoute, ProductCategory } from '../types/store';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  onNavigateCategory: (category: ProductCategory) => void;
}

export function Footer({ onNavigate, onNavigateCategory }: FooterProps) {
  return (
    <footer className="bg-[#0F172A] text-[#F8FAFC] pt-14 pb-10 border-t border-[#1E293B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/15">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2 font-display text-2xl font-bold tracking-tight text-white cursor-pointer"
            >
              <ShoppingCart className="w-6 h-6 text-[#60A5FA]" />
              <span>Velora</span>
            </button>
            <p className="text-sm text-[#94A3B8] leading-relaxed max-w-sm">
              Independent modern lifestyle house crafting small-batch tailored apparel, full-grain
              leather goods, and enduring objects for everyday spaces.
            </p>
            <p className="text-xs text-[#64748B]">
              Flagship Atelier · Jl. Kemang Raya No. 88, South Jakarta
            </p>
          </div>

          {/* Departments */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm">
              {(
                ['All', 'Apparel', 'Leather Goods', 'Footwear & Watches', 'Home & Living'] as const
              ).map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => onNavigateCategory(cat)}
                    className="text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
                  >
                    {cat === 'All' ? 'All Products' : cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Pages */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">Pages</h3>
            <ul className="space-y-2.5 text-sm">
              {(
                [
                  ['home', 'Home'],
                  ['about', 'About'],
                  ['product-details', 'Product Details'],
                  ['cart', 'Cart'],
                  ['checkout', 'Checkout'],
                  ['account', 'Account'],
                ] as Array<[PageRoute, string]>
              ).map(([page, label]) => (
                <li key={page}>
                  <button
                    type="button"
                    onClick={() => onNavigate(page)}
                    className="text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
              Client Care
            </h3>
            <p className="text-sm text-[#CBD5E1]">concierge@velora-atelier.com</p>
            <p className="text-sm text-[#CBD5E1] tabular-nums">+62 21 5550 8412</p>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="mt-2 inline-block px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
            >
              Visit Support Center
            </button>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <p>© {new Date().getFullYear()} Velora Atelier. All rights reserved.</p>
          <p>Accepted Payments: Visa · Mastercard · Apple Pay · Cash on Delivery</p>
        </div>
      </div>
    </footer>
  );
}
