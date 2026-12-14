import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import {
  ArticleModal,
  EventModal,
  GalleryLightbox,
  ProgramModal,
  TeacherModal,
} from './components/Modals';
import {
  AboutPage,
  AdmissionsPage,
  ContactPage,
  EventsPage,
  FooterSection,
  GalleryPage,
  HomePage,
  NewsPage,
} from './components/SchoolSections';
import { GALLERY_PHOTOS } from './data/schoolData';
import type {
  AcademicProgram,
  CalendarEvent,
  GalleryPhoto,
  NewsArticle,
  PageRoute,
  TeacherProfile,
} from './data/schoolData';

const VALID_ROUTES = new Set<PageRoute>([
  '/',
  '/tentang',
  '/berita',
  '/pendaftaran',
  '/agenda',
  '/galeri',
  '/kontak',
]);

function getInitialRoute(): PageRoute {
  const path = window.location.pathname as PageRoute;
  return VALID_ROUTES.has(path) ? path : '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<PageRoute>(getInitialRoute);
  const [selectedProgram, setSelectedProgram] = useState<AcademicProgram | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherProfile | null>(null);
  const [preselectedProgram, setPreselectedProgram] = useState<string>('');
  const [savedEventIds, setSavedEventIds] = useState<string[]>([]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(getInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (path: PageRoute) => {
    if (path !== currentPath) {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyWithProgram = (programTitle: string) => {
    setPreselectedProgram(programTitle);
    navigate('/pendaftaran');
  };

  const handleToggleSaveEvent = (eventId: string) => {
    setSavedEventIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId],
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF5FF] text-[#1E1030] flex flex-col">
      <Navbar currentPath={currentPath} onNavigate={navigate} />

      <main className="flex-1">
        {currentPath === '/' && (
          <HomePage
            onNavigate={navigate}
            onSelectPhoto={setSelectedPhoto}
            onSelectArticle={setSelectedArticle}
          />
        )}
        {currentPath === '/tentang' && (
          <AboutPage
            onSelectProgram={setSelectedProgram}
            onSelectTeacher={setSelectedTeacher}
          />
        )}
        {currentPath === '/berita' && (
          <NewsPage onSelectArticle={setSelectedArticle} />
        )}
        {currentPath === '/pendaftaran' && (
          <AdmissionsPage preselectedProgram={preselectedProgram} />
        )}
        {currentPath === '/agenda' && (
          <EventsPage
            savedEventIds={savedEventIds}
            onSelectEvent={setSelectedEvent}
          />
        )}
        {currentPath === '/galeri' && (
          <GalleryPage onSelectPhoto={setSelectedPhoto} />
        )}
        {currentPath === '/kontak' && <ContactPage />}
      </main>

      <FooterSection onNavigate={navigate} />

      <ProgramModal
        program={selectedProgram}
        onClose={() => setSelectedProgram(null)}
        onApplyProgram={handleApplyWithProgram}
      />
      <ArticleModal
        article={selectedArticle}
        onClose={() => setSelectedArticle(null)}
      />
      <EventModal
        event={selectedEvent}
        savedEventIds={savedEventIds}
        onToggleSaveEvent={handleToggleSaveEvent}
        onClose={() => setSelectedEvent(null)}
      />
      <GalleryLightbox
        photo={selectedPhoto}
        photos={GALLERY_PHOTOS}
        onSelectPhoto={setSelectedPhoto}
        onClose={() => setSelectedPhoto(null)}
      />
      <TeacherModal
        teacher={selectedTeacher}
        onClose={() => setSelectedTeacher(null)}
      />
    </div>
  );
}
