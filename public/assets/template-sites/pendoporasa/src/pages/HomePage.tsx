import { useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Instagram,
  Mail,
  MapPin,
  Phone,
  UtensilsCrossed,
} from 'lucide-react';
import { MenuItem, PageRoute } from '../types';
import {
  ABOUT_IMAGE,
  BRAND_INFO,
  CHEFS,
  HERO_IMAGE,
  MENU_ITEMS,
  TESTIMONIALS,
  formatRupiah,
} from '../data/restaurantData';
import { PhotoFrame } from '../components/PhotoFrame';

export interface QuickReservationPrefill {
  tanggal: string;
  jam: string;
  jumlahTamu: number;
}

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  onAddToCart: (item: MenuItem) => void;
}

export function HomePage({ onNavigate, onAddToCart }: HomePageProps) {
  const [reviewIndex, setReviewIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartX = useRef<number | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  const featuredMenu = MENU_ITEMS.filter((item) => item.unggulan && item.gambar);

  function handleQuickOrder(item: MenuItem) {
    onAddToCart(item);
    setAddedId(item.id);
    setTimeout(() => setAddedId(null), 1500);
  }

  function handlePointerDown(e: React.PointerEvent) {
    dragStartX.current = e.clientX;
    setIsDragging(true);
    setDragOffset(0);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!isDragging || dragStartX.current === null) return;
    setDragOffset(e.clientX - dragStartX.current);
  }

  function finishDrag() {
    if (!isDragging) return;
    const threshold = 50;
    if (dragOffset < -threshold) {
      setReviewIndex((i) => (i + 1) % TESTIMONIALS.length);
    } else if (dragOffset > threshold) {
      setReviewIndex((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
    }
    setIsDragging(false);
    setDragOffset(0);
    dragStartX.current = null;
  }

  return (
    <div>
      {/* 1. Bagian Selamat Datang Terpusat */}
      <section className="w-full bg-[#FAF6F0] py-14 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <h1 className="font-script text-4xl sm:text-5xl text-[#B57647] leading-tight">
            Selamat Datang di {BRAND_INFO.nama}
          </h1>
          <p className="text-base text-[#555555] leading-relaxed max-w-3xl mx-auto">
            Nikmati kelezatan hidangan warisan Nusantara yang dimasak hangat setiap hari menggunakan rempah pilihan dari Sumatera, Jawa, Madura, hingga Betawi. Suasana pendopo yang lapang dan pelayanan ramah siap menemani santap siang maupun makan malam keluarga Anda di Kemang, Jakarta Selatan.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate('reservasi')}
              className="px-9 py-2.5 rounded-full bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] text-sm font-semibold transition-colors cursor-pointer"
            >
              Pesan Meja
            </button>
          </div>
        </div>
      </section>

      {/* 2. Tentang Kami (Foto Kiri Tetap / Fixed Saat Halaman Digulir) */}
      <section className="w-full bg-[#F2EAE0] border-y border-[#E6DDD2] py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div
              role="img"
              aria-label={HERO_IMAGE.alt}
              style={{ backgroundImage: `url(${HERO_IMAGE.src})` }}
              className="w-full min-h-[380px] lg:min-h-[520px] bg-cover bg-center bg-no-repeat lg:bg-fixed shadow-sm"
            />
          </div>

          <div className="lg:col-span-6 space-y-5 lg:pl-4">
            <h2 className="font-script text-4xl sm:text-5xl text-[#B57647]">
              Tentang Kami
            </h2>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('kontak')}
                aria-label="Lokasi kami"
                title="Lokasi Kami"
                className="w-10 h-10 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors cursor-pointer"
              >
                <MapPin className="w-4 h-4" />
              </button>
              <a
                href={`tel:${BRAND_INFO.telepon.replace(/[^+\d]/g, '')}`}
                aria-label="Telepon kami"
                title={BRAND_INFO.telepon}
                className="w-10 h-10 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors"
              >
                <Phone className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${BRAND_INFO.email}`}
                aria-label="Email kami"
                title={BRAND_INFO.email}
                className="w-10 h-10 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('ulasan')}
                aria-label="Ulasan tamu"
                title="Ulasan Tamu"
                className="w-10 h-10 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Instagram className="w-4 h-4" />
              </button>
            </div>

            <p className="text-base text-[#555555] leading-relaxed">
              Berdiri sejak 2016 di Jakarta Selatan, {BRAND_INFO.nama} lahir untuk menjaga keaslian resep masakan daerah Nusantara. Seluruh rempah—mulai dari serai, lengkuas, kunyit tua, kemiri, hingga cabai segar—diulek langsung setiap pagi di atas cobek batu vulkanik.
            </p>
            <p className="text-base text-[#555555] leading-relaxed">
              Dengan arsitektur pendopo kayu jati yang hangat dan pelayanan ramah khas Indonesia, kami menjamin sajian halal yang autentik untuk makan siang rekan kerja maupun jamuan malam keluarga.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('tentang')}
                className="px-8 py-2.5 rounded-full bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] text-sm font-semibold transition-colors cursor-pointer"
              >
                Pelajari Selengkapnya
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Menu Masakan Nusantara */}
      <section className="w-full bg-[#FAF6F0] py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center">
            <h2 className="font-script text-4xl sm:text-5xl text-[#B57647]">
              Menu Masakan Nusantara
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredMenu.map((item) => {
              const justAdded = addedId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-md overflow-hidden shadow-xs flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#E6DDD2]">
                    <PhotoFrame
                      src={item.gambar!}
                      alt={item.altGambar || item.nama}
                      caption={item.nama}
                      className="w-full h-full"
                      imgClassName="hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span className="absolute top-0 right-0 bg-[#B57647]/95 text-[#1E140E] text-sm font-bold px-3.5 py-1.5 tabular-nums">
                      {formatRupiah(item.harga)}
                    </span>
                    <div className="absolute bottom-0 inset-x-0 bg-[#B57647]/90 py-2.5 px-2 text-center">
                      <h3 className="text-sm font-semibold uppercase tracking-wide text-[#1E140E] truncate">
                        {item.nama}
                      </h3>
                    </div>
                  </div>

                  <div className="bg-[#382820] p-5 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => handleQuickOrder(item)}
                      className={`px-7 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                        justAdded
                          ? 'bg-[#FAF6F0] text-[#2B1E17]'
                          : 'bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E]'
                      }`}
                    >
                      {justAdded ? 'Ditambahkan' : 'Masukkan Keranjang'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="px-8 py-2.5 rounded-full bg-[#382820] hover:bg-[#2B1E17] text-[#E0A97B] text-sm font-semibold transition-colors cursor-pointer"
            >
              Lihat Semua {MENU_ITEMS.length} Menu Nusantara
            </button>
          </div>
        </div>
      </section>

      {/* 4. Kenali Koki Kami */}
      <section className="w-full bg-[#F2EAE0] border-y border-[#E6DDD2] py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center">
            <h2 className="font-script text-4xl sm:text-5xl text-[#B57647]">
              Kenali Koki Kami
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CHEFS.map((chef) => (
              <article
                key={chef.id}
                className="rounded-md overflow-hidden shadow-xs flex flex-col"
              >
                <div className="relative aspect-[3/4] bg-[#E6DDD2]">
                  <PhotoFrame
                    src={chef.foto}
                    alt={chef.altFoto}
                    caption={chef.nama}
                    className="w-full h-full"
                    imgClassName="object-top hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div className="absolute bottom-0 inset-x-0 bg-[#B57647]/90 py-2.5 px-2 text-center">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-[#1E140E] truncate">
                      {chef.nama}
                    </h3>
                  </div>
                </div>

                <div className="bg-[#382820] py-5 px-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('tim-koki')}
                    aria-label={`Profil ${chef.nama}`}
                    title={`Profil ${chef.nama}`}
                    className="w-9 h-9 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <UtensilsCrossed className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('menu')}
                    aria-label={`Menu spesial ${chef.nama}`}
                    title="Lihat Menu"
                    className="w-9 h-9 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Instagram className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('reservasi')}
                    aria-label="Reservasi meja"
                    title="Reservasi Meja"
                    className="w-9 h-9 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <CalendarDays className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Kata Pencinta Kuliner (Slider Geser) */}
      <section className="relative w-full overflow-hidden py-16 px-4 sm:px-6 bg-[#FAF6F0]">
        <div
          aria-hidden="true"
          style={{ backgroundImage: `url(${ABOUT_IMAGE.src})` }}
          className="absolute inset-0 bg-cover bg-center opacity-15 pointer-events-none"
        />

        <div className="relative max-w-4xl mx-auto space-y-8">
          <div className="text-center">
            <h2 className="font-script text-4xl sm:text-5xl text-[#B57647]">
              Kata Pencinta Kuliner
            </h2>
          </div>

          <div
            className="overflow-hidden rounded-md shadow-md cursor-grab active:cursor-grabbing select-none touch-pan-y"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onPointerLeave={finishDrag}
          >
            <div
              className="flex transition-transform duration-300 ease-out"
              style={{
                transform: `translateX(calc(-${reviewIndex * 100}% + ${dragOffset}px))`,
              }}
            >
              {TESTIMONIALS.map((item) => (
                <div
                  key={item.id}
                  className="w-full shrink-0 grid grid-cols-1 md:grid-cols-12 bg-[#382820]"
                >
                  <div className="md:col-span-5 aspect-[4/3] md:aspect-auto md:min-h-[300px]">
                    <PhotoFrame
                      src={item.foto}
                      alt={item.altFoto}
                      caption={item.nama}
                      className="w-full h-full"
                      imgClassName="pointer-events-none"
                    />
                  </div>

                  <div className="md:col-span-7 bg-[#382820] p-8 sm:p-10 flex flex-col justify-center text-left space-y-3">
                    <div>
                      <h3 className="text-xl font-semibold text-[#E0A97B]">
                        {item.nama}
                      </h3>
                      <p className="text-sm font-semibold text-white">
                        {item.status} · {item.kota}
                      </p>
                    </div>
                    <p className="text-sm sm:text-base italic text-[#EAEAEA] leading-relaxed">
                      <span className="text-[#E0A97B] font-serif text-xl mr-1 not-italic">
                        “
                      </span>
                      {item.komentar}
                      <span className="text-[#E0A97B] font-serif text-xl ml-1 not-italic">
                        ”
                      </span>
                    </p>
                    <p className="text-xs text-[#E0A97B]/90 pt-1">
                      Favorit: {item.hidanganFavorit}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() =>
                setReviewIndex((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
              }
              aria-label="Ulasan sebelumnya"
              className="p-2 rounded-full bg-[#FFFDF9]/90 hover:bg-[#FFFDF9] text-[#2B1E17] border border-[#D8CEC2] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5">
              {TESTIMONIALS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setReviewIndex(idx)}
                  aria-label={`Lihat ulasan ${idx + 1}`}
                  className={`w-3 h-3 rounded-full transition-colors cursor-pointer ${
                    idx === reviewIndex ? 'bg-[#2B1E17]' : 'bg-[#B57647]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setReviewIndex((i) => (i + 1) % TESTIMONIALS.length)}
              aria-label="Ulasan berikutnya"
              className="p-2 rounded-full bg-[#FFFDF9]/90 hover:bg-[#FFFDF9] text-[#2B1E17] border border-[#D8CEC2] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
