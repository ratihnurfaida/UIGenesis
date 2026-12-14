import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Heart,
  MapPin,
  Package,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';
import { formatRupiah, PRODUCTS } from '../data/catalog';
import { AccountTab, OrderRecord, PageRoute, Product } from '../types/store';
import { PageHeader } from './PageHeader';
import { ProductArtwork } from './ProductArtwork';

interface AccountPageProps {
  activeTab: AccountTab;
  orders: OrderRecord[];
  wishlistIds: string[];
  userName: string;
  userEmail: string;
  onTabChange: (tab: AccountTab) => void;
  onNavigate: (page: PageRoute) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onUpdateProfile: (name: string, email: string) => void;
}

export function AccountPage({
  activeTab,
  orders,
  wishlistIds,
  userName,
  userEmail,
  onTabChange,
  onNavigate,
  onOpenProduct,
  onAddToCart,
  onToggleWishlist,
  onUpdateProfile,
}: AccountPageProps) {
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Processing' | 'Delivered'>('All');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);

  const [editName, setEditName] = useState(userName);
  const [editEmail, setEditEmail] = useState(userEmail);
  const [profileSaved, setProfileSaved] = useState(false);

  const filteredOrders = orders.filter((ord) => {
    if (statusFilter !== 'All' && ord.status !== statusFilter) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      ord.id.toLowerCase().includes(q) ||
      ord.items.some((item) => item.name.toLowerCase().includes(q))
    );
  });

  const savedProducts = PRODUCTS.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="bg-white min-h-[75vh]">
      <PageHeader title="Account" onNavigateHome={() => onNavigate('home')} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Centered Title + Accent Underline matching screenshot 4 */}
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="font-display text-3xl font-bold text-[#0F172A] tracking-tight">
            Account
          </h2>
          <div className="w-14 h-1 bg-[#1E40AF] rounded-full mx-auto my-3" />
          <p className="text-sm text-[#64748B]">
            Manage your purchase history, saved pieces, returns, and personal atelier profile.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Profile Card Sidebar matching screenshot 4 */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6">
            <div className="text-center">
              <div className="relative w-20 h-20 mx-auto mb-3">
                <div className="w-20 h-20 rounded-full bg-[#EFF6FF] border-2 border-[#DBEAFE] flex items-center justify-center font-display text-2xl font-bold text-[#1E40AF]">
                  {userName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <span
                  className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[#1E40AF] text-white flex items-center justify-center border-2 border-white"
                  title="Verified Member"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                </span>
              </div>

              <h3 className="font-display text-lg font-bold text-[#0F172A]">{userName}</h3>

              <span className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 text-xs font-semibold text-[#1E40AF] bg-[#EFF6FF] border border-[#DBEAFE] rounded-full">
                <Award className="w-3.5 h-3.5" />
                <span>Gold Member</span>
              </span>

              <div className="grid grid-cols-3 gap-2 pt-5 mt-5 border-t border-[#F1F5F9]">
                <div>
                  <p className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                    {orders.length}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Orders
                  </p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                    {wishlistIds.length}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Saved
                  </p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-[#0F172A] tabular-nums">8</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Reviews
                  </p>
                </div>
              </div>
            </div>

            <nav className="space-y-1 pt-2 border-t border-[#F1F5F9]" aria-label="Account sections">
              {(
                [
                  { id: 'orders', label: 'Purchase History', icon: Package },
                  { id: 'favorites', label: 'Saved Favorites', icon: Heart },
                  { id: 'returns', label: 'Returns & Exchanges', icon: RotateCcw },
                  { id: 'settings', label: 'Account Settings', icon: Settings },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className={`w-full px-3.5 py-2.5 rounded-lg text-sm flex items-center gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] text-[#1E40AF] font-semibold'
                        : 'text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Main Content Panel */}
          <div className="lg:col-span-8 xl:col-span-9">
            {activeTab === 'orders' && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">
                    Purchase History
                  </h3>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Find an order..."
                        className="pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white focus:outline-none focus:border-[#1E40AF]"
                      />
                    </div>

                    <div className="relative inline-flex items-center">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#64748B] absolute left-3 pointer-events-none" />
                      <select
                        value={statusFilter}
                        onChange={(e) =>
                          setStatusFilter(e.target.value as 'All' | 'Processing' | 'Delivered')
                        }
                        aria-label="Filter order status"
                        className="pl-8 pr-4 py-2 text-sm font-medium border border-[#E2E8F0] rounded-lg bg-white text-[#0F172A] focus:outline-none focus:border-[#1E40AF] cursor-pointer"
                      >
                        <option value="All">Filter: All</option>
                        <option value="Processing">Processing</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredOrders.map((order) => {
                    const isExpanded = expandedOrderId === order.id;
                    const isTracking = trackingOrderId === order.id;

                    return (
                      <div
                        key={order.id}
                        className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-sm font-bold text-[#0F172A] tabular-nums">
                              {order.id}
                            </p>
                            <p className="text-xs text-[#64748B] mt-0.5">{order.date}</p>
                          </div>
                          <span
                            className={`px-3 py-1 text-xs font-semibold rounded-full ${
                              order.status === 'Delivered'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-2.5">
                            {order.items.slice(0, 3).map((item, idx) => (
                              <div
                                key={idx}
                                className="w-14 h-14 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] overflow-hidden shrink-0"
                              >
                                <ProductArtwork
                                  image={item.image}
                                  artworkId={item.artworkId}
                                  alt={item.name}
                                />
                              </div>
                            ))}
                          </div>
                          <div className="sm:text-right">
                            <p className="text-xs text-[#64748B] tabular-nums">
                              {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
                            </p>
                            <p className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                              {formatRupiah(order.total)}
                            </p>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-[#F1F5F9] flex flex-wrap items-center justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setTrackingOrderId((curr) => (curr === order.id ? null : order.id))
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#475569] hover:text-[#1E40AF] rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{isTracking ? 'Hide Tracking' : 'Track'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrderId((curr) => (curr === order.id ? null : order.id))
                            }
                            className="px-4 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] hover:border-[#1E40AF] hover:text-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                          >
                            {isExpanded ? 'Hide Details' : 'View Details'}
                          </button>
                        </div>

                        {isTracking && (
                          <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-lg p-4 text-xs text-[#1E3A8A] space-y-1">
                            <p className="font-bold">Live Courier Status</p>
                            <p>
                              {order.status === 'Delivered'
                                ? `Delivered to ${order.address}. Signed by recipient.`
                                : `Dispatched from Velora Jakarta Hub · En route to ${order.address}.`}
                            </p>
                          </div>
                        )}

                        {isExpanded && (
                          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2 text-xs">
                            <div className="flex justify-between text-[#475569]">
                              <span>Payment Method</span>
                              <span className="font-semibold text-[#0F172A]">
                                {order.paymentMethod}
                              </span>
                            </div>
                            <div className="flex justify-between text-[#475569]">
                              <span>Shipping Address</span>
                              <span className="font-semibold text-[#0F172A]">{order.address}</span>
                            </div>
                            <div className="pt-2 border-t border-[#E2E8F0] space-y-1">
                              {order.items.map((line, i) => (
                                <div key={i} className="flex justify-between text-[#0F172A]">
                                  <span>
                                    {line.name} × {line.qty}
                                  </span>
                                  <span className="font-semibold tabular-nums">
                                    {formatRupiah(line.price * line.qty)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'favorites' && (
              <div>
                <h3 className="font-display text-xl font-bold text-[#0F172A] mb-6">
                  Saved Favorites ({savedProducts.length})
                </h3>
                {savedProducts.length === 0 ? (
                  <div className="border border-[#E2E8F0] rounded-xl p-10 text-center bg-[#F8FAFC]">
                    <p className="text-sm text-[#64748B] mb-4">
                      You have not saved any items to your wishlist yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('category')}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] rounded-lg cursor-pointer"
                    >
                      Explore Catalog
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {savedProducts.map((product) => (
                      <div
                        key={product.id}
                        className="border border-[#E2E8F0] rounded-xl overflow-hidden bg-white flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenProduct(product)}
                          className="aspect-[4/3] bg-[#F8FAFC] overflow-hidden cursor-pointer"
                        >
                          <ProductArtwork
                            image={product.image}
                            artworkId={product.artworkId}
                            alt={product.name}
                          />
                        </button>
                        <div className="p-4 flex flex-col flex-1">
                          <h4 className="font-display text-sm font-bold text-[#0F172A]">
                            {product.name}
                          </h4>
                          <p className="text-sm font-bold text-[#1E40AF] mt-1 tabular-nums">
                            {formatRupiah(product.price)}
                          </p>
                          <div className="mt-auto pt-3 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onAddToCart(product)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Add to Bag</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleWishlist(product.id)}
                              className="px-3 py-2 text-xs font-semibold text-[#64748B] border border-[#E2E8F0] rounded-lg hover:text-red-600 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'returns' && (
              <div className="border border-[#E2E8F0] rounded-xl p-6 sm:p-8 bg-[#F8FAFC] space-y-4">
                <h3 className="font-display text-xl font-bold text-[#0F172A]">
                  Returns &amp; Exchanges
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  All unworn Velora items with original cotton dust bags and tags are eligible for
                  complimentary pickup and instant exchange within 30 days of delivery.
                </p>
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 text-sm text-[#0F172A]">
                  No active return requests. Need sizing help on a recent order? Reach our concierge
                  team directly.
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                >
                  Contact Support Center
                </button>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="border border-[#E2E8F0] rounded-xl p-6 sm:p-8 bg-white max-w-xl space-y-5">
                <h3 className="font-display text-xl font-bold text-[#0F172A]">Account Settings</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProfile(editName.trim() || userName, editEmail.trim() || userEmail);
                      setProfileSaved(true);
                      window.setTimeout(() => setProfileSaved(false), 2000);
                    }}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                  >
                    Save Changes
                  </button>
                  {profileSaved && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF]">
                      <CheckCircle2 className="w-4 h-4" /> Profile updated
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
