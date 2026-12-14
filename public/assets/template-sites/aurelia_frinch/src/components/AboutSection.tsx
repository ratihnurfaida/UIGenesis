import React from 'react';
import { AUTHOR_PROFILE } from '../data/literaryData';
import { ResilientImage } from './ResilientImage';

export const AboutSection: React.FC = () => {
  return (
    <section
      id="about"
      className="py-20 lg:py-24 bg-[#181612] text-[#FCF9CE] border-b border-[#FCF9CE]/15"
    >
      <div className="max-w-[1380px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Portrait Column */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-[#FCF9CE]/20 bg-[#25221B] aspect-[3/4]">
              <ResilientImage
                src={AUTHOR_PROFILE.portraitImage}
                alt="Portrait of novelist Aurelia Finch seated beside a sunlit library window"
                fallbackTitle="Aurelia Finch"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="mt-3 text-sm font-serif italic text-[#FCF9CE]/70">
              Photographed in her coastal study, autumn 2026.
            </p>
          </div>

          {/* Narrative Biography & Accolades Column */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="font-serif text-lg text-[#FCF9CE]/80 mb-3">
              About the Author
            </p>
            <h2
              className="font-serif font-normal text-4xl sm:text-5xl text-[#FCF9CE] leading-[1.08] tracking-[-0.02em] mb-7"
              style={{ textWrap: 'balance' }}
            >
              A decade in rare-book conservation, a life spent listening to quiet houses.
            </h2>

            <div className="space-y-5 font-serif text-lg sm:text-xl leading-[1.7] text-[#FCF9CE]/85 max-w-[58ch]">
              <p className="first-letter:font-serif first-letter:text-5xl first-letter:font-medium first-letter:text-[#FCF9CE] first-letter:float-left first-letter:mr-3 first-letter:leading-[0.85] first-letter:mt-1">
                {AUTHOR_PROFILE.bioParagraphs[0]}
              </p>
              <p>{AUTHOR_PROFILE.bioParagraphs[1]}</p>
            </div>

            <blockquote className="my-9 py-6 border-y border-[#FCF9CE]/20">
              <p className="font-serif italic text-2xl sm:text-3xl text-[#FCF9CE] leading-relaxed">
                {AUTHOR_PROFILE.pullQuote}
              </p>
            </blockquote>

            <div>
              <h3 className="font-serif text-lg text-[#FCF9CE]/80 mb-4">
                Honors & Residencies
              </h3>
              <dl className="divide-y divide-[#FCF9CE]/15 border-t border-b border-[#FCF9CE]/15 font-serif">
                {AUTHOR_PROFILE.accolades.map((item) => (
                  <div
                    key={`${item.year}-${item.title}`}
                    className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline"
                  >
                    <dt className="sm:col-span-2 text-lg text-[#FCF9CE] tabular-nums">
                      {item.year}
                    </dt>
                    <dd className="sm:col-span-6 text-lg text-[#FCF9CE]">
                      {item.title}
                    </dd>
                    <dd className="sm:col-span-4 text-base italic text-[#FCF9CE]/75 sm:text-right">
                      {item.work}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
