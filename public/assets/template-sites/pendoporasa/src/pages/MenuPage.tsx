import { useState } from 'react';
import { Search, ShoppingBag } from 'lucide-react';
import { MenuCategory, PageRoute } from '../types';
import { MENU_ITEMS, formatRupiah } from '../data/restaurantData';
import { PhotoFrame } from '../components/PhotoFrame';

interface MenuPageProps {
  cartCount: number;
  cartTotal: number;
  onNavigate: (page: PageRoute) => void;
}

const CATEGORIES: MenuCategory[] = [
  'Semua',
  'Hidangan Utama',
  'Sate & Bakaran',
  'Sup & Soto',
  'Minuman & Jajanan',
];

export function MenuPage({ cartCount, cartTotal, onNavigate }: MenuPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = MENU_ITEMS.filter((item) => {
    const matchCategory =
      selectedCategory === 'Semua' || item.kategori === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.nama.toLowerCase().includes(q) ||
      item.asalDaerah.toLowerCase().includes(q) ||
      item.deskripsi.toLowerCase().includes(q);
    return matchCategory && matchQuery;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="text-center space-y-3 border-b border-[#E6DDD2] pb-8">
        <h1 className="font-script text-4xl sm:text-5xl text-[#B57647]">
          Menu Masakan Nusantara
        </h1>
        <p className="text-base text-[#555555]">
          Semua harga tercantum dalam Rupiah. Pilih kategori atau cari hidangan khas daerah favorit Anda.
        </p>

        <div className="max-w-md mx-auto pt-3 relative">
          <Search className="w-4 h-4 text-[#777777] absolute left-4 top-[calc(50%+6px)] -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari rendang, sate, soto..."
            aria-label="Cari menu makanan"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-full text-[#222222] placeholder-[#777777] focus:outline-none focus:border-[#B57647]"
          />
        </div>
      </div>

      {/* Tab Kategori Interaktif */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-5 py-2 text-xs sm:text-sm font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#2B1E17] text-[#E0A97B]'
                  : 'bg-[#F2EAE0] text-[#382820] hover:bg-[#B57647] hover:text-[#1E140E]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {filteredItems.length === 0 ? (
        <div className="bg-[#F2EAE0] border border-[#E6DDD2] rounded-lg p-10 text-center space-y-3">
          <p className="font-brand text-2xl uppercase text-[#2B1E17]">
            Hidangan Tidak Ditemukan
          </p>
          <p className="text-sm text-[#555555]">
            Coba kata kunci lain atau tampilkan semua kategori menu Nusantara kami.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Semua');
              setSearchQuery('');
            }}
            className="px-6 py-2 rounded-full text-sm font-semibold bg-[#B57647] text-[#1E140E] cursor-pointer"
          >
            Tampilkan Semua Menu
          </button>
        </div>
      ) : (
        <section className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="rounded-md overflow-hidden shadow-xs flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-[#E6DDD2]">
                  <PhotoFrame
                    src={item.gambar || ''}
                    alt={item.altGambar || item.nama}
                    caption={item.nama}
                    className="w-full h-full"
                    imgClassName="hover:scale-[1.03] transition-transform duration-300"
                  />
                  <span className="absolute top-0 right-0 bg-[#B57647]/95 text-[#1E140E] text-sm font-bold px-3.5 py-1.5 tabular-nums">
                    {formatRupiah(item.harga)}
                  </span>
                  <div className="absolute bottom-0 inset-x-0 bg-[#B57647]/90 py-2.5 px-2 text-center">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-[#1E140E] truncate">
                      {item.nama}
                    </h2>
                  </div>
                </div>
                <div className="bg-[#382820] p-5 flex flex-col justify-start flex-1 gap-2 text-center">
                  <p className="text-xs font-semibold text-[#E0A97B]">
                    {item.asalDaerah} · {item.tingkatPedas}
                  </p>
                  <p className="text-xs text-[#E5DCD5] leading-relaxed">
                    {item.deskripsi}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {cartCount > 0 && (
        <div className="bg-[#2B1E17] text-white rounded-lg p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-[#B57647]" />
            <div>
              <p className="text-sm font-semibold tabular-nums">
                {cartCount} hidangan di keranjang pesanan Anda
              </p>
              <p className="text-xs text-[#D6CBC2] tabular-nums">
                Subtotal sementara: {formatRupiah(cartTotal)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pesan-online')}
            className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] transition-colors cursor-pointer whitespace-nowrap"
          >
            Lanjut ke Pesan Online
          </button>
        </div>
      )}
    </div>
  );
}
