import { useEffect, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { CartItem, MemberAccount, MenuItem, PageRoute } from './types';
import { ROUTE_TO_PATH, pathToRoute } from './data/restaurantData';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ReservationStrip } from './components/ReservationStrip';
import { HomePage, QuickReservationPrefill } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { MenuPage } from './pages/MenuPage';
import { OnlineOrderPage } from './pages/OnlineOrderPage';
import { ReservationPage } from './pages/ReservationPage';
import { ChefsPage, ContactPage, LoginPage, ReviewsPage } from './pages/ExtraPages';

const CART_STORAGE_KEY = 'pendopo_rasa_cart_v1';

export default function App() {
  const [activePage, setActivePage] = useState<PageRoute>(() =>
    pathToRoute(window.location.pathname)
  );
  const [reservationPrefill, setReservationPrefill] =
    useState<QuickReservationPrefill | null>(null);
  const [showTopBtn, setShowTopBtn] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [member, setMember] = useState<MemberAccount | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Abaikan jika penyimpanan penuh
    }
  }, [cart]);

  function handleMemberLogin(user: MemberAccount, token: string) {
    setMember(user);
    setAuthToken(token);
  }

  function handleMemberLogout() {
    if (authToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setMember(null);
    setAuthToken(null);
  }

  useEffect(() => {
    function handlePopState() {
      setActivePage(pathToRoute(window.location.pathname));
      window.scrollTo(0, 0);
    }
    function handleScroll() {
      setShowTopBtn(window.scrollY > 280);
    }
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  function navigateTo(page: PageRoute) {
    setActivePage(page);
    const targetPath = ROUTE_TO_PATH[page];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  function handleQuickReserve(prefill: QuickReservationPrefill) {
    setReservationPrefill(prefill);
    navigateTo('reservasi');
  }

  function addToCart(menu: MenuItem) {
    setCart((prev) => {
      const existing = prev.find((item) => item.menu.id === menu.id);
      if (existing) {
        return prev.map((item) =>
          item.menu.id === menu.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { menu, qty: 1 }];
    });
  }

  function updateQty(id: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.menu.id === id ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  function removeItem(id: string) {
    setCart((prev) => prev.filter((item) => item.menu.id !== id));
  }

  function clearCart() {
    setCart([]);
  }

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.menu.harga * item.qty, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#382820]">
      <Header
        activePage={activePage}
        cartCount={cartCount}
        memberName={member?.nama}
        onNavigate={navigateTo}
      />

      <main className="flex-1">
        {activePage !== 'reservasi' && (
          <ReservationStrip onQuickReserve={handleQuickReserve} />
        )}
        {activePage === 'beranda' && (
          <HomePage onNavigate={navigateTo} onAddToCart={addToCart} />
        )}
        {activePage === 'tentang' && <AboutPage onNavigate={navigateTo} />}
        {activePage === 'menu' && (
          <MenuPage
            cartCount={cartCount}
            cartTotal={cartTotal}
            onNavigate={navigateTo}
          />
        )}
        {activePage === 'pesan-online' && (
          <OnlineOrderPage
            cart={cart}
            onAddToCart={addToCart}
            onUpdateQty={updateQty}
            onRemoveItem={removeItem}
            onClearCart={clearCart}
            onNavigate={navigateTo}
          />
        )}
        {activePage === 'reservasi' && (
          <ReservationPage prefill={reservationPrefill} />
        )}
        {activePage === 'tim-koki' && <ChefsPage onNavigate={navigateTo} />}
        {activePage === 'ulasan' && <ReviewsPage />}
        {activePage === 'masuk' && (
          <LoginPage
            member={member}
            onLogin={handleMemberLogin}
            onLogout={handleMemberLogout}
            onNavigate={navigateTo}
          />
        )}
        {activePage === 'kontak' && <ContactPage />}
      </main>

      <Footer onNavigate={navigateTo} />

      {showTopBtn && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Kembali ke atas"
          className="fixed bottom-5 right-5 z-40 w-11 h-11 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] shadow-md flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
