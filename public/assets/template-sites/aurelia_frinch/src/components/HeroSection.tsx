import React from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { AUTHOR_PROFILE, BookItem } from '../data/literaryData';
import { PageId } from './Navbar';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  featuredBook: BookItem;
  onReadExcerpt: (book: BookItem) => void;
  onNavigate: (page: PageId) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  featuredBook,
  onReadExcerpt,
  onNavigate,
}) => {
  return (
    <section
      id="home"
      className="bg-[#56532A] text-[#FCF9CE] overflow-x-clip flex-1"
    >
      <div className="max-w-[1380px] mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Left Typography Column */}
          <div className="lg:col-span-6 flex flex-col justify-center py-2 lg:py-4">
            <p className="font-serif text-lg sm:text-xl text-[#FCF9CE]/90 mb-4">
              {AUTHOR_PROFILE.tagline}
              <span className="mx-2.5 text-[#FCF9CE]/60" aria-hidden="true">
                ·
              </span>
              New Novel {featuredBook.year}
            </p>

            <h1
              className="font-serif font-normal text-[#FCF9CE] leading-[1.06] tracking-[-0.02em] mb-6"
              style={{
                fontSize: 'clamp(2.5rem, 4.4vw, 4.1rem)',
                textWrap: 'balance',
              }}
            >
              {AUTHOR_PROFILE.heroHeadline}
            </h1>

            <p className="font-serif text-lg sm:text-xl leading-relaxed text-[#FCF9CE]/85 max-w-[50ch] mb-9">
              {AUTHOR_PROFILE.heroSubcopy}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('books')}
                className="inline-flex items-center gap-2.5 px-7 py-3 min-h-[46px] font-serif text-base font-medium bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Explore Books
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => onReadExcerpt(featuredBook)}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] font-serif text-base text-[#FCF9CE] border border-[#FCF9CE]/65 rounded-full hover:border-[#FCF9CE] hover:bg-white/5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCF9CE]"
              >
                <BookOpen className="w-4 h-4" strokeWidth={1.75} />
                Read Chapter One
              </button>
            </div>
          </div>

          {/* Right Atmospheric Visual Column */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full rounded-2xl overflow-hidden border border-[#FCF9CE]/25 bg-[#181612] min-h-[340px] lg:min-h-[460px]">
              <ResilientImage
                src={AUTHOR_PROFILE.heroImage}
                alt="Sunlit writer's desk with open hardcover novel, sheer linen curtains, and ceramic teacup"
                fallbackTitle="Aurelia Finch Studio"
                className="w-full h-full object-cover lg:h-full"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#181612]/80 via-[#181612]/15 to-transparent pointer-events-none"
                aria-hidden="true"
              />
              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 flex items-end justify-between gap-4">
                <div>
                  <p className="font-serif text-sm tracking-wide text-[#FCF9CE]/85 mb-1">
                    Featured Release · {featuredBook.publisher}
                  </p>
                  <p className="font-serif text-3xl sm:text-4xl italic text-[#FCF9CE]">
                    {featuredBook.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onReadExcerpt(featuredBook)}
                  className="px-5 py-2.5 min-h-[40px] font-serif text-sm font-medium bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Preview Book
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Acclaim Strip */}
        <div className="mt-14 pt-8 border-t border-[#FCF9CE]/25 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 font-serif">
          <div>
            <p className="text-sm text-[#FCF9CE]/70 mb-1">Latest Novel</p>
            <p className="text-2xl text-[#FCF9CE]">Silent Chronicles</p>
          </div>
          <div>
            <p className="text-sm text-[#FCF9CE]/70 mb-1">Critical Distinction</p>
            <p className="text-2xl text-[#FCF9CE]">Folio Prize Shortlist</p>
          </div>
          <div>
            <p className="text-sm text-[#FCF9CE]/70 mb-1">Translations</p>
            <p className="text-2xl text-[#FCF9CE] tabular-nums">
              14 Editions Worldwide
            </p>
          </div>
          <div>
            <p className="text-sm text-[#FCF9CE]/70 mb-1">Autumn Tour 2026</p>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="text-2xl text-[#FCF9CE] underline underline-offset-4 decoration-[#FCF9CE]/50 hover:decoration-[#FCF9CE] text-left cursor-pointer"
            >
              Edinburgh, Boston & Online
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
