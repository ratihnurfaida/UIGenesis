import { FormEvent, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { formatRupiah, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from '../data/catalog';
import { CartItem, OrderRecord, PageRoute } from '../types/store';
import { PageHeader } from './PageHeader';
import { ProductArtwork } from './ProductArtwork';

interface CheckoutPageProps {
  items: CartItem[];
  promoCode: string | null;
  onPlaceOrder: (order: OrderRecord) => void;
  onNavigate: (page: PageRoute) => void;
}

export function CheckoutPage({ items, promoCode, onPlaceOrder, onNavigate }: CheckoutPageProps) {
  const [fullName, setFullName] = useState('Elena Mitchell');
  const [email, setEmail] = useState('elena.mitchell@example.com');
  const [phone, setPhone] = useState('+62 812 3456 7890');
  const [address, setAddress] = useState('Jl. Kemang Raya No. 88');
  const [city, setCity] = useState('South Jakarta');
  const [postalCode, setPostalCode] = useState('12730');
  const [paymentMethod, setPaymentMethod] = useState<'Credit Card' | 'Bank Transfer' | 'Cash on Delivery'>('Credit Card');
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = promoCode === 'VELORA15' ? Math.round(subtotal * 0.15) : 0;
  const shipping =
    items.length === 0 || subtotal - discount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = subtotal - discount + shipping;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !address.trim() || !city.trim() || !postalCode.trim()) {
      setError('Please complete all required shipping fields.');
      return;
    }
    setError('');

    const newOrder: OrderRecord = {
      id: `#ORD-2025-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      status: 'Processing',
      total,
      itemCount: items.reduce((s, i) => s + i.quantity, 0),
      paymentMethod,
      address: `${address.trim()}, ${city.trim()} ${postalCode.trim()}`,
      items: items.map((i) => ({
        name: i.name,
        image: i.image,
        artworkId: i.artworkId,
        qty: i.quantity,
        price: i.price,
      })),
    };

    onPlaceOrder(newOrder);
    setConfirmedOrder(newOrder);
  };

  return (
    <div className="bg-white min-h-[70vh]">
      <PageHeader title="Checkout" onNavigateHome={() => onNavigate('home')} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {confirmedOrder ? (
          <div className="max-w-xl mx-auto bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#1E40AF] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1E40AF]">
              {confirmedOrder.id} Confirmed
            </p>
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              Thank You for Your Order, {fullName}
            </h2>
            <p className="text-sm text-[#64748B]">
              We have recorded your order in your Account Purchase History and dispatched confirmation
              details to {email}.
            </p>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Destination</span>
                <span className="font-medium text-[#0F172A]">{confirmedOrder.address}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Payment Method</span>
                <span className="font-medium text-[#0F172A]">{confirmedOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between font-bold text-[#0F172A] pt-2 border-t border-[#E2E8F0]">
                <span>Total Charged</span>
                <span className="text-[#1E40AF] tabular-nums">
                  {formatRupiah(confirmedOrder.total)}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('account')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                View Order History
              </button>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="px-5 py-2.5 text-sm font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] hover:border-[#1E40AF] rounded-lg cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="max-w-lg mx-auto border border-[#E2E8F0] rounded-2xl p-10 text-center bg-[#F8FAFC]">
            <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">
              No items to check out
            </h2>
            <p className="text-sm text-[#64748B] mb-6">
              Add at least one piece to your shopping bag before proceeding to checkout.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('category')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] rounded-lg hover:bg-[#1D4ED8] cursor-pointer"
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Shipping & Payment Form */}
            <div className="lg:col-span-7 space-y-6">
              <div className="border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
                  1. Shipping Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      City *
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                    />
                  </div>
                  <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                        Street Address *
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                        Postal Code *
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
                  2. Payment Method
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['Credit Card', 'Bank Transfer', 'Cash on Delivery'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-3 px-4 text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                        paymentMethod === method
                          ? 'bg-[#EFF6FF] border-[#1E40AF] text-[#1E40AF]'
                          : 'bg-white border-[#E2E8F0] text-[#334155] hover:border-[#1E40AF]'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
                {error && (
                  <p className="text-xs text-red-600" role="alert">
                    {error}
                  </p>
                )}
              </div>
            </div>

            {/* Right Sticky Order Summary */}
            <div className="lg:col-span-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
                Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
              </h2>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.key} className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-lg bg-white border border-[#E2E8F0] overflow-hidden shrink-0">
                      <ProductArtwork
                        image={item.image}
                        artworkId={item.artworkId}
                        alt={item.name}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] truncate">{item.name}</p>
                      <p className="text-xs text-[#64748B]">
                        {item.selectedColor} / {item.selectedSize} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-[#0F172A] tabular-nums">
                      {formatRupiah(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] space-y-2 text-sm">
                <div className="flex justify-between text-[#475569]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#1E40AF]">
                    <span>Promo ({promoCode})</span>
                    <span className="tabular-nums">-{formatRupiah(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#475569]">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {shipping === 0 ? 'Free' : formatRupiah(shipping)}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-bold text-[#0F172A] pt-2 border-t border-[#E2E8F0]">
                  <span>Total</span>
                  <span className="text-[#1E40AF] tabular-nums">{formatRupiah(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Place Order · {formatRupiah(total)}</span>
              </button>

              <p className="text-xs text-[#64748B] flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#1E40AF]" />
                <span>256-bit encrypted Velora checkout</span>
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
