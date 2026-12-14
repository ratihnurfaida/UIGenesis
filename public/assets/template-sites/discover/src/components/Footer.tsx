import React from 'react';
import { Phone, Globe, Mail } from 'lucide-react';
import { PageRoute } from '../types';
import { YourLogoMark } from './Navbar';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const handleLink = (route: PageRoute) => {
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#1f2d42] bg-[#141f2e] text-white">
      <div className="mx-auto max-w-[1280px] px-6 py-14">
        <div className="mb-10 flex items-center justify-between border-b border-white/10 pb-8">
          <button
            type="button"
            onClick={() => handleLink('home')}
            className="focus-visible:outline-2 focus-visible:outline-[#6c9bdf]"
          >
            <YourLogoMark dark />
          </button>

          <a
            href="tel:+15555555556"
            className="inline-flex items-center gap-2 text-sm font-medium text-white/85 hover:text-[#dec9ab] transition-colors tabular-nums"
          >
            <Phone className="h-4 w-4 text-[#dec9ab]" />
            <span>+1 555-555-5556</span>
          </a>
        </div>

        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">
              Tentang kami
            </h3>
            <p className="text-sm leading-relaxed text-white/75">
              We are a team of passionate people whose goal is to improve everyone&apos;s
              life through disruptive products. We build great products to solve your
              business problems.
            </p>
            <p className="text-sm leading-relaxed text-white/75">
              Our products are designed for small to medium size companies willing to
              optimize their performance.
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">
              Navigasi
            </h3>
            <ul className="space-y-2 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => handleLink('home')}
                  className="hover:text-[#dec9ab] transition-colors text-left"
                >
                  Beranda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLink('home')}
                  className="hover:text-[#dec9ab] transition-colors text-left"
                >
                  Perusahaan kami
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLink('courses')}
                  className="hover:text-[#dec9ab] transition-colors text-left"
                >
                  Kursus
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLink('privacy')}
                  className="hover:text-[#dec9ab] transition-colors text-left"
                >
                  Kebijakan Privasi
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">
              Sumber Daya
            </h3>
            <ul className="space-y-2 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => handleLink('contact')}
                  className="hover:text-[#dec9ab] transition-colors text-left"
                >
                  Kontak Bantuan
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLink('contact')}
                  className="hover:text-[#dec9ab] transition-colors text-left"
                >
                  Bantuan
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLink('privacy')}
                  className="hover:text-[#dec9ab] transition-colors text-left"
                >
                  Syarat Layanan
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLink('privacy')}
                  className="hover:text-[#dec9ab] transition-colors text-left"
                >
                  Kebijakan Keamanan
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">
              Ikuti kami
            </h3>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleLink('contact')}
                aria-label="Website resmi"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 hover:border-[#dec9ab] hover:text-[#dec9ab] transition-colors"
              >
                <Globe className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleLink('contact')}
                aria-label="Email kami"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 hover:border-[#dec9ab] hover:text-[#dec9ab] transition-colors"
              >
                <Mail className="h-4 w-4" />
              </button>
              <a
                href="tel:+15555555556"
                aria-label="Telepon kami"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 hover:border-[#dec9ab] hover:text-[#dec9ab] transition-colors"
              >
                <Phone className="h-4 w-4" />
              </a>
            </div>
            <p className="pt-2 text-xs text-white/60">
              250 Executive Park Blvd, Suite 3400, San Francisco
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <span>Hak Cipta © {new Date().getFullYear()} Your Logo. Seluruh hak dilindungi.</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleLink('privacy')}
              className="hover:text-[#dec9ab] transition-colors"
            >
              Kebijakan Privasi
            </button>
            <button
              type="button"
              onClick={() => handleLink('contact')}
              className="hover:text-[#dec9ab] transition-colors"
            >
              Kontak
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
