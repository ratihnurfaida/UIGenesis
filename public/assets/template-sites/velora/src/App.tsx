import { useEffect, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AccountPage } from './components/AccountPage';
import { AuthModal } from './components/AuthModal';
import { CartPage } from './components/CartPage';
import { CategoryPage } from './components/CategoryPage';
import { CheckoutPage } from './components/CheckoutPage';
import { ContactPage } from './components/ContactPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { ProductDetailsPage } from './components/ProductDetailsPage';
import { INITIAL_CART_ITEMS, INITIAL_ORDERS, PRODUCTS } from './data/catalog';
import {
  AccountTab,
  CartItem,
  OrderRecord,
  PageRoute,
  Product,
  ProductCategory,
  SortOption,
} from './types/store';

const CART_STORAGE_KEY = 'velora_cart_idr_v1';
const WISHLIST_STORAGE_KEY = 'velora_wishlist_idr_v1';
const ORDERS_STORAGE_KEY = 'velora_orders_idr_v1';

const PATH_TO_PAGE: Record<string, PageRoute> = {
  '/': 'home',
  '/about': 'about',
  '/category': 'category',
  '/product-details': 'product-details',
  '/cart': 'cart',
  '/checkout': 'checkout',
  '/account': 'account',
  '/contact': 'contact',
};

const PAGE_TO_PATH: Record<PageRoute, string> = {
  home: '/',
  about: '/about',
  category: '/category',
  'product-details': '/product-details',
  cart: '/cart',
  checkout: '/checkout',
  account: '/account',
  contact: '/contact',
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(() => {
    if (typeof window !== 'undefined') {
      return PATH_TO_PAGE[window.location.pathname] ?? 'home';
    }
    return 'home';
  });

  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [maxPrice, setMaxPrice] = useState(2500000);
  const [selectedProduct, setSelectedProduct] = useState<Product>(PRODUCTS[0]);
  const [accountTab, setAccountTab] = useState<AccountTab>('orders');
  const [promoCode, setPromoCode] = useState<string | null>(null);

  const [isSignedIn, setIsSignedIn] = useState(true);
  const [userName, setUserName] = useState('Elena Mitchell');
  const [userEmail, setUserEmail] = useState('elena.mitchell@example.com');
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : INITIAL_CART_ITEMS;
    } catch {
      return INITIAL_CART_ITEMS;
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : ['vl-cognac-tote', 'vl-emerald-watch', 'vl-linen-blazer', 'vl-ceramic-lamp'];
    } catch {
      return ['vl-cognac-tote', 'vl-emerald-watch', 'vl-linen-blazer', 'vl-ceramic-lamp'];
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as OrderRecord[]) : INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  useEffect(() => {
    const handlePop = () => {
      setCurrentPage(PATH_TO_PAGE[window.location.pathname] ?? 'home');
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  const navigateTo = (page: PageRoute) => {
    setCurrentPage(page);
    const nextPath = PAGE_TO_PATH[page];
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleNavigateCategory = (category: ProductCategory) => {
    setSelectedCategory(category);
    navigateTo('category');
  };

  const handleNavigateAccount = (tab: AccountTab) => {
    setAccountTab(tab);
    navigateTo('account');
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    navigateTo('product-details');
  };

  const handleSearchSubmit = (query: string) => {
    setSearchQuery(query);
    setSelectedCategory('All');
    navigateTo('category');
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  };

  const handleAddToCart = (
    product: Product,
    color = product.colors[0]?.name ?? 'Default',
    size = product.sizes[0] ?? 'Standard',
    quantity = 1,
  ) => {
    const key = `${product.id}__${color}__${size}`;
    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item,
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          image: product.image,
          artworkId: product.artworkId,
          selectedColor: color,
          selectedSize: size,
          quantity,
        },
      ];
    });
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handlePlaceOrder = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setCartItems([]);
    setPromoCode(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <Header
        currentPage={currentPage}
        cartItems={cartItems}
        wishlistCount={wishlistIds.length}
        searchQuery={searchQuery}
        isSignedIn={isSignedIn}
        userName={userName}
        onNavigate={navigateTo}
        onNavigateCategory={handleNavigateCategory}
        onNavigateAccount={handleNavigateAccount}
        onOpenAuthModal={(mode) => setAuthModalMode(mode)}
        onSearchSubmit={handleSearchSubmit}
        onRemoveCartItem={handleRemoveCartItem}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            wishlistIds={wishlistIds}
            onNavigate={navigateTo}
            onNavigateCategory={handleNavigateCategory}
            onOpenProduct={handleOpenProduct}
            onAddToCart={(product) => handleAddToCart(product)}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {currentPage === 'about' && <AboutPage onNavigate={navigateTo} />}

        {currentPage === 'category' && (
          <CategoryPage
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            sortBy={sortBy}
            maxPrice={maxPrice}
            wishlistIds={wishlistIds}
            onNavigate={navigateTo}
            onCategoryChange={setSelectedCategory}
            onSearchChange={setSearchQuery}
            onSortChange={setSortBy}
            onMaxPriceChange={setMaxPrice}
            onOpenProduct={handleOpenProduct}
            onAddToCart={(product) => handleAddToCart(product)}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {currentPage === 'product-details' && (
          <ProductDetailsPage
            product={selectedProduct}
            isWishlisted={wishlistIds.includes(selectedProduct.id)}
            onNavigate={navigateTo}
            onSelectProduct={setSelectedProduct}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
          />
        )}

        {currentPage === 'cart' && (
          <CartPage
            items={cartItems}
            promoCode={promoCode}
            onApplyPromo={setPromoCode}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveCartItem}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'checkout' && (
          <CheckoutPage
            items={cartItems}
            promoCode={promoCode}
            onPlaceOrder={handlePlaceOrder}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'account' && (
          <AccountPage
            activeTab={accountTab}
            orders={orders}
            wishlistIds={wishlistIds}
            userName={userName}
            userEmail={userEmail}
            onTabChange={setAccountTab}
            onNavigate={navigateTo}
            onOpenProduct={handleOpenProduct}
            onAddToCart={(product) => handleAddToCart(product)}
            onToggleWishlist={handleToggleWishlist}
            onUpdateProfile={(name, email) => {
              setUserName(name);
              setUserEmail(email);
            }}
          />
        )}

        {currentPage === 'contact' && <ContactPage onNavigate={navigateTo} />}
      </main>

      <Footer onNavigate={navigateTo} onNavigateCategory={handleNavigateCategory} />

      <AuthModal
        mode={authModalMode}
        onClose={() => setAuthModalMode(null)}
        onSuccess={(name, email) => {
          setIsSignedIn(true);
          setUserName(name);
          setUserEmail(email);
          handleNavigateAccount('orders');
        }}
      />
    </div>
  );
}
