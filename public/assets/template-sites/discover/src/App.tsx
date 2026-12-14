/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { PageRoute } from './types';
import { Navbar } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { CoursesView } from './components/CoursesView';
import { ContactView } from './components/ContactView';
import { PrivacyView } from './components/PrivacyView';
import { Footer } from './components/Footer';
import { SignInModal } from './components/SignInModal';

const TITLE_MAP: Record<PageRoute, string> = {
  home: 'Beranda | Your Logo',
  courses: 'Kursus | Your Logo',
  contact: 'Hubungi Kami | Your Logo',
  privacy: 'Kebijakan Privasi | Your Logo',
};

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [signInOpen, setSignInOpen] = useState(false);
  const [signedInName, setSignedInName] = useState<string | null>(null);
  const [courseSearch, setCourseSearch] = useState('');

  useEffect(() => {
    document.title = TITLE_MAP[route];
  }, [route]);

  const handleNavigate = (next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickSearch = (query: string) => {
    setCourseSearch(query);
    setRoute('courses');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#212529]">
      <Navbar
        currentRoute={route}
        onNavigate={handleNavigate}
        onOpenSignIn={() => setSignInOpen(true)}
        signedInName={signedInName}
        onSignOut={() => setSignedInName(null)}
        onQuickSearch={handleQuickSearch}
      />

      <main className="flex-1">
        {route === 'home' && <HomeView onNavigate={handleNavigate} />}
        {route === 'courses' && (
          <CoursesView
            initialSearch={courseSearch}
            userName={signedInName}
          />
        )}
        {route === 'contact' && <ContactView />}
        {route === 'privacy' && <PrivacyView />}
      </main>

      <Footer onNavigate={handleNavigate} />

      <SignInModal
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
        onSuccess={(name) => setSignedInName(name)}
      />
    </div>
  );
}
