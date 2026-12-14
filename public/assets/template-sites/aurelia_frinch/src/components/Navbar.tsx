import React, { useState } from 'react';
import { Menu, User, X } from 'lucide-react';

export type PageId = 'home' | 'about' | 'books' | 'events' | 'contact';

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  loggedInUser: string | null;
  onOpenLogin: () => void;
}

const NAV_LINKS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'books', label: 'Books' },
  { id: 'events', label: 'Events' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigate,
  loggedInUser,
  onOpenLogin,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="relative z-40 bg-[#181612] border-b border-[#FCF9CE]/15">
      <div className="max-w-[1380px] mx-auto px-6 h-[74px] flex items-center justify-between gap-6">
        {/* Left: Stylized Ship's Wheel / Compass Emblem */}
        <button
          type="button"
          aria-label="Aurelia Finch — Home"
          onClick={() => handleSelect('home')}
          className="inline-flex items-center gap-3 text-[#FCF9CE] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCF9CE] rounded-full"
        >
          <svg
            viewBox="0 0 48 48"
            className="w-10 h-10 text-[#FCF9CE]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="24" cy="24" r="14" />
            <circle cx="24" cy="24" r="6" />
            <circle cx="24" cy="24" r="2" fill="currentColor" />
            <line x1="24" y1="4" x2="24" y2="18" />
            <line x1="24" y1="30" x2="24" y2="44" />
            <line x1="4" y1="24" x2="18" y2="24" />
            <line x1="30" y1="24" x2="44" y2="24" />
            <line x1="9.8" y1="9.8" x2="19.7" y2="19.7" />
            <line x1="28.3" y1="28.3" x2="38.2" y2="38.2" />
            <line x1="38.2" y1="9.8" x2="28.3" y2="19.7" />
            <line x1="19.7" y1="28.3" x2="9.8" y2="38.2" />
          </svg>
        </button>

        {/* Center: Oval-bordered multi-page navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-3"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activePage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelect(link.id)}
                className={`px-5 py-1.5 min-h-[36px] inline-flex items-center justify-center rounded-full border text-[15px] font-serif tracking-wide transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCF9CE] ${
                  isActive
                    ? 'border-[#FCF9CE] text-[#FCF9CE] underline underline-offset-4 decoration-[#FCF9CE]/85'
                    : 'border-[#FCF9CE]/55 text-[#FCF9CE]/90 hover:border-[#FCF9CE] hover:text-[#FCF9CE]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Avatar circle + Log In */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenLogin}
            className="hidden md:inline-flex items-center gap-2.5 py-2 px-2 text-[#FCF9CE] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCF9CE] rounded-md"
          >
            <span className="w-7 h-7 rounded-full bg-[#FCF9CE] text-[#181612] inline-flex items-center justify-center">
              <User className="w-4 h-4 fill-[#181612]" strokeWidth={1.75} />
            </span>
            <span className="font-serif text-[15px] tracking-wide">
              {loggedInUser ? loggedInUser : 'Log In'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#FCF9CE] rounded-md hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCF9CE]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#FCF9CE]/15 bg-[#181612] px-6 py-5 space-y-3">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => {
              const isActive = activePage === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleSelect(link.id)}
                  className={`py-2.5 px-4 rounded-full border text-base font-serif text-center transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#FCF9CE] text-[#FCF9CE] underline underline-offset-4'
                      : 'border-[#FCF9CE]/40 text-[#FCF9CE]/85'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>
          <div className="pt-3 border-t border-[#FCF9CE]/15">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenLogin();
              }}
              className="w-full py-2.5 px-5 rounded-full bg-[#FCF9CE] text-[#181612] font-serif text-base font-medium cursor-pointer"
            >
              {loggedInUser ? `Signed in: ${loggedInUser}` : 'Log In'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
