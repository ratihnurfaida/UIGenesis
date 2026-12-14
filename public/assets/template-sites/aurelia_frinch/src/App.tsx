/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  AuthorEvent,
  BookItem,
  BOOKS_CATALOG,
  INITIAL_EVENTS,
  LEGAL_DOCUMENTS,
  LegalDoc,
} from './data/literaryData';
import { Navbar, PageId } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { BooksSection } from './components/BooksSection';
import { EventsSection } from './components/EventsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import {
  BookModal,
  EventRsvpModal,
  LegalModal,
  LoginModal,
  SubscribeModal,
} from './components/Modals';

const STORAGE_KEY = 'aurelia_finch_reservations_v1';
const USER_KEY = 'aurelia_finch_member_v1';

const VALID_PAGES: PageId[] = ['home', 'about', 'books', 'events', 'contact'];

function getInitialPage(): PageId {
  const hash = window.location.hash.replace('#', '') as PageId;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(getInitialPage);
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [bookModalTab, setBookModalTab] = useState<'overview' | 'excerpt'>(
    'overview'
  );
  const [selectedEvent, setSelectedEvent] = useState<AuthorEvent | null>(null);
  const [eventModalMode, setEventModalMode] = useState<'info' | 'rsvp'>(
    'rsvp'
  );
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDoc | null>(null);

  const [loggedInUser, setLoggedInUser] = useState<string | null>(() => {
    try {
      return localStorage.getItem(USER_KEY);
    } catch {
      return null;
    }
  });

  const [reservedEventIds, setReservedEventIds] = useState<
    Record<string, number>
  >(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as PageId;
      if (VALID_PAGES.includes(hash)) {
        setActivePage(hash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reservedEventIds));
    } catch {
      // Ignore storage errors
    }
  }, [reservedEventIds]);

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogin = (name: string) => {
    setLoggedInUser(name);
    try {
      localStorage.setItem(USER_KEY, name);
    } catch {
      // Ignore storage errors
    }
  };

  const handleLogout = () => {
    setLoggedInUser(null);
    try {
      localStorage.removeItem(USER_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const eventsWithAvailability: AuthorEvent[] = INITIAL_EVENTS.map((ev) => {
    const booked = reservedEventIds[ev.id] || 0;
    return {
      ...ev,
      seatsRemaining: Math.max(0, ev.seatsRemaining - booked),
    };
  });

  const handleOpenBook = (
    book: BookItem,
    tab: 'overview' | 'excerpt' = 'overview'
  ) => {
    setBookModalTab(tab);
    setSelectedBook(book);
  };

  const handleConfirmBooking = (eventId: string, quantity: number) => {
    setReservedEventIds((prev) => ({
      ...prev,
      [eventId]: (prev[eventId] || 0) + quantity,
    }));
  };

  const featuredBook = BOOKS_CATALOG[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#56532A] text-[#FCF9CE]">
      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        loggedInUser={loggedInUser}
        onOpenLogin={() => setLoginOpen(true)}
      />

      <main className="flex-1 flex flex-col">
        {activePage === 'home' && (
          <HeroSection
            featuredBook={featuredBook}
            onReadExcerpt={(book) => handleOpenBook(book, 'excerpt')}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'about' && <AboutSection />}

        {activePage === 'books' && (
          <BooksSection onSelectBook={handleOpenBook} />
        )}

        {activePage === 'events' && (
          <EventsSection
            events={eventsWithAvailability}
            reservedEventIds={reservedEventIds}
            onMoreInfo={(ev) => {
              setEventModalMode('info');
              setSelectedEvent(ev);
            }}
            onReserveEvent={(ev) => {
              setEventModalMode('rsvp');
              setSelectedEvent(ev);
            }}
          />
        )}

        {activePage === 'contact' && <ContactSection />}
      </main>

      <Footer
        onOpenLegal={(docId) => setActiveLegalDoc(LEGAL_DOCUMENTS[docId])}
      />

      <BookModal
        book={selectedBook}
        initialTab={bookModalTab}
        onClose={() => setSelectedBook(null)}
      />

      <EventRsvpModal
        event={selectedEvent}
        initialMode={eventModalMode}
        onClose={() => setSelectedEvent(null)}
        onConfirmBooking={handleConfirmBooking}
      />

      <SubscribeModal
        open={subscribeOpen}
        onClose={() => setSubscribeOpen(false)}
      />

      <LoginModal
        open={loginOpen}
        loggedInUser={loggedInUser}
        onClose={() => setLoginOpen(false)}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />

      <LegalModal
        doc={activeLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
      />
    </div>
  );
}
