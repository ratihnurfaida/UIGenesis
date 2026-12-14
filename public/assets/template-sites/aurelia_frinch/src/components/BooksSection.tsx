import React, { useState } from 'react';
import { BookOpen, ArrowUpRight } from 'lucide-react';
import { BookCategory, BookItem, BOOKS_CATALOG } from '../data/literaryData';
import { ResilientImage } from './ResilientImage';

interface BooksSectionProps {
  onSelectBook: (book: BookItem, initialTab?: 'overview' | 'excerpt') => void;
}

const CATEGORIES: BookCategory[] = ['All', 'Novels', 'Poetry', 'Short Fiction'];

export const BooksSection: React.FC<BooksSectionProps> = ({ onSelectBook }) => {
  const [activeCategory, setActiveCategory] = useState<BookCategory>('All');

  const filteredBooks =
    activeCategory === 'All'
      ? BOOKS_CATALOG
      : BOOKS_CATALOG.filter((b) => b.category === activeCategory);

  return (
    <section
      id="books"
      className="py-20 lg:py-24 bg-[#F3EEBE] text-[#181612] border-b border-[#181612]/12"
    >
      <div className="max-w-[1380px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="font-serif text-lg text-[#56532A] mb-2">
              Published Works
            </p>
            <h2
              className="font-serif font-normal text-4xl sm:text-5xl text-[#181612] leading-[1.08] tracking-[-0.02em]"
              style={{ textWrap: 'balance' }}
            >
              Novels, Collected Verse & Monographs
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter books by category"
            className="inline-flex items-center gap-2 flex-wrap"
          >
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`px-5 py-2 min-h-[40px] font-serif text-sm rounded-full border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#181612] ${
                    isActive
                      ? 'bg-[#181612] text-[#FCF9CE] border-[#181612]'
                      : 'border-[#181612]/35 text-[#181612] hover:border-[#181612]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {filteredBooks.map((book) => (
            <article
              key={book.id}
              className="group flex flex-col justify-between bg-[#FCF9CE] rounded-2xl border border-[#181612]/15 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div>
                <button
                  type="button"
                  onClick={() => onSelectBook(book, 'overview')}
                  className="block w-full aspect-[3/4] overflow-hidden bg-[#56532A]/15 relative text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#181612]"
                  aria-label={`View details for ${book.title}`}
                >
                  {book.coverImage ? (
                    <ResilientImage
                      src={book.coverImage}
                      alt={`Hardcover edition of ${book.title}`}
                      fallbackTitle={book.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full p-7 flex flex-col justify-between bg-[#56532A] text-[#FCF9CE]">
                      <div className="border border-[#FCF9CE]/30 h-full w-full p-6 flex flex-col justify-between">
                        <span className="font-serif text-xs tracking-widest uppercase text-[#FCF9CE]/75">
                          {book.publisher}
                        </span>
                        <div>
                          <p className="font-serif text-3xl text-[#FCF9CE] leading-tight mb-2">
                            {book.title}
                          </p>
                          <p className="font-serif italic text-base text-[#FCF9CE]/85">
                            {book.subtitle}
                          </p>
                        </div>
                        <span className="font-serif text-xs text-[#FCF9CE]/75">
                          {book.typographicCover?.editionNote}
                        </span>
                      </div>
                    </div>
                  )}
                </button>

                <div className="p-6 pb-4">
                  <div className="flex items-center gap-2 font-serif text-sm text-[#56532A] mb-2">
                    <span>{book.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{book.year}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{book.pages} pp.</span>
                  </div>

                  <h3 className="font-serif text-2xl text-[#181612] leading-snug mb-1">
                    <button
                      type="button"
                      onClick={() => onSelectBook(book, 'overview')}
                      className="text-left hover:text-[#56532A] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                    >
                      {book.title}
                    </button>
                  </h3>

                  <p className="font-serif italic text-base text-[#56532A] mb-3">
                    {book.subtitle}
                  </p>

                  <p className="font-serif text-base leading-relaxed text-[#181612]/80 line-clamp-3">
                    {book.synopsis}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-3 mt-auto border-t border-[#181612]/12 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectBook(book, 'excerpt')}
                  className="inline-flex items-center gap-1.5 py-2 font-serif text-sm font-medium text-[#56532A] hover:text-[#181612] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  <BookOpen className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Read Excerpt
                </button>

                <button
                  type="button"
                  onClick={() => onSelectBook(book, 'overview')}
                  className="inline-flex items-center gap-1 py-2 font-serif text-sm font-medium text-[#181612] hover:text-[#56532A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  Order & Details
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
