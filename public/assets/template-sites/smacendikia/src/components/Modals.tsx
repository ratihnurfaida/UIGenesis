import { useEffect } from 'react';
import { Calendar, Check, ChevronLeft, ChevronRight, Clock, GraduationCap, MapPin, User, X } from 'lucide-react';
import type {
  AcademicProgram,
  CalendarEvent,
  GalleryPhoto,
  NewsArticle,
  TeacherProfile,
} from '../data/schoolData';

interface ProgramModalProps {
  program: AcademicProgram | null;
  onClose: () => void;
  onApplyProgram: (programTitle: string) => void;
}

export function ProgramModal({ program, onClose, onApplyProgram }: ProgramModalProps) {
  useEffect(() => {
    if (!program) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [program, onClose]);

  if (!program) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="program-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1049]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border-t-4 border-t-[#FACC15] border border-[#E9D5FF] bg-[#FFFFFF] p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E9D5FF] pb-5">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#6B21A8] uppercase">
              {program.code}
            </p>
            <h3
              id="program-modal-title"
              className="mt-1.5 font-serif-display text-3xl font-semibold text-[#1E1030]"
            >
              {program.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail peminatan"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[#E9D5FF] bg-[#FAF5FF] text-[#3B0764] hover:bg-[#F3E8FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <p className="text-base leading-relaxed text-[#4C3F5E]">{program.summary}</p>

          <dl className="grid grid-cols-1 gap-4 rounded-md border border-[#E9D5FF] bg-[#F3E8FF]/70 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-[#6B21A8]">Ketua Peminatan</dt>
              <dd className="mt-1 text-sm font-semibold text-[#3B0764]">{program.chairperson}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#6B21A8]">Beban Belajar</dt>
              <dd className="mt-1 text-sm font-semibold text-[#3B0764] tabular-nums">
                {program.credits}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[#6B21A8]">Fasilitas Sekolah</dt>
              <dd className="mt-1 text-sm font-medium text-[#1E1030]">{program.facilities}</dd>
            </div>
          </dl>

          <div>
            <h4 className="text-sm font-semibold text-[#1E1030]">Mata Pelajaran & Fokus Inti</h4>
            <ul className="mt-3 space-y-2.5">
              {program.courses.map((course, idx) => (
                <li
                  key={course}
                  className="flex items-baseline gap-3 border-b border-[#E9D5FF]/80 pb-2 text-sm text-[#4C3F5E] last:border-b-0"
                >
                  <span className="text-xs font-bold text-[#6B21A8] tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{course}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-md border border-[#EAB308] bg-[#FEF9C3] p-4">
            <p className="text-xs font-bold text-[#3B0764]">Capaian Lulusan</p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#1E1030]">{program.outcomes}</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-md border border-[#E9D5FF] bg-[#FFFFFF] px-5 py-2 text-sm font-medium text-[#1E1030] hover:bg-[#F3E8FF] cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyProgram(program.title);
                onClose();
              }}
              className="min-h-[42px] rounded-md bg-[#6B21A8] px-6 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#581C87] cursor-pointer"
            >
              Daftar Jalur Ini
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ArticleModalProps {
  article: NewsArticle | null;
  onClose: () => void;
}

export function ArticleModal({ article, onClose }: ArticleModalProps) {
  useEffect(() => {
    if (!article) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [article, onClose]);

  if (!article) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="article-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1049]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <article
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border-t-4 border-t-[#6B21A8] border border-[#E9D5FF] bg-[#FFFFFF] p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E9D5FF] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4C3F5E]">
              <span className="font-bold text-[#6B21A8]">{article.category}</span>
              <span aria-hidden="true">·</span>
              <span>{article.date}</span>
              <span aria-hidden="true">·</span>
              <span>{article.readTime}</span>
            </div>
            <h3
              id="article-modal-title"
              className="mt-2 font-serif-display text-3xl font-semibold leading-tight text-[#1E1030]"
            >
              {article.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup berita"
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-md border border-[#E9D5FF] bg-[#FAF5FF] text-[#3B0764] hover:bg-[#F3E8FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {article.image && (
          <div className="mt-6 overflow-hidden rounded-md border border-[#E9D5FF] bg-[#F3E8FF]">
            <img
              src={article.image}
              alt={article.imageAlt || article.title}
              referrerPolicy="no-referrer"
              className="aspect-video w-full object-cover"
            />
          </div>
        )}

        <div className="mt-6 space-y-4">
          {article.body.map((paragraph, index) => (
            <p key={index} className="text-base leading-relaxed text-[#4C3F5E]">
              {paragraph}
            </p>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-[#E9D5FF] pt-5">
          <div className="flex items-center gap-2 text-xs text-[#4C3F5E]">
            <User className="h-3.5 w-3.5 text-[#6B21A8]" />
            <span>{article.author}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-md bg-[#6B21A8] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#581C87] cursor-pointer"
          >
            Kembali ke Berita
          </button>
        </div>
      </article>
    </div>
  );
}

interface EventModalProps {
  event: CalendarEvent | null;
  savedEventIds: string[];
  onToggleSaveEvent: (eventId: string) => void;
  onClose: () => void;
}

export function EventModal({
  event,
  savedEventIds,
  onToggleSaveEvent,
  onClose,
}: EventModalProps) {
  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event, onClose]);

  if (!event) return null;
  const isSaved = savedEventIds.includes(event.id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1049]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-lg border-t-4 border-t-[#FACC15] border border-[#E9D5FF] bg-[#FFFFFF] p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E9D5FF] pb-4">
          <div>
            <p className="text-xs font-semibold text-[#6B21A8]">{event.category}</p>
            <h3
              id="event-modal-title"
              className="mt-1 font-serif-display text-2xl font-semibold text-[#1E1030]"
            >
              {event.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup agenda"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[#E9D5FF] bg-[#FAF5FF] text-[#3B0764] hover:bg-[#F3E8FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-sm text-[#4C3F5E]">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-[#6B21A8]" />
            <span className="tabular-nums">
              {event.day} {event.month} {event.year}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-[#6B21A8]" />
            <span>{event.time}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 text-[#6B21A8]" />
            <span>{event.location}</span>
          </div>
        </div>

        <p className="mt-5 border-t border-[#E9D5FF] pt-4 text-sm leading-relaxed text-[#4C3F5E]">
          {event.description}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onToggleSaveEvent(event.id)}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              isSaved
                ? 'border-[#EAB308] bg-[#FEF9C3] text-[#3B0764]'
                : 'border-[#E9D5FF] bg-[#FFFFFF] text-[#1E1030] hover:bg-[#F3E8FF]'
            }`}
          >
            <Check className="h-4 w-4" />
            <span>{isSaved ? 'Tersimpan di Jadwal' : 'Simpan Jadwal'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-md bg-[#6B21A8] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#581C87] cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}

interface GalleryLightboxProps {
  photo: GalleryPhoto | null;
  photos: GalleryPhoto[];
  onSelectPhoto: (photo: GalleryPhoto) => void;
  onClose: () => void;
}

export function GalleryLightbox({
  photo,
  photos,
  onSelectPhoto,
  onClose,
}: GalleryLightboxProps) {
  useEffect(() => {
    if (!photo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        const idx = photos.findIndex((p) => p.id === photo.id);
        if (idx >= 0) onSelectPhoto(photos[(idx + 1) % photos.length]);
      }
      if (e.key === 'ArrowLeft') {
        const idx = photos.findIndex((p) => p.id === photo.id);
        if (idx >= 0) onSelectPhoto(photos[(idx - 1 + photos.length) % photos.length]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [photo, photos, onSelectPhoto, onClose]);

  if (!photo) return null;

  const currentIndex = photos.findIndex((p) => p.id === photo.id);
  const handlePrev = () => {
    onSelectPhoto(photos[(currentIndex - 1 + photos.length) % photos.length]);
  };
  const handleNext = () => {
    onSelectPhoto(photos[(currentIndex + 1) % photos.length]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1049]/85 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl overflow-hidden rounded-xl border border-[#FACC15]/40 bg-[#FFFFFF] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E9D5FF] px-6 py-4">
          <div className="flex items-center gap-2 text-xs text-[#4C3F5E]">
            <span className="font-semibold text-[#6B21A8]">{photo.category}</span>
            <span aria-hidden="true">·</span>
            <span>{photo.date}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau foto"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[#E9D5FF] bg-[#FAF5FF] text-[#3B0764] hover:bg-[#F3E8FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative bg-[#1E1030]">
          <img
            src={photo.src}
            alt={photo.alt}
            referrerPolicy="no-referrer"
            className="max-h-[65vh] w-full object-contain"
          />
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Foto sebelumnya"
            className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#3B0764]/90 text-[#FACC15] hover:bg-[#6B21A8] cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Foto berikutnya"
            className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#3B0764]/90 text-[#FACC15] hover:bg-[#6B21A8] cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <h3 id="lightbox-title" className="font-serif-display text-2xl font-semibold text-[#1E1030]">
            {photo.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4C3F5E]">{photo.caption}</p>
        </div>
      </div>
    </div>
  );
}

interface TeacherModalProps {
  teacher: TeacherProfile | null;
  onClose: () => void;
}

export function TeacherModal({ teacher, onClose }: TeacherModalProps) {
  useEffect(() => {
    if (!teacher) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [teacher, onClose]);

  if (!teacher) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1049]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border-t-4 border-t-[#FACC15] border border-[#E9D5FF] bg-[#FFFFFF] p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E9D5FF] pb-5">
          <div className="flex items-start gap-4">
            <img
              src={teacher.photo}
              alt={teacher.photoAlt}
              referrerPolicy="no-referrer"
              className="h-20 w-20 shrink-0 rounded-xl border border-[#E9D5FF] object-cover object-top"
            />
            <div>
              <p className="text-xs font-bold tracking-wider text-[#6B21A8] uppercase">
                {teacher.departmentLabel} · Mengajar sejak {teacher.sinceYear}
              </p>
              <h3
                id="teacher-modal-title"
                className="mt-1 font-serif-display text-2xl font-semibold text-[#1E1030] sm:text-3xl"
              >
                {teacher.name}
              </h3>
              <p className="mt-0.5 text-sm font-semibold text-[#4C3F5E]">{teacher.role}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil guru"
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-md border border-[#E9D5FF] bg-[#FAF5FF] text-[#3B0764] hover:bg-[#F3E8FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <p className="text-base leading-relaxed text-[#4C3F5E]">{teacher.fullBio}</p>

          <dl className="grid grid-cols-1 gap-4 rounded-md border border-[#E9D5FF] bg-[#FAF5FF] p-4 sm:grid-cols-2">
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#6B21A8]">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Pendidikan Terakhir</span>
              </dt>
              <dd className="mt-1 text-sm font-medium text-[#1E1030]">{teacher.education}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#6B21A8]">
                <Clock className="h-3.5 w-3.5" />
                <span>Jadwal Konsultasi Siswa/Wali</span>
              </dt>
              <dd className="mt-1 text-sm font-medium text-[#1E1030]">
                {teacher.consultationHours}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-[#6B21A8]">Bidang Pengampu</dt>
              <dd className="mt-1 text-sm font-semibold text-[#3B0764]">{teacher.subject}</dd>
            </div>
          </dl>

          <div>
            <h4 className="text-sm font-semibold text-[#1E1030]">Fokus Pembinaan Siswa</h4>
            <ul className="mt-3 space-y-2.5">
              {teacher.mentoringFocus.map((focus, idx) => (
                <li
                  key={focus}
                  className="flex items-baseline gap-3 border-b border-[#E9D5FF]/80 pb-2 text-sm text-[#4C3F5E] last:border-b-0"
                >
                  <span className="text-xs font-bold text-[#6B21A8] tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{focus}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-md bg-[#6B21A8] px-6 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#581C87] cursor-pointer"
            >
              Tutup Profil
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
