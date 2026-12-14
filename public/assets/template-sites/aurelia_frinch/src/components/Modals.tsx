import React, { useEffect, useState } from 'react';
import { X, BookOpen, CheckCircle2, Ticket, ExternalLink } from 'lucide-react';
import { AuthorEvent, BookItem } from '../data/literaryData';
import { ResilientImage } from './ResilientImage';

interface BookModalProps {
  book: BookItem | null;
  initialTab: 'overview' | 'excerpt';
  onClose: () => void;
}

export const BookModal: React.FC<BookModalProps> = ({
  book,
  initialTab,
  onClose,
}) => {
  const [tab, setTab] = useState<'overview' | 'excerpt'>(initialTab);
  const [largePrint, setLargePrint] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, book]);

  useEffect(() => {
    if (!book) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [book, onClose]);

  if (!book) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#181612]/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#56532A] text-[#FCF9CE] rounded-2xl border border-[#FCF9CE]/25 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-[#181612] border-b border-[#FCF9CE]/15">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className={`px-4 py-1.5 font-serif text-sm rounded-full border transition-colors cursor-pointer ${
                tab === 'overview'
                  ? 'bg-[#FCF9CE] text-[#181612] border-[#FCF9CE]'
                  : 'border-[#FCF9CE]/45 text-[#FCF9CE] hover:border-[#FCF9CE]'
              }`}
            >
              Edition Overview
            </button>
            <button
              type="button"
              onClick={() => setTab('excerpt')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 font-serif text-sm rounded-full border transition-colors cursor-pointer ${
                tab === 'excerpt'
                  ? 'bg-[#FCF9CE] text-[#181612] border-[#FCF9CE]'
                  : 'border-[#FCF9CE]/45 text-[#FCF9CE] hover:border-[#FCF9CE]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Read Excerpt
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close book dialog"
            className="w-10 h-10 inline-flex items-center justify-center rounded-full text-[#FCF9CE] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {tab === 'overview' ? (
          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start font-serif">
            <div className="md:col-span-5">
              <div className="aspect-[3/4] rounded-xl overflow-hidden border border-[#FCF9CE]/25 bg-[#181612]">
                {book.coverImage ? (
                  <ResilientImage
                    src={book.coverImage}
                    alt={`Cover of ${book.title}`}
                    fallbackTitle={book.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full p-6 flex flex-col justify-between bg-[#181612]">
                    <span className="text-xs uppercase tracking-widest text-[#FCF9CE]/70">
                      {book.publisher}
                    </span>
                    <div>
                      <p className="text-3xl text-[#FCF9CE] mb-1">
                        {book.title}
                      </p>
                      <p className="italic text-base text-[#FCF9CE]/80">
                        {book.subtitle}
                      </p>
                    </div>
                    <span className="text-xs text-[#FCF9CE]/70">
                      {book.typographicCover?.editionNote}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-7">
              <div className="flex items-center gap-2 text-sm text-[#FCF9CE]/75 mb-2">
                <span>{book.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{book.year}</span>
                <span aria-hidden="true">·</span>
                <span>{book.publisher}</span>
              </div>

              <h2
                id="book-modal-title"
                className="text-3xl sm:text-4xl text-[#FCF9CE] mb-1"
              >
                {book.title}
              </h2>
              <p className="italic text-lg text-[#FCF9CE]/80 mb-5">
                {book.subtitle}
              </p>

              <p className="text-lg leading-relaxed text-[#FCF9CE]/90 mb-6">
                {book.synopsis}
              </p>

              <blockquote className="py-4 border-y border-[#FCF9CE]/20 mb-6">
                <p className="italic text-xl text-[#FCF9CE] mb-1">
                  “{book.praise.quote}”
                </p>
                <cite className="text-sm not-italic text-[#FCF9CE]/75">
                  — {book.praise.source}
                </cite>
              </blockquote>

              <dl className="grid grid-cols-2 gap-4 text-sm mb-7">
                <div>
                  <dt className="text-[#FCF9CE]/70 mb-0.5">Extent</dt>
                  <dd className="text-[#FCF9CE] tabular-nums">
                    {book.pages} pages · Hardcover
                  </dd>
                </div>
                <div>
                  <dt className="text-[#FCF9CE]/70 mb-0.5">ISBN-13</dt>
                  <dd className="text-[#FCF9CE] tabular-nums">{book.isbn}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setTab('excerpt')}
                  className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[42px] text-sm font-medium bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Read Sample Chapter
                </button>
                {book.retailers.map((r) => (
                  <a
                    key={r.name}
                    href={r.url}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[42px] text-sm text-[#FCF9CE] border border-[#FCF9CE]/50 rounded-full hover:border-[#FCF9CE] transition-colors"
                  >
                    {r.name}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-10 max-w-2xl mx-auto font-serif">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#FCF9CE]/20">
              <div>
                <p className="text-sm text-[#FCF9CE]/75 mb-1">{book.title}</p>
                <h2
                  id="book-modal-title"
                  className="text-2xl sm:text-3xl text-[#FCF9CE]"
                >
                  {book.excerptTitle}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setLargePrint((prev) => !prev)}
                className="px-4 py-1.5 text-sm text-[#FCF9CE] border border-[#FCF9CE]/45 rounded-full hover:border-[#FCF9CE] transition-colors cursor-pointer"
              >
                {largePrint ? 'Standard Type' : 'Large Print'}
              </button>
            </div>

            <div
              className={`space-y-6 text-[#FCF9CE]/95 leading-[1.82] ${
                largePrint ? 'text-2xl' : 'text-lg sm:text-xl'
              }`}
            >
              {book.excerptParagraphs.map((para, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'first-letter:text-5xl first-letter:font-medium first-letter:text-[#FCF9CE] first-letter:float-left first-letter:mr-3 first-letter:leading-[0.85] first-letter:mt-1'
                      : ''
                  }
                >
                  {para}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface EventRsvpModalProps {
  event: AuthorEvent | null;
  initialMode?: 'info' | 'rsvp';
  onClose: () => void;
  onConfirmBooking: (eventId: string, quantity: number) => void;
}

export const EventRsvpModal: React.FC<EventRsvpModalProps> = ({
  event,
  initialMode = 'rsvp',
  onClose,
  onConfirmBooking,
}) => {
  const [mode, setMode] = useState<'info' | 'rsvp'>(initialMode);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [seats, setSeats] = useState(1);
  const [error, setError] = useState('');
  const [confirmationCode, setConfirmationCode] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setGuestName('');
    setGuestEmail('');
    setSeats(1);
    setError('');
    setConfirmationCode(null);
  }, [event, initialMode]);

  useEffect(() => {
    if (!event) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [event, onClose]);

  if (!event) return null;

  const maxSeats = Math.min(4, Math.max(1, event.seatsRemaining));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!guestName.trim() || !guestEmail.trim()) {
      setError('Please enter your name and email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(guestEmail.trim())) {
      setError('Please provide a valid email address.');
      return;
    }

    onConfirmBooking(event.id, seats);
    const refCode = `AF-${event.id.slice(0, 3).toUpperCase()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;
    setConfirmationCode(refCode);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#181612]/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#56532A] text-[#FCF9CE] rounded-2xl border border-[#FCF9CE]/25 shadow-2xl overflow-hidden font-serif"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#181612] border-b border-[#FCF9CE]/15">
          <span className="text-sm text-[#FCF9CE]/85">
            {event.format} Event Registration
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#FCF9CE] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {confirmationCode ? (
            <div className="py-4 text-center space-y-4">
              <CheckCircle2
                className="w-10 h-10 text-[#FCF9CE] mx-auto"
                strokeWidth={1.5}
              />
              <h3 className="text-3xl text-[#FCF9CE]">Seat Confirmed</h3>
              <p className="text-lg text-[#FCF9CE]/90 leading-relaxed">
                We have reserved{' '}
                <strong>
                  {seats} {seats === 1 ? 'pass' : 'passes'}
                </strong>{' '}
                for <em>{event.title}</em> on {event.dateLabel}.
              </p>
              <div className="py-3 px-5 bg-[#181612] rounded-xl border border-[#FCF9CE]/25 inline-block">
                <p className="text-xs text-[#FCF9CE]/70 mb-0.5">
                  Confirmation Reference
                </p>
                <p className="font-mono text-sm text-[#FCF9CE] tabular-nums">
                  {confirmationCode}
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-7 py-2.5 min-h-[42px] text-base bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors cursor-pointer"
                >
                  Return to Events
                </button>
              </div>
            </div>
          ) : mode === 'info' ? (
            <div className="space-y-5">
              <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-[#FCF9CE]/20 bg-[#181612]">
                <ResilientImage
                  src={event.image}
                  alt={event.title}
                  fallbackTitle={event.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <p className="text-xs uppercase tracking-widest text-[#FCF9CE]/75 mb-1.5">
                  {event.daysToEventLabel}
                </p>
                <h2
                  id="event-modal-title"
                  className="text-2xl sm:text-3xl text-[#FCF9CE] mb-2"
                >
                  {event.title}
                </h2>
                <p className="text-sm text-[#FCF9CE]/85 tabular-nums">
                  {event.dateLabel} · {event.timeLabel} · {event.venue}
                </p>
              </div>

              <p className="text-lg leading-relaxed text-[#FCF9CE]/90">
                {event.description}
              </p>

              <div className="pt-4 border-t border-[#FCF9CE]/20 flex flex-wrap items-center justify-between gap-4">
                <span className="text-sm text-[#FCF9CE]/80 tabular-nums">
                  {event.priceLabel} · {event.seatsRemaining} seats left
                </span>
                <button
                  type="button"
                  disabled={event.seatsRemaining <= 0}
                  onClick={() => setMode('rsvp')}
                  className="px-8 py-2.5 min-h-[42px] text-base font-medium bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {event.seatsRemaining <= 0 ? 'Sold Out' : 'RSVP Now'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <h2
                id="event-modal-title"
                className="text-2xl sm:text-3xl text-[#FCF9CE] mb-1.5"
              >
                {event.title}
              </h2>
              <p className="text-sm text-[#FCF9CE]/80 mb-6 tabular-nums">
                {event.dateLabel} · {event.timeLabel} · {event.venue}
              </p>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div>
                  <label
                    htmlFor="rsvp-name"
                    className="block text-base text-[#FCF9CE] mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="rsvp-name"
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/75 text-lg text-[#FCF9CE] focus:outline-none focus:border-[#FCF9CE]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="rsvp-email"
                      className="block text-base text-[#FCF9CE] mb-1.5"
                    >
                      Email for Pass Delivery *
                    </label>
                    <input
                      id="rsvp-email"
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/75 text-lg text-[#FCF9CE] focus:outline-none focus:border-[#FCF9CE]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rsvp-seats"
                      className="block text-base text-[#FCF9CE] mb-1.5"
                    >
                      Passes
                    </label>
                    <select
                      id="rsvp-seats"
                      value={seats}
                      onChange={(e) => setSeats(Number(e.target.value))}
                      className="w-full py-2 bg-[#464320] border-b border-[#FCF9CE]/75 text-lg text-[#FCF9CE] tabular-nums focus:outline-none focus:border-[#FCF9CE]"
                    >
                      {Array.from({ length: maxSeats }, (_, i) => i + 1).map(
                        (num) => (
                          <option key={num} value={num}>
                            {num}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-sm text-[#FDE68A]">
                    {error}
                  </p>
                )}

                <div className="pt-3 flex items-center justify-between gap-4 border-t border-[#FCF9CE]/15">
                  <span className="text-sm text-[#FCF9CE]/80">
                    {event.priceLabel}
                  </span>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[42px] text-base bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors cursor-pointer"
                  >
                    <Ticket className="w-4 h-4" />
                    Confirm Pass
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface SubscribeModalProps {
  open: boolean;
  onClose: () => void;
}

export const SubscribeModal: React.FC<SubscribeModalProps> = ({
  open,
  onClose,
}) => {
  const [email, setEmail] = useState('');
  const [preference, setPreference] = useState('Monthly Studio Letters');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setDone(true);
    setEmail('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#181612]/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#56532A] text-[#FCF9CE] rounded-2xl border border-[#FCF9CE]/25 shadow-2xl overflow-hidden font-serif"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#181612] border-b border-[#FCF9CE]/15">
          <span className="text-sm text-[#FCF9CE]/85">Mailing List</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscription dialog"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#FCF9CE] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {done ? (
            <div className="py-4 text-center space-y-4">
              <CheckCircle2
                className="w-10 h-10 text-[#FCF9CE] mx-auto"
                strokeWidth={1.5}
              />
              <h3 className="text-2xl text-[#FCF9CE]">
                Welcome to the Reader Circle
              </h3>
              <p className="text-base text-[#FCF9CE]/85 leading-relaxed">
                You are subscribed for <strong>{preference}</strong>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDone(false);
                  onClose();
                }}
                className="px-7 py-2.5 min-h-[42px] text-base bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <h2
                id="subscribe-modal-title"
                className="text-3xl text-[#FCF9CE] leading-tight"
              >
                Quiet letters from the writing desk.
              </h2>
              <p className="text-base text-[#FCF9CE]/85 leading-relaxed">
                Receive new book release dates, unreleased chapters, and early
                invitations to intimate readings.
              </p>

              <div>
                <label
                  htmlFor="club-email"
                  className="block text-base text-[#FCF9CE] mb-1.5"
                >
                  Email Address *
                </label>
                <input
                  id="club-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/75 text-lg text-[#FCF9CE] focus:outline-none focus:border-[#FCF9CE]"
                />
              </div>

              <div>
                <label
                  htmlFor="club-pref"
                  className="block text-base text-[#FCF9CE] mb-1.5"
                >
                  Letter Frequency
                </label>
                <select
                  id="club-pref"
                  value={preference}
                  onChange={(e) => setPreference(e.target.value)}
                  className="w-full py-2 bg-[#464320] border-b border-[#FCF9CE]/75 text-lg text-[#FCF9CE] focus:outline-none focus:border-[#FCF9CE]"
                >
                  <option value="Monthly Studio Letters">
                    Monthly Studio Letters & Book Updates
                  </option>
                  <option value="New Releases & Tour Only">
                    New Releases & Tour Dates Only
                  </option>
                </select>
              </div>

              {error && (
                <p role="alert" className="text-sm text-[#FDE68A]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 px-6 min-h-[44px] text-base bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors cursor-pointer"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

interface LoginModalProps {
  open: boolean;
  loggedInUser: string | null;
  onClose: () => void;
  onLogin: (name: string) => void;
  onLogout: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  loggedInUser,
  onClose,
  onLogin,
  onLogout,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim()) {
      setError('Please enter your name and email.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    onLogin(name.trim());
    setName('');
    setEmail('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#181612]/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#56532A] text-[#FCF9CE] rounded-2xl border border-[#FCF9CE]/25 shadow-2xl overflow-hidden font-serif"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#181612] border-b border-[#FCF9CE]/15">
          <span className="text-sm text-[#FCF9CE]/85">Reader Member Portal</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login dialog"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#FCF9CE] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {loggedInUser ? (
            <div className="py-4 text-center space-y-4">
              <h2 id="login-modal-title" className="text-3xl text-[#FCF9CE]">
                Welcome back, {loggedInUser}
              </h2>
              <p className="text-base text-[#FCF9CE]/85">
                You are signed in to the Reader Circle. Your event passes and
                reading preferences are active on this device.
              </p>
              <div className="pt-2 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="px-6 py-2.5 rounded-full border border-[#FCF9CE]/60 text-[#FCF9CE] hover:border-[#FCF9CE] transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-full bg-[#FCF9CE] text-[#181612] hover:bg-[#F3EEBE] transition-colors cursor-pointer"
                >
                  Continue Reading
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <h2 id="login-modal-title" className="text-3xl text-[#FCF9CE]">
                Log In
              </h2>
              <p className="text-base text-[#FCF9CE]/85">
                Sign in to access early reading chapters and manage your event
                bookings.
              </p>

              <div>
                <label
                  htmlFor="login-name"
                  className="block text-base text-[#FCF9CE] mb-1.5"
                >
                  Display Name *
                </label>
                <input
                  id="login-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/75 text-lg text-[#FCF9CE] focus:outline-none focus:border-[#FCF9CE]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-base text-[#FCF9CE] mb-1.5"
                >
                  Email *
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/75 text-lg text-[#FCF9CE] focus:outline-none focus:border-[#FCF9CE]"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-[#FDE68A]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 px-6 min-h-[44px] text-base bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors cursor-pointer"
              >
                Log In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

interface LegalModalProps {
  doc: { id: string; title: string; body: string[] } | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ doc, onClose }) => {
  useEffect(() => {
    if (!doc) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [doc, onClose]);

  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#181612]/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#56532A] text-[#FCF9CE] rounded-2xl border border-[#FCF9CE]/25 shadow-2xl overflow-hidden font-serif"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#181612] border-b border-[#FCF9CE]/15">
          <span className="text-sm text-[#FCF9CE]/85">Aurelia Finch</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal dialog"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#FCF9CE] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-4">
          <h2 id="legal-modal-title" className="text-3xl text-[#FCF9CE]">
            {doc.title}
          </h2>
          {doc.body.map((paragraph, idx) => (
            <p
              key={idx}
              className="text-lg leading-relaxed text-[#FCF9CE]/90"
            >
              {paragraph}
            </p>
          ))}
          <div className="pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-7 py-2.5 min-h-[40px] text-base bg-[#FCF9CE] text-[#181612] rounded-full hover:bg-[#F3EEBE] transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

