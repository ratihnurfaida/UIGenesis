import {
  CalendarDays,
  Instagram,
  Mail,
  MapPin,
  Phone,
  UtensilsCrossed,
} from 'lucide-react';
import { PageRoute } from '../types';
import { BRAND_INFO, CHEFS, HERO_IMAGE } from '../data/restaurantData';
import { PhotoFrame } from '../components/PhotoFrame';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div>
      {/* 1. Bagian Tentang Kami dengan Foto Diam (Fixed Background) Saat Digulir */}
      <section className="w-full bg-[#FAF6F0] py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div
              role="img"
              aria-label={HERO_IMAGE.alt}
              style={{ backgroundImage: `url(${HERO_IMAGE.src})` }}
              className="w-full min-h-[380px] lg:min-h-[540px] bg-cover bg-center bg-no-repeat lg:bg-fixed shadow-sm"
            />
          </div>

          <div className="lg:col-span-6 space-y-5 lg:pl-4">
            <h1 className="font-script text-4xl sm:text-5xl text-[#B57647]">
              Tentang Kami
            </h1>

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
              {BRAND_INFO.nama} didirikan sejak 2016 di Kemang, Jakarta Selatan dengan keyakinan bahwa masakan Indonesia paling nikmat ketika diolah tanpa jalan pintas. Seluruh bumbu—serai, lengkuas, kunyit tua, kemiri, hingga cabai segar—diulek langsung setiap pagi di atas cobek batu.
            </p>
            <p className="text-base text-[#555555] leading-relaxed">
              Ruang pendopo kayu jati kami dirancang lapang dan hangat untuk menjamu makan siang rekan kerja, santap malam keluarga besar, maupun acara kebersamaan lainnya dengan hidangan halal bercita rasa otentik Nusantara.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="px-8 py-2.5 rounded-full bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] text-sm font-semibold transition-colors cursor-pointer"
              >
                Lihat Daftar Menu
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Kenali Koki Kami */}
      <section className="w-full bg-[#F2EAE0] border-t border-[#E6DDD2] py-16 px-4 sm:px-6">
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
                <div className="relative aspect-[3/4] bg-[#E5E5E5]">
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
    </div>
  );
}
