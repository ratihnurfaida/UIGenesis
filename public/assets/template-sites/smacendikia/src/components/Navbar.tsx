import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_ITEMS } from '../data/schoolData';
import type { PageRoute } from '../data/schoolData';

interface NavbarProps {
  currentPath: PageRoute;
  onNavigate: (path: PageRoute) => void;
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (path: PageRoute) => {
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-t-4 border-t-[#FACC15] bg-[#3B0764] text-[#FFFFFF] shadow-sm">
      <div className="mx-auto max-w-[1200px] px-6 py-4 md:py-5">
        {/* Top Row: Centered Brand Name */}
        <div className="flex items-center justify-between md:justify-center">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/');
            }}
            className="font-serif-display text-2xl sm:text-3xl font-semibold tracking-normal text-[#FFFFFF] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FDE047]"
          >
            SMA Cendekia Nusantara
          </a>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#E9D5FF]/30 bg-[#581C87] text-[#FFFFFF] hover:bg-[#6B21A8] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Centered Navigation Links Row */}
        <nav
          aria-label="Navigasi utama"
          className="mt-4 hidden md:flex items-center justify-center gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentPath === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.path);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`pb-1 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FDE047] ${
                  isActive
                    ? 'border-[#FACC15] text-[#FEF08A]'
                    : 'border-transparent text-[#E9D5FF] hover:border-[#FDE047]/70 hover:text-[#FFFFFF]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E9D5FF]/20 bg-[#2E1049] px-6 py-4 md:hidden">
          <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.path);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center justify-between border-b border-[#E9D5FF]/15 px-2 text-base font-medium last:border-b-0 ${
                    isActive ? 'text-[#FACC15]' : 'text-[#F3E8FF] hover:text-[#FFFFFF]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs text-[#FACC15]">Aktif</span>}
                </a>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
