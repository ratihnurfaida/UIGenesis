import React from 'react';
import { LegalDoc } from '../data/literaryData';

interface FooterProps {
  onOpenLegal: (docId: LegalDoc['id']) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLegal }) => {
  return (
    <footer className="bg-[#56532A] text-[#FCF9CE] border-t border-[#FCF9CE]/25 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-6 pt-12 pb-8">
        {/* Giant Full-Width Calligraphy Script Wordmark */}
        <div className="w-full overflow-hidden mb-8 sm:mb-10">
          <p
            className="font-script text-[#FCF9CE] text-center leading-[1.12] py-2 whitespace-nowrap select-none tracking-normal"
            style={{
              fontSize: 'clamp(3.6rem, 13.8vw, 13.5rem)',
            }}
          >
            Aurelia Finch
          </p>
        </div>

        {/* Headings Row: Contact (left) & Follow the Whispers (right) */}
        <div className="flex items-baseline justify-between gap-4 mb-10 sm:mb-12">
          <h3 className="font-serif text-2xl sm:text-[30px] font-normal tracking-[-0.02em] text-[#FCF9CE]">
            Contact
          </h3>
          <h3 className="font-serif text-2xl sm:text-[30px] font-normal tracking-[-0.02em] text-[#FCF9CE] text-right">
            Follow the Whispers
          </h3>
        </div>

        {/* 3-Column Info & Links Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-end font-serif text-[16px] sm:text-[17px] text-[#FCF9CE]">
          {/* Left Column: Address, Email, Telephone */}
          <div className="space-y-3 leading-[1.35]">
            <p>
              500 Terry Francine St
              <br />
              San Francisco, CA 94158
            </p>
            <p>
              <a
                href="mailto:info@mysite.com"
                className="hover:underline underline-offset-4"
              >
                info@mysite.com
              </a>
            </p>
            <p>
              <a
                href="tel:1234567890"
                className="hover:underline underline-offset-4"
              >
                123-456-7890
              </a>
            </p>
          </div>

          {/* Center Column: Legal Statements */}
          <div className="flex flex-col md:items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenLegal('accessibility')}
              className="text-left md:text-center hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Accessibility Statement
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="text-left md:text-center hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="text-left md:text-center hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Privacy Policy
            </button>
          </div>

          {/* Right Column: Social Links */}
          <div className="flex flex-col md:items-end gap-2.5">
            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noreferrer"
              className="hover:underline underline-offset-4"
            >
              Instagram
            </a>
            <a
              href="https://www.pinterest.com"
              target="_blank"
              rel="noreferrer"
              className="hover:underline underline-offset-4"
            >
              Pinterest
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              className="hover:underline underline-offset-4"
            >
              X
            </a>
          </div>
        </div>

        {/* Full-Width Horizontal Divider Line */}
        <div className="border-t border-[#FCF9CE]/70 mt-6 pt-5 text-center font-serif text-sm sm:text-base text-[#FCF9CE]">
          <p>
            © 2035 by Aurelia Finch. Powered and secured by{' '}
            <a
              href="https://www.wix.com"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              Wix
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};
