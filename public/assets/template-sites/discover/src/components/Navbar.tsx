import React, { useState } from 'react';
import { ChevronDown, Menu, Phone, Search, X } from 'lucide-react';
import { PageRoute } from '../types';

interface NavbarProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onOpenSignIn: () => void;
  signedInName: string | null;
  onSignOut: () => void;
  onQuickSearch: (query: string) => void;
}

export const YourLogoMark: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
    <svg
      viewBox="0 0 28 28"
      className={`h-6 w-6 shrink-0 ${dark ? 'text-white/85' : 'text-[#9aa0a6]'}`}
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="12" fill="currentColor" opacity="0.28" />
      <path
        d="M5 10.5C8.5 8.5 19.5 8.5 23 10.5M4.5 17.5C8.5 19.5 19.5 19.5 23.5 17.5M14 2.5C17 6.5 17 21.5 14 25.5"
        fill="none"
        stroke={dark ? '#141f2e' : '#ffffff'}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
    <span
      className={`font-display text-xl font-medium tracking-tight ${
        dark ? 'text-white' : 'text-[#8f959e]'
      }`}
    >
      Your Logo
    </span>
  </span>
);

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  onOpenSignIn,
  signedInName,
  onSignOut,
  onQuickSearch,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const navItems: { label: string; route: PageRoute }[] = [
    { label: 'Beranda', route: 'home' },
    { label: 'Kursus', route: 'courses' },
    { label: 'Hubungi kami', route: 'contact' },
  ];

  const handleNav = (route: PageRoute) => {
    onNavigate(route);
    setMobileOpen(false);
    setUserMenuOpen(false);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickSearch(searchTerm.trim());
    setSearchOpen(false);
  };

  const displayName = signedInName || 'Nama Anda';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-6 px-6 py-3.5">
        {/* Left: Your Logo + Nav Links */}
        <div className="flex items-center gap-8">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0A58CA]"
            aria-label="Beranda"
          >
            <YourLogoMark />
          </button>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm"
          >
            {navItems.map((item) => {
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'font-semibold text-[#141f2e]'
                      : 'font-normal text-[#495057] hover:text-[#0A58CA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Search Icon, Phone, User Dropdown ("Nama Anda") */}
        <div className="hidden md:flex items-center gap-5 shrink-0">
          {searchOpen ? (
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari kursus..."
                autoFocus
                className="w-44 rounded-full border border-slate-300 bg-[#f0f2f5] px-3.5 py-1.5 text-xs text-[#212529] focus:border-[#0A58CA] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Tutup pencarian"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6c757d] hover:bg-[#f0f2f5]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Cari"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f0f2f5] text-[#212529] hover:bg-[#e2e6eb] transition-colors"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          <a
            href="tel:+15555555556"
            className="inline-flex items-center gap-2 text-sm text-[#495057] hover:text-[#0A58CA] transition-colors tabular-nums whitespace-nowrap shrink-0"
          >
            <Phone className="h-3.5 w-3.5 fill-current text-[#495057]" />
            <span>+1 555-555-5556</span>
          </a>

          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-expanded={userMenuOpen}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#212529] hover:bg-[#f0f2f5] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{displayName}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#6c757d]" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg z-50">
                <button
                  type="button"
                  onClick={() => handleNav('courses')}
                  className="block w-full px-4 py-2 text-left text-sm text-[#212529] hover:bg-[#f0f2f5]"
                >
                  Kursus Saya
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('privacy')}
                  className="block w-full px-4 py-2 text-left text-sm text-[#212529] hover:bg-[#f0f2f5]"
                >
                  Kebijakan Privasi
                </button>
                <div className="my-1 border-t border-slate-100" />
                {signedInName ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSignOut();
                      setUserMenuOpen(false);
                    }}
                    className="block w-full px-4 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Keluar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onOpenSignIn();
                    }}
                    className="block w-full px-4 py-2 text-left text-sm font-semibold text-[#0A58CA] hover:bg-[#eef3fb]"
                  >
                    Sign in
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#212529] hover:bg-[#f0f2f5]"
          aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                currentRoute === item.route
                  ? 'bg-[#eef3fb] font-semibold text-[#0A58CA]'
                  : 'text-[#212529] hover:bg-[#f0f2f5]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <span className="text-sm font-medium text-[#212529]">{displayName}</span>
            {signedInName ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setMobileOpen(false);
                }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium"
              >
                Keluar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSignIn();
                }}
                className="rounded-lg bg-[#0A58CA] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
