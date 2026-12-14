import { FormEvent, useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { formatRupiah, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from '../data/catalog';
import { CartItem, PageRoute } from '../types/store';
import { PageHeader } from './PageHeader';
import { ProductArtwork } from './ProductArtwork';

interface CartPageProps {
  items: CartItem[];
  promoCode: string | null;
  onApplyPromo: (code: string | null) => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function CartPage({
  items,
  promoCode,
  onApplyPromo,
  onUpdateQuantity,
  onRemoveItem,
  onNavigate,
}: CartPageProps) {
  const [couponInput, setCouponInput] = useState(promoCode ?? '');
  const [couponError, setCouponError] = useState('');

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = promoCode === 'VELORA15' ? Math.round(subtotal * 0.15) : 0;
  const shipping =
    items.length === 0 || subtotal - discount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = subtotal - discount + shipping;

  const handlePromo = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = couponInput.trim().toUpperCase();
    if (cleaned === 'VELORA15') {
      onApplyPromo('VELORA15');
      setCouponError('');
    } else {
      setCouponError('Invalid code. Try VELORA15 for 15% off.');
    }
  };

  return (
    <div className="bg-white min-h-[70vh]">
      <PageHeader title="Cart" onNavigateHome={() => onNavigate('home')} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {items.length === 0 ? (
          <div className="border border-[#E2E8F0] rounded-2xl p-12 text-center bg-[#F8FAFC] max-w-xl mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#1E40AF] flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A] mb-2">
              Your Shopping Bag is Empty
            </h2>
            <p className="text-sm text-[#64748B] mb-6">
              Explore our curated departments to add apparel, leather goods, or home objects.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('category')}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Cart Items Table */}
            <div className="lg:col-span-8 space-y-4">
              <div className="border border-[#E2E8F0] rounded-xl overflow-hidden bg-white">
                <div className="hidden sm:grid grid-cols-12 px-6 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  <span className="col-span-6">Product</span>
                  <span className="col-span-2 text-center">Price</span>
                  <span className="col-span-2 text-center">Quantity</span>
                  <span className="col-span-2 text-right">Total</span>
                </div>

                <div className="divide-y divide-[#E2E8F0]">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      className="p-5 sm:px-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center"
                    >
                      <div className="sm:col-span-6 flex items-center gap-4">
                        <div className="w-20 h-20 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] overflow-hidden shrink-0">
                          <ProductArtwork
                            image={item.image}
                            artworkId={item.artworkId}
                            alt={item.name}
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-bold text-[#0F172A] truncate">
                            {item.name}
                          </h3>
                          <p className="text-xs text-[#64748B] mt-0.5">
                            {item.selectedColor} · {item.selectedSize}
                          </p>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline mt-2 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>

                      <div className="sm:col-span-2 text-sm font-medium text-[#475569] sm:text-center tabular-nums">
                        {formatRupiah(item.price)}
                      </div>

                      <div className="sm:col-span-2 flex sm:justify-center">
                        <div className="inline-flex items-center border border-[#E2E8F0] rounded-lg bg-[#F8FAFC]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, -1)}
                            className="p-2 text-[#0F172A] hover:text-[#1E40AF] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, 1)}
                            className="p-2 text-[#0F172A] hover:text-[#1E40AF] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="sm:col-span-2 text-sm font-bold text-[#0F172A] sm:text-right tabular-nums">
                        {formatRupiah(item.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <form onSubmit={handlePromo} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value);
                      if (couponError) setCouponError('');
                    }}
                    placeholder="Coupon code (try VELORA15)"
                    className="px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors cursor-pointer"
                  >
                    Apply Coupon
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => onNavigate('category')}
                  className="text-sm font-semibold text-[#1E40AF] hover:underline cursor-pointer"
                >
                  ← Continue Shopping
                </button>
              </div>
              {couponError && <p className="text-xs text-red-600">{couponError}</p>}
              {promoCode && (
                <p className="text-xs font-semibold text-[#1E40AF]">
                  Coupon {promoCode} applied (15% off).
                </p>
              )}
            </div>

            {/* Right Summary Card */}
            <div className="lg:col-span-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
                Order Summary
              </h2>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-[#475569]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#1E40AF]">
                    <span>Discount ({promoCode})</span>
                    <span className="font-semibold tabular-nums">-{formatRupiah(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#475569]">
                  <span>Shipping</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {shipping === 0 ? 'Free' : formatRupiah(shipping)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#0F172A] pt-3 border-t border-[#E2E8F0]">
                  <span>Estimated Total</span>
                  <span className="text-[#1E40AF] tabular-nums">{formatRupiah(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('checkout')}
                className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
