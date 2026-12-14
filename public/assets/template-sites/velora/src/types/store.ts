export type PageRoute =
  | 'home'
  | 'about'
  | 'category'
  | 'product-details'
  | 'cart'
  | 'checkout'
  | 'account'
  | 'contact';

export type AccountTab = 'orders' | 'favorites' | 'returns' | 'settings';

export type ProductCategory =
  | 'All'
  | 'Apparel'
  | 'Leather Goods'
  | 'Footwear & Watches'
  | 'Home & Living';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export interface ProductVariantColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Exclude<ProductCategory, 'All'>;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  tag?: 'Best Seller' | 'Trending Now' | 'Just Launched' | 'Limited Run';
  image?: string;
  artworkId?: 'knit-polo' | 'brass-tray' | 'botanical-scent';
  description: string;
  material: string;
  colors: ProductVariantColor[];
  sizes: string[];
  inStock: boolean;
  sku: string;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  category: string;
  price: number;
  image?: string;
  artworkId?: Product['artworkId'];
  selectedColor: string;
  selectedSize: string;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  date: string;
  status: 'Processing' | 'Shipped' | 'Delivered';
  total: number;
  itemCount: number;
  paymentMethod: string;
  address: string;
  items: Array<{
    name: string;
    image?: string;
    artworkId?: Product['artworkId'];
    qty: number;
    price: number;
  }>;
}

export interface Testimonial {
  id: string;
  author: string;
  role: string;
  location: string;
  purchasedItem: string;
  quote: string;
  rating: number;
}
