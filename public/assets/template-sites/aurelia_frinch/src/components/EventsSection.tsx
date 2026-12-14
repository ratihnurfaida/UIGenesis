import React from 'react';
import { Clock } from 'lucide-react';
import { AuthorEvent } from '../data/literaryData';
import { ResilientImage } from './ResilientImage';

interface EventsSectionProps {
  events: AuthorEvent[];
  reservedEventIds: Record<string, number>;
  onMoreInfo: (event: AuthorEvent) => void;
  onReserveEvent: (event: AuthorEvent) => void;
}

export const EventsSection: React.FC<EventsSectionProps> = ({
  events,
  reservedEventIds,
  onMoreInfo,
  onReserveEvent,
}) => {
  return (
    <section
      id="events"
      aria-label="Upcoming Events"
      className="flex-1 bg-[#181612] text-[#FCF9CE] pt-12 pb-20 lg:pt-16 lg:pb-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="sr-only">Events</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 items-stretch">
          {events.map((ev) => {
            const bookedCount = reservedEventIds[ev.id] || 0;
            const isSoldOut = ev.seatsRemaining <= 0;

            return (
              <article key={ev.id} className="flex flex-col">
                {/* Semi-Circular Arch Event Image */}
                <div className="w-full aspect-[4/4.2] rounded-t-full overflow-hidden bg-[#11100D]">
                  <ResilientImage
                    src={ev.image}
                    alt={ev.title}
                    fallbackTitle={ev.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Hairline-Framed Centered Details Box */}
                <div className="mt-2.5 flex-1 border border-[#FCF9CE]/20 bg-[#181612] px-6 sm:px-7 pt-9 pb-11 flex flex-col items-center text-center">
                  {/* Countdown Pill Badge */}
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#FCF9CE]/60 text-xs font-serif text-[#FCF9CE]/90 tracking-wide mb-7">
                    <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                    <span className="tabular-nums">{ev.daysToEventLabel}</span>
                  </span>

                  {/* Event Title */}
                  <h2 className="font-serif font-normal text-[27px] sm:text-[31px] leading-[1.16] tracking-[-0.015em] text-[#FCF9CE] mb-3.5">
                    {ev.title}
                  </h2>

                  {/* Short Date | Venue Line */}
                  <p
                    className="font-serif text-[15px] sm:text-[16px] text-[#FCF9CE]/90 mb-5 max-w-full truncate"
                    title={`${ev.shortDateLabel} | ${ev.locationShort}`}
                  >
                    <span>{ev.shortDateLabel}</span>
                    <span
                      className="mx-2 text-[#FCF9CE]/65"
                      aria-hidden="true"
                    >
                      |
                    </span>
                    <span>{ev.locationShort}</span>
                  </p>

                  {/* Underlined More Info Link */}
                  <button
                    type="button"
                    onClick={() => onMoreInfo(ev)}
                    className="font-serif text-[15px] sm:text-[16px] text-[#FCF9CE] underline underline-offset-4 decoration-[#FCF9CE]/85 hover:text-white mb-9 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCF9CE] rounded-sm"
                  >
                    More info
                  </button>

                  {/* Cream Pill RSVP CTA */}
                  <button
                    type="button"
                    disabled={isSoldOut}
                    onClick={() => onReserveEvent(ev)}
                    className={`mt-auto w-full max-w-[230px] py-3 px-8 rounded-full font-serif text-[16px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      isSoldOut
                        ? 'bg-white/15 text-[#FCF9CE]/50 cursor-not-allowed'
                        : 'bg-[#FCF9CE] text-[#181612] hover:bg-[#F3EEBE]'
                    }`}
                  >
                    {isSoldOut ? 'Sold Out' : 'RSVP'}
                  </button>

                  {bookedCount > 0 && (
                    <p className="mt-3 font-serif text-xs text-[#FCF9CE]/80 tabular-nums">
                      Reserved: {bookedCount}{' '}
                      {bookedCount === 1 ? 'pass' : 'passes'}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
