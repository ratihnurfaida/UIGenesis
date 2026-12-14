import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PageRoute } from '../types';
import { BRAND_INFO, ROUTE_TO_PATH } from '../data/restaurantData';

interface HeaderProps {
  activePage: PageRoute;
  cartCount: number;
  memberName?: string;
  onNavigate: (page: PageRoute) => void;
}

export function Header({ activePage, cartCount, memberName, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  function go(page: PageRoute, e?: React.MouseEvent) {
    if (e) e.preventDefault();
    setMobileOpen(false);
    onNavigate(page);
  }

  const navTabClass = (isActive: boolean) =>
    `px-5 py-3.5 text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
      isActive
        ? 'bg-[#2B1E17] text-[#E0A97B]'
        : 'text-[#1E140E] hover:bg-[#2B1E17] hover:text-[#E0A97B]'
    }`;

  const accountLabel = memberName ? `Akun (${memberName})` : 'Daftar / Masuk';

  return (
    <>
      {/* Bagian Atas: Logo Brand Terpusat */}
      <header className="w-full bg-[#FAF6F0]">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col items-center justify-center relative">
          <a
            href={ROUTE_TO_PATH.beranda}
            onClick={(e) => go('beranda', e)}
            className="text-center group focus:outline-none"
          >
            <span className="block font-brand text-4xl sm:text-[42px] font-bold tracking-[0.06em] uppercase text-[#B57647] leading-none">
              {BRAND_INFO.nama}
            </span>
            <span className="mt-2 flex items-center justify-center gap-3">
              <span className="flex flex-col gap-[3px] w-10 sm:w-12" aria-hidden="true">
                <span className="block h-[2px] bg-[#B57647]" />
                <span className="block h-[2px] bg-[#B57647]" />
              </span>
              <span className="font-brand text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase text-[#B57647] whitespace-nowrap">
                MASAKAN &amp; MINUMAN
              </span>
              <span className="flex flex-col gap-[3px] w-10 sm:w-12" aria-hidden="true">
                <span className="block h-[2px] bg-[#B57647]" />
                <span className="block h-[2px] bg-[#B57647]" />
              </span>
            </span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="md:hidden absolute right-4 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#B57647] text-[#2B1E17] hover:bg-[#F2EAE0] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Bilah Navigasi Cokelat Kayu Manis Lengket (Sticky) */}
      <nav
        className="sticky top-0 z-40 w-full bg-[#B57647] border-t border-b border-[#9E6439]"
        aria-label="Navigasi Utama"
      >
        <div className="max-w-6xl mx-auto px-4 hidden md:flex items-center justify-center">
          <a
            href={ROUTE_TO_PATH.beranda}
            onClick={(e) => go('beranda', e)}
            className={navTabClass(activePage === 'beranda')}
          >
            Beranda
          </a>
          <a
            href={ROUTE_TO_PATH.tentang}
            onClick={(e) => go('tentang', e)}
            className={navTabClass(activePage === 'tentang')}
          >
            Tentang Kami
          </a>
          <a
            href={ROUTE_TO_PATH.menu}
            onClick={(e) => go('menu', e)}
            className={navTabClass(activePage === 'menu')}
          >
            Menu
          </a>
          <a
            href={ROUTE_TO_PATH['pesan-online']}
            onClick={(e) => go('pesan-online', e)}
            className={navTabClass(activePage === 'pesan-online')}
          >
            Pesan Online{cartCount > 0 ? ` (${cartCount})` : ''}
          </a>
          <a
            href={ROUTE_TO_PATH.masuk}
            onClick={(e) => go('masuk', e)}
            className={navTabClass(activePage === 'masuk')}
          >
            {accountLabel}
          </a>
          <a
            href={ROUTE_TO_PATH.kontak}
            onClick={(e) => go('kontak', e)}
            className={navTabClass(activePage === 'kontak')}
          >
            Kontak
          </a>
        </div>

        {/* Menu Mobile */}
        {mobileOpen && (
          <div className="md:hidden bg-[#2B1E17] px-4 py-3 space-y-1">
            {(
              [
                ['beranda', 'Beranda'],
                ['tentang', 'Tentang Kami'],
                ['menu', 'Menu'],
                ['pesan-online', `Pesan Online${cartCount > 0 ? ` (${cartCount})` : ''}`],
                ['reservasi', 'Reservasi Meja'],
                ['tim-koki', 'Tim Koki Nusantara'],
                ['ulasan', 'Ulasan Pencinta Kuliner'],
                ['masuk', accountLabel],
                ['kontak', 'Kontak'],
              ] as Array<[PageRoute, string]>
            ).map(([page, label]) => (
              <a
                key={page}
                href={ROUTE_TO_PATH[page]}
                onClick={(e) => go(page, e)}
                className={`block px-3 py-2.5 rounded text-sm font-medium ${
                  activePage === page
                    ? 'bg-[#B57647] text-[#1E140E] font-semibold'
                    : 'text-[#F5F5F5] hover:bg-[#382820]'
                }`}
              >
                {label}
              </a>
            ))}
          </div>
        )}
      </nav>
    </>
  );
}
