import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Images,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import {
  ACADEMIC_PROGRAMS,
  ADMISSION_STEPS,
  CALENDAR_EVENTS,
  COMMUNITY_QUOTES,
  EDUCATIONAL_PILLARS,
  GALLERY_PHOTOS,
  NEWS_ARTICLES,
  SCHOOL_IMAGES,
  TEACHER_PROFILES,
  WHY_CHOOSE_REASONS,
} from '../data/schoolData';
import type {
  AcademicProgram,
  CalendarEvent,
  GalleryPhoto,
  NewsArticle,
  PageRoute,
  TeacherProfile,
} from '../data/schoolData';
import { attachHeroParallax } from '../utils/scrollEffects';

interface PageBannerProps {
  eyebrow: string;
  title: string;
  description: string;
}

function PageBanner({ eyebrow, title, description }: PageBannerProps) {
  return (
    <section className="bg-[#3B0764] border-b-4 border-b-[#FACC15] text-[#FFFFFF]">
      <div className="mx-auto max-w-[1200px] px-6 py-14 lg:py-16">
        <p className="text-xs font-bold tracking-widest text-[#FDE047] uppercase">{eyebrow}</p>
        <h1 className="mt-2 font-serif-display text-4xl font-semibold leading-tight text-[#FFFFFF] sm:text-5xl text-balance">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#E9D5FF]">{description}</p>
      </div>
    </section>
  );
}

interface HomePageProps {
  onNavigate: (path: PageRoute) => void;
  onSelectPhoto: (photo: GalleryPhoto) => void;
  onSelectArticle: (article: NewsArticle) => void;
}

export function HomePage({ onNavigate, onSelectPhoto, onSelectArticle }: HomePageProps) {
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroBgRef = useRef<HTMLDivElement | null>(null);
  const heroCardRef = useRef<HTMLDivElement | null>(null);

  const [blogPage, setBlogPage] = useState(1);
  const [bannerEmail, setBannerEmail] = useState('');
  const [bannerStatus, setBannerStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    'idle',
  );
  const [bannerMessage, setBannerMessage] = useState('');

  const blogPerPage = 3;
  const totalBlogPages = Math.max(1, Math.ceil(NEWS_ARTICLES.length / blogPerPage));
  const visibleBlogArticles = NEWS_ARTICLES.slice(
    (blogPage - 1) * blogPerPage,
    blogPage * blogPerPage,
  );

  useEffect(() => {
    return attachHeroParallax(
      heroSectionRef.current,
      heroBgRef.current,
      heroCardRef.current,
    );
  }, []);

  const scrollToStudentLife = () => {
    const el = document.querySelector('#kehidupan-siswa-beranda');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleBannerSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setBannerStatus('loading');
    setBannerMessage('');

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: bannerEmail }),
      });
      const data = (await response.json()) as { ok?: boolean; message?: string; error?: string };

      if (!response.ok || !data.ok) {
        setBannerStatus('error');
        setBannerMessage(data.error || 'Masukkan alamat surel yang valid.');
        return;
      }

      setBannerStatus('success');
      setBannerMessage('Terima kasih! Alamat surel Anda telah terdaftar untuk buletin sekolah.');
      setBannerEmail('');
    } catch {
      setBannerStatus('error');
      setBannerMessage('Gagal terhubung ke server. Silakan coba kembali.');
    }
  };

  return (
    <div>
      {/* 1. Hero dengan JS Fixed-Background Scroll: Foto diam di tempat, hanya kotak ungu yang bergerak */}
      <section
        ref={heroSectionRef}
        className="relative overflow-hidden bg-[#2E1049]"
      >
        <div className="relative min-h-[520px] w-full lg:min-h-[620px]">
          <div
            ref={heroBgRef}
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            <img
              src={SCHOOL_IMAGES.aboutLibrary}
              alt="Siswa SMA Cendekia Nusantara belajar dan berdiskusi bersama di perpustakaan"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-[#2E1049]/25" />
          </div>

          <div className="relative z-10 mx-auto flex min-h-[520px] max-w-[1200px] items-end px-6 pt-20 pb-0 lg:min-h-[620px] lg:pt-28">
            <div
              ref={heroCardRef}
              className="w-full max-w-xl bg-[#3B0764] p-8 text-[#FFFFFF] shadow-xl sm:p-11 lg:p-12 border-t-4 border-t-[#FACC15] will-change-transform"
            >
              <h1 className="font-serif-display text-4xl font-semibold leading-[1.1] tracking-tight text-[#FFFFFF] sm:text-5xl text-balance">
                Membangun Masa Depan Cerah di SMA Cendekia Nusantara
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#E9D5FF]">
                Sekolah menengah atas modern tempat rasa ingin tahu, guru yang berdedikasi, dan
                komunitas sekolah yang hangat bersatu mendukung tumbuh kembang setiap siswa.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={scrollToStudentLife}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#FACC15] px-7 py-2.5 text-sm font-bold text-[#3B0764] transition-colors duration-150 hover:bg-[#FDE047] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FEF08A]"
                >
                  Jelajahi Kehidupan Siswa
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/berita')}
                  className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#FFFFFF] transition-colors hover:text-[#FDE047] hover:underline underline-offset-8 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Lihat Berita Terbaru
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Alasan Mengapa Keluarga Memilih Sekolah Ini */}
      <section className="relative z-10 border-b border-[#E9D5FF] bg-[#FFFFFF] py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="flex flex-col justify-between gap-6 border-b border-[#E9D5FF] pb-8 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-widest text-[#6B21A8] uppercase">
                Mengapa Keluarga Memilih Kami
              </p>
              <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#1E1030] sm:text-4xl text-balance">
                Sekolah yang Dibangun di Atas Rasa Ingin Tahu, Bimbingan, dan Kebersamaan
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#4C3F5E]">
                Orang tua mempercayakan pendidikan putra-putrinya kepada SMA Cendekia Nusantara
                karena standar akademik yang terjaga, kedekatan guru wali kelas, serta lingkungan
                belajar yang aman dan positif.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/tentang')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border-2 border-[#6B21A8] bg-[#FAF5FF] px-5 py-2 text-sm font-semibold text-[#6B21A8] transition-colors hover:bg-[#6B21A8] hover:text-[#FFFFFF] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Kenali Sekolah Kami</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_REASONS.map((reason) => (
              <div
                key={reason.number}
                className={`flex flex-col justify-between rounded-xl border border-[#E9D5FF] p-6 ${reason.accentBg} ${reason.accentBorder}`}
              >
                <div>
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-md text-xs font-bold tabular-nums ${reason.numberBg}`}
                  >
                    {reason.number}
                  </span>
                  <h3 className="mt-4 font-serif-display text-2xl font-semibold text-[#1E1030]">
                    {reason.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4C3F5E]">
                    {reason.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Kehidupan di Sekolah: Galeri Foto Kegiatan + Tombol Lihat Semua -> Halaman Galeri */}
      <section
        id="kehidupan-siswa-beranda"
        className="relative z-10 border-b border-[#E9D5FF] bg-[#FEFCE8] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-widest text-[#6B21A8] uppercase">
              Kehidupan di Sekolah
            </p>
            <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#1E1030] sm:text-4xl text-balance">
              Potret Kegiatan Siswa di Kelas, Laboratorium, dan Studio Seni
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#4C3F5E]">
              Simak keseharian siswa dalam kegiatan belajar, praktikum robotika, pameran seni rupa,
              hingga kejuaraan debat pelajar tingkat nasional.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GALLERY_PHOTOS.slice(0, 6).map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onSelectPhoto(photo)}
                className={`group relative overflow-hidden rounded-xl border border-[#E9D5FF] border-t-4 border-t-[#6B21A8] bg-[#FFFFFF] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B21A8] ${
                  index === 0 ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div
                  className={`w-full overflow-hidden bg-[#F3E8FF] ${
                    index === 0 ? 'aspect-[16/9]' : 'aspect-[4/3]'
                  }`}
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 bg-[#FFFFFF] border-t border-[#E9D5FF]">
                  <p className="text-xs font-bold text-[#6B21A8]">{photo.category}</p>
                  <h3 className="mt-0.5 font-serif-display text-xl font-semibold text-[#1E1030] group-hover:text-[#6B21A8] transition-colors">
                    {photo.title}
                  </h3>
                </div>
              </button>
            ))}
          </div>

          {/* Tombol Lihat Semua -> Membuka Halaman Galeri */}
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate('/galeri')}
              className="inline-flex min-h-[46px] items-center gap-2.5 rounded-full bg-[#6B21A8] px-8 py-3 text-sm font-semibold text-[#FFFFFF] shadow-xs transition-colors duration-150 hover:bg-[#581C87] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B21A8]"
            >
              <Images className="h-4 w-4 text-[#FACC15]" />
              <span>Lihat Semua</span>
              <ArrowRight className="h-4 w-4 text-[#FACC15]" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. Blog Sekolah Kami: Judul Tengah, Subjudul, Tombol Baca Semua -> /berita, Grid 3 Kartu Foto + Paginasi */}
      <section className="relative z-10 border-b border-[#E9D5FF] bg-[#FFFFFF] py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-serif-display text-4xl font-semibold tracking-tight text-[#1E1030] sm:text-5xl">
              Blog Sekolah Kami
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#4C3F5E]">
              Kenali lebih dekat kehidupan sekolah, agenda, serta kabar terbaru dari SMA Cendekia
              Nusantara
            </p>
            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={() => onNavigate('/berita')}
                className="inline-flex min-h-[46px] min-w-[168px] items-center justify-center rounded-full border-2 border-[#3B0764] bg-[#FFFFFF] px-8 py-2.5 text-sm font-semibold text-[#3B0764] transition-colors duration-150 hover:bg-[#3B0764] hover:text-[#FACC15] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B21A8]"
              >
                Baca Semua
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-3">
            {visibleBlogArticles.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onSelectArticle(article)}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E9D5FF] border-t-4 border-t-[#6B21A8] bg-[#FAF5FF] text-left transition-colors hover:border-[#6B21A8] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B21A8]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#E9D5FF] bg-[#F3E8FF]">
                  <img
                    src={article.image}
                    alt={article.imageAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="font-serif-display text-xl font-semibold leading-snug text-[#1E1030] transition-colors group-hover:text-[#6B21A8]">
                      {article.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#4C3F5E]">
                      {article.excerpt}
                    </p>
                  </div>
                  <p className="mt-4 text-xs font-semibold text-[#6B21A8] tabular-nums">
                    {article.date}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Kontrol Paginasi < 1 2 > */}
          {totalBlogPages > 1 && (
            <nav
              aria-label="Navigasi halaman blog sekolah"
              className="mt-10 flex items-center justify-center gap-3"
            >
              <button
                type="button"
                aria-label="Halaman blog sebelumnya"
                disabled={blogPage === 1}
                onClick={() => setBlogPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#3B0764] transition-colors hover:bg-[#F3E8FF] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {Array.from({ length: totalBlogPages }, (_, idx) => idx + 1).map((pageNum) => {
                const isCurrent = pageNum === blogPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={() => setBlogPage(pageNum)}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-md text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#3B0764] text-[#FACC15]'
                        : 'text-[#6B21A8] hover:bg-[#F3E8FF]'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                aria-label="Halaman blog berikutnya"
                disabled={blogPage === totalBlogPages}
                onClick={() => setBlogPage((p) => Math.min(totalBlogPages, p + 1))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#3B0764] transition-colors hover:bg-[#F3E8FF] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </div>
      </section>

      {/* 5. Bagian Berlangganan Buletin Sekolah sebelum Footer (latar cream lembut #FEFCE8) */}
      <section className="relative z-10 border-t border-[#E9D5FF] bg-[#FEFCE8] py-16 text-[#1E1030] lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <h2 className="font-serif-display text-4xl font-semibold tracking-tight text-[#3B0764] sm:text-5xl text-balance">
                Berlangganan buletin kami
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-[#4C3F5E]">
                Tetap terhubung dengan agenda mendatang, berita sekolah, prestasi siswa, dan
                pengumuman penting. Daftar untuk menerima kabar terbaru dari SMA Cendekia Nusantara
                langsung di kotak masuk Anda.
              </p>
            </div>

            <div className="lg:col-span-6">
              <form onSubmit={handleBannerSubscribe} className="max-w-lg space-y-4">
                <div>
                  <label
                    htmlFor="landing-newsletter-email"
                    className="block text-sm font-semibold text-[#3B0764]"
                  >
                    Surel
                  </label>
                  <input
                    id="landing-newsletter-email"
                    type="email"
                    required
                    value={bannerEmail}
                    onChange={(e) => setBannerEmail(e.target.value)}
                    placeholder="Alamat surel Anda"
                    className="mt-2 min-h-[48px] w-full rounded-lg border border-[#E9D5FF] bg-[#FFFFFF] px-4 py-3 text-sm text-[#1E1030] placeholder:text-[#4C3F5E]/65 focus:border-[#6B21A8] focus:outline-2 focus:outline-offset-2 focus:outline-[#6B21A8]"
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={bannerStatus === 'loading'}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#3B0764] px-8 py-2.5 text-sm font-bold text-[#FACC15] transition-colors duration-150 hover:bg-[#581C87] disabled:opacity-70 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B21A8]"
                  >
                    {bannerStatus === 'loading' ? 'Mengirim...' : 'Kirim'}
                  </button>
                </div>

                {bannerMessage && (
                  <p
                    role="status"
                    className={`text-sm font-semibold ${
                      bannerStatus === 'error' ? 'text-[#6B21A8]' : 'text-[#3B0764]'
                    }`}
                  >
                    {bannerMessage}
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

interface AboutPageProps {
  onSelectProgram: (program: AcademicProgram) => void;
  onSelectTeacher: (teacher: TeacherProfile) => void;
}

const TEACHER_DEPT_TABS = [
  { id: 'all', label: 'Semua Guru' },
  { id: 'pimpinan', label: 'Pimpinan & BK' },
  { id: 'ipa', label: 'IPA & Matematika' },
  { id: 'ips', label: 'IPS & Humaniora' },
  { id: 'seni-bahasa', label: 'Bahasa & Seni' },
] as const;

const DIVISION_TABS = [
  { id: 'all', label: 'Semua Peminatan' },
  { id: 'ipa', label: 'IPA & Teknologi' },
  { id: 'seni', label: 'Seni & Desain' },
  { id: 'ips', label: 'IPS & Humaniora' },
  { id: 'bahasa', label: 'Bahasa & Sastra' },
] as const;

const PILLAR_BADGES = [
  'bg-[#6B21A8] text-[#FFFFFF]',
  'bg-[#FACC15] text-[#3B0764]',
  'bg-[#3B0764] text-[#FDE047]',
];

const PROGRAM_ACCENTS: Record<
  AcademicProgram['division'],
  { topBar: string; labelColor: string; headerBg: string; ctaColor: string }
> = {
  ipa: {
    topBar: 'border-t-4 border-t-[#FACC15]',
    labelColor: 'text-[#6B21A8]',
    headerBg: 'bg-[#FEF9C3]',
    ctaColor: 'text-[#6B21A8]',
  },
  seni: {
    topBar: 'border-t-4 border-t-[#7E22CE]',
    labelColor: 'text-[#6B21A8]',
    headerBg: 'bg-[#F3E8FF]',
    ctaColor: 'text-[#6B21A8]',
  },
  ips: {
    topBar: 'border-t-4 border-t-[#EAB308]',
    labelColor: 'text-[#3B0764]',
    headerBg: 'bg-[#FEFCE8]',
    ctaColor: 'text-[#3B0764]',
  },
  bahasa: {
    topBar: 'border-t-4 border-t-[#6B21A8]',
    labelColor: 'text-[#6B21A8]',
    headerBg: 'bg-[#FAF5FF]',
    ctaColor: 'text-[#6B21A8]',
  },
};

export function AboutPage({ onSelectProgram, onSelectTeacher }: AboutPageProps) {
  const [activeDivision, setActiveDivision] = useState<string>('all');
  const [activeTeacherDept, setActiveTeacherDept] = useState<string>('all');

  const filteredPrograms =
    activeDivision === 'all'
      ? ACADEMIC_PROGRAMS
      : ACADEMIC_PROGRAMS.filter((p) => p.division === activeDivision);

  const filteredTeachers =
    activeTeacherDept === 'all'
      ? TEACHER_PROFILES
      : TEACHER_PROFILES.filter((t) => t.department === activeTeacherDept);

  return (
    <div>
      <PageBanner
        eyebrow="Tentang SMA Cendekia Nusantara · Berdiri 1984"
        title="Tradisi Pendidikan, Riset, dan Karakter"
        description="Mengenal visi pendidikan kami, sambutan Kepala Sekolah, profil pimpinan & dewan guru, empat kelompok peminatan kurikulum, serta suara orang tua dan alumni."
      />

      {/* Sambutan Kepala Sekolah & Pilar */}
      <section className="border-b border-[#E9D5FF] bg-[#FFFFFF] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col lg:col-span-6">
              <div className="relative flex-1 overflow-hidden rounded-xl border border-[#E9D5FF] bg-[#F3E8FF]">
                <img
                  src={SCHOOL_IMAGES.heroCampus}
                  alt="Pelataran gedung utama SMA Cendekia Nusantara pada sore hari"
                  referrerPolicy="no-referrer"
                  className="h-full min-h-[320px] w-full object-cover"
                />
              </div>
              <p className="mt-3 font-serif-display text-sm italic text-[#6B21A8]">
                Fig. 01 — Pelataran utama dan selasar gedung belajar SMA Cendekia Nusantara.
              </p>
            </div>

            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#6B21A8] uppercase">
                  Sambutan Kepala Sekolah
                </p>
                <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#1E1030] sm:text-4xl">
                  Mendidik Generasi Kritis Sejak 1984
                </h2>
                <p className="mt-4 text-base leading-relaxed text-[#4C3F5E]">
                  Di SMA Cendekia Nusantara, ruang kelas dirancang sebagai forum diskusi dan
                  laboratorium praktik. Ukuran kelas yang terjaga membuat setiap guru mengenal
                  potensi dan karakter tiap siswa secara utuh.
                </p>

                <div className="mt-6 rounded-lg border-t-4 border-t-[#FACC15] bg-[#3B0764] p-6 text-[#FFFFFF]">
                  <p className="font-serif-display text-xl italic leading-relaxed text-[#FEF08A]">
                    “Sekolah yang baik bukan hanya menyiapkan siswa lulus ujian akhir, tetapi
                    menumbuhkan keberanian berpikir dan kepekaan nurani sepanjang hidup.”
                  </p>
                  <p className="mt-2.5 text-xs font-medium text-[#E9D5FF]">
                    Dra. Ratna Maheswari, M.Pd. · Kepala SMA Cendekia Nusantara
                  </p>
                </div>
              </div>

              <div className="mt-7 space-y-4">
                {EDUCATIONAL_PILLARS.map((pillar, idx) => (
                  <div
                    key={pillar.index}
                    className="flex items-start gap-4 rounded-lg border border-[#E9D5FF] bg-[#FAF5FF] p-4"
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                        PILLAR_BADGES[idx % PILLAR_BADGES.length]
                      }`}
                    >
                      {pillar.index}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-[#1E1030]">{pillar.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#4C3F5E]">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Profil Pimpinan & Dewan Guru */}
      <section className="border-b border-[#E9D5FF] bg-[#F3E8FF] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="flex flex-col justify-between gap-6 border-b border-[#E9D5FF] pb-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-widest text-[#6B21A8] uppercase">
                Tenaga Pendidik & Pimpinan Sekolah
              </p>
              <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#1E1030] sm:text-4xl">
                Profil Pimpinan & Dewan Guru
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#4C3F5E]">
                Kenali pimpinan sekolah, koordinator bidang studi, serta guru pembina yang
                mendampingi kegiatan akademik dan riset siswa setiap hari.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter bidang dewan guru"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E9D5FF] bg-[#FFFFFF] p-1"
            >
              {TEACHER_DEPT_TABS.map((tab) => {
                const isActive = activeTeacherDept === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTeacherDept(tab.id)}
                    className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#6B21A8] text-[#FFFFFF]'
                        : 'text-[#4C3F5E] hover:bg-[#F3E8FF] hover:text-[#3B0764]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredTeachers.map((teacher, idx) => {
              const isYellowTop = idx % 2 === 1;
              return (
                <button
                  key={teacher.id}
                  type="button"
                  onClick={() => onSelectTeacher(teacher)}
                  className={`group flex flex-col overflow-hidden rounded-xl border border-[#E9D5FF] bg-[#FFFFFF] text-left transition-colors hover:border-[#6B21A8] cursor-pointer ${
                    isYellowTop
                      ? 'border-t-4 border-t-[#FACC15]'
                      : 'border-t-4 border-t-[#6B21A8]'
                  }`}
                >
                  <div className="aspect-square w-full overflow-hidden border-b border-[#E9D5FF] bg-[#FAF5FF]">
                    <img
                      src={teacher.photo}
                      alt={teacher.photoAlt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs font-bold text-[#6B21A8]">
                        {teacher.departmentLabel} · Sejak {teacher.sinceYear}
                      </p>
                      <h3 className="mt-1 font-serif-display text-xl font-semibold text-[#1E1030] transition-colors group-hover:text-[#6B21A8]">
                        {teacher.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-[#4C3F5E]">
                        {teacher.role}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-[#4C3F5E]">
                        {teacher.shortBio}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-[#E9D5FF] pt-4">
                      <p className="text-xs text-[#4C3F5E]">{teacher.education}</p>
                      <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B21A8]">
                        <span>Lihat Profil & Jam Konsultasi</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Peminatan Akademik */}
      <section className="border-b border-[#E9D5FF] bg-[#FEFCE8] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="flex flex-col justify-between gap-6 border-b border-[#EAB308]/40 pb-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-widest text-[#6B21A8] uppercase">
                Kurikulum & Peminatan
              </p>
              <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#1E1030] sm:text-4xl">
                Empat Kelompok Peminatan Unggulan
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Filter kelompok peminatan"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E9D5FF] bg-[#FFFFFF] p-1"
            >
              {DIVISION_TABS.map((tab) => {
                const isActive = activeDivision === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveDivision(tab.id)}
                    className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#6B21A8] text-[#FFFFFF]'
                        : 'text-[#4C3F5E] hover:bg-[#F3E8FF] hover:text-[#3B0764]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {filteredPrograms.map((program) => {
              const accent = PROGRAM_ACCENTS[program.division];
              return (
                <button
                  key={program.id}
                  type="button"
                  onClick={() => onSelectProgram(program)}
                  className={`group flex flex-col overflow-hidden rounded-xl border border-[#E9D5FF] bg-[#FFFFFF] text-left transition-colors hover:border-[#6B21A8] cursor-pointer ${accent.topBar}`}
                >
                  {program.image ? (
                    <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E9D5FF] bg-[#F3E8FF]">
                      <img
                        src={program.image}
                        alt={program.imageAlt || program.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                  ) : (
                    <div
                      className={`flex items-center justify-between border-b border-[#E9D5FF] px-6 py-5 ${accent.headerBg}`}
                    >
                      <span className={`text-xs font-bold tracking-wider ${accent.labelColor}`}>
                        {program.code}
                      </span>
                      <BookOpen className={`h-4 w-4 ${accent.labelColor}`} />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      {program.image && (
                        <p className={`text-xs font-bold tracking-wider ${accent.labelColor}`}>
                          {program.code}
                        </p>
                      )}
                      <h3 className="mt-1.5 font-serif-display text-2xl font-semibold text-[#1E1030] group-hover:text-[#6B21A8] transition-colors">
                        {program.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#4C3F5E]">
                        {program.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-[#E9D5FF] pt-4 text-xs text-[#4C3F5E]">
                      <span className="tabular-nums">{program.credits}</span>
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${accent.ctaColor}`}>
                        <span>Lihat Silabus</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Suara Komunitas */}
      <section className="bg-[#FAF5FF] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <p className="text-xs font-bold tracking-widest text-[#6B21A8] uppercase">
            Kata Mereka
          </p>
          <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#1E1030] sm:text-4xl">
            Pengalaman Siswa, Orang Tua, dan Alumni
          </h2>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {COMMUNITY_QUOTES.map((item, idx) => {
              const cardThemes = [
                'border-t-4 border-t-[#6B21A8] bg-[#FFFFFF]',
                'border-t-4 border-t-[#FACC15] bg-[#FEFCE8]',
                'border-t-4 border-t-[#7E22CE] bg-[#FFFFFF]',
              ];
              return (
                <figure
                  key={item.id}
                  className={`flex flex-col justify-between rounded-lg border border-[#E9D5FF] p-6 ${
                    cardThemes[idx % cardThemes.length]
                  }`}
                >
                  <blockquote className="font-serif-display text-xl italic leading-relaxed text-[#1E1030]">
                    “{item.quote}”
                  </blockquote>
                  <figcaption className="mt-6 border-t border-[#E9D5FF] pt-4">
                    <p className="text-sm font-semibold text-[#1E1030]">{item.name}</p>
                    <p className="text-xs font-semibold text-[#6B21A8]">{item.role}</p>
                    <p className="mt-0.5 text-xs text-[#4C3F5E]">{item.cohort}</p>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

interface NewsPageProps {
  onSelectArticle: (article: NewsArticle) => void;
}

const NEWS_FILTERS = ['Semua', 'Prestasi', 'Akademik', 'Kegiatan', 'Pengumuman'] as const;

export function NewsPage({ onSelectArticle }: NewsPageProps) {
  const [newsFilter, setNewsFilter] = useState<string>('Semua');

  const filteredNews =
    newsFilter === 'Semua'
      ? NEWS_ARTICLES
      : NEWS_ARTICLES.filter((n) => n.category === newsFilter);

  const leadArticle = filteredNews[0] || NEWS_ARTICLES[0];
  const restArticles = filteredNews.slice(1);

  return (
    <div>
      <PageBanner
        eyebrow="Warta Sekolah"
        title="Berita, Prestasi & Pengumuman"
        description="Kabar terbaru dari ruang belajar, laboratorium IPA, studio seni rupa, serta kejuaraan pelajar tingkat nasional."
      />

      <section className="bg-[#FAF5FF] py-14 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E9D5FF] pb-6">
            <h2 className="font-serif-display text-2xl font-semibold text-[#1E1030]">
              Jelajahi Berita
            </h2>
            <div
              role="tablist"
              aria-label="Filter kategori berita"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E9D5FF] bg-[#FFFFFF] p-1"
            >
              {NEWS_FILTERS.map((cat) => {
                const isActive = newsFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setNewsFilter(cat)}
                    className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#6B21A8] text-[#FFFFFF]'
                        : 'text-[#4C3F5E] hover:text-[#3B0764]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Berita Utama */}
          <div className="mt-10">
            <button
              type="button"
              onClick={() => onSelectArticle(leadArticle)}
              className="group grid w-full grid-cols-1 overflow-hidden rounded-xl border border-[#E9D5FF] border-t-4 border-t-[#FACC15] bg-[#FFFFFF] text-left transition-colors hover:border-[#6B21A8] lg:grid-cols-12 cursor-pointer"
            >
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#E9D5FF] bg-[#F3E8FF] lg:col-span-6 lg:aspect-auto lg:min-h-[340px] lg:border-r lg:border-b-0">
                <img
                  src={leadArticle.image}
                  alt={leadArticle.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4C3F5E]">
                    <span className="font-bold text-[#6B21A8]">{leadArticle.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadArticle.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadArticle.readTime}</span>
                  </div>
                  <h3 className="mt-3 font-serif-display text-3xl font-semibold text-[#1E1030] transition-colors group-hover:text-[#6B21A8]">
                    {leadArticle.title}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-[#4C3F5E]">
                    {leadArticle.excerpt}
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-[#E9D5FF] pt-4">
                  <span className="text-xs font-medium text-[#4C3F5E]">{leadArticle.author}</span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B21A8]">
                    <span>Baca Selengkapnya</span>
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Semua Berita Lainnya (Setiap kartu memiliki foto) */}
          {restArticles.length > 0 && (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {restArticles.map((article, idx) => {
                const topAccents = [
                  'bg-[#FFFFFF] border-t-4 border-t-[#6B21A8]',
                  'bg-[#FEFCE8] border-t-4 border-t-[#FACC15]',
                  'bg-[#FFFFFF] border-t-4 border-t-[#7E22CE]',
                ];
                return (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className={`group flex flex-col overflow-hidden rounded-xl border border-[#E9D5FF] text-left transition-colors hover:border-[#6B21A8] cursor-pointer ${
                      topAccents[idx % topAccents.length]
                    }`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#E9D5FF] bg-[#F3E8FF]">
                      <img
                        src={article.image}
                        alt={article.imageAlt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#4C3F5E]">
                          <span className="font-bold text-[#6B21A8]">{article.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{article.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{article.readTime}</span>
                        </div>
                        <h4 className="mt-2 font-serif-display text-2xl font-semibold text-[#1E1030] transition-colors group-hover:text-[#6B21A8]">
                          {article.title}
                        </h4>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#4C3F5E]">
                          {article.excerpt}
                        </p>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[#E9D5FF] pt-4 text-xs">
                        <span className="font-medium text-[#4C3F5E]">{article.author}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#6B21A8]">
                          <span>Baca</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

interface AdmissionsPageProps {
  preselectedProgram: string;
}

interface SubmissionReceipt {
  referenceCode: string;
  studentName: string;
  programTrack: string;
  message: string;
}

const STEP_COLORS = [
  'bg-[#6B21A8] text-[#FFFFFF]',
  'bg-[#FACC15] text-[#3B0764]',
  'bg-[#3B0764] text-[#FDE047]',
];

export function AdmissionsPage({ preselectedProgram }: AdmissionsPageProps) {
  const [studentName, setStudentName] = useState('');
  const [parentName, setParentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [programTrack, setProgramTrack] = useState(
    preselectedProgram || ACADEMIC_PROGRAMS[0].title,
  );
  const [entryGrade, setEntryGrade] = useState('Kelas X (Siswa Baru)');
  const [requestCampusTour, setRequestCampusTour] = useState(true);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);

  useEffect(() => {
    if (preselectedProgram) {
      setProgramTrack(preselectedProgram);
    }
  }, [preselectedProgram]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/admissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName,
          parentName,
          email,
          phone,
          programTrack,
          entryGrade,
          requestCampusTour,
          notes,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        referenceCode?: string;
        message?: string;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        setErrorMessage(data.error || 'Terjadi kendala saat mengirim formulir PPDB.');
        return;
      }

      setReceipt({
        referenceCode: data.referenceCode || 'CN-2027-1001',
        studentName,
        programTrack,
        message:
          data.message ||
          'Pengajuan PPDB berhasil dicatat oleh Panitia Penerimaan SMA Cendekia Nusantara.',
      });
    } catch {
      setErrorMessage('Koneksi terputus. Silakan periksa sambungan internet Anda dan coba kembali.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setStudentName('');
    setParentName('');
    setEmail('');
    setPhone('');
    setNotes('');
    setErrorMessage('');
    setReceipt(null);
  };

  return (
    <div>
      <PageBanner
        eyebrow="PPDB Tahun Ajaran 2027/2028"
        title="Penerimaan Peserta Didik Baru"
        description="Pelajari tiga tahap seleksi masuk yang transparan, informasi beasiswa prestasi, serta formulir pendaftaran dan tur sekolah daring."
      />

      <section className="bg-[#F3E8FF] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Kiri: Alur PPDB + Beasiswa */}
            <div className="lg:col-span-5">
              <h2 className="font-serif-display text-3xl font-semibold text-[#1E1030]">
                Alur Pendaftaran Tiga Tahap
              </h2>
              <div className="mt-6 space-y-4">
                {ADMISSION_STEPS.map((step, idx) => (
                  <div
                    key={step.number}
                    className="rounded-lg border border-[#E9D5FF] bg-[#FFFFFF] p-5"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                          STEP_COLORS[idx % STEP_COLORS.length]
                        }`}
                      >
                        {step.number}
                      </span>
                      <span className="text-xs font-medium text-[#6B21A8]">{step.timeframe}</span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-[#1E1030]">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4C3F5E]">
                      {step.description}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-lg border border-[#EAB308] bg-[#FEF9C3] p-5">
                <div className="flex items-center gap-2.5 text-sm font-bold text-[#3B0764]">
                  <GraduationCap className="h-4 w-4 text-[#6B21A8]" />
                  <span>Beasiswa Prestasi & Keringanan Biaya</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#1E1030]">
                  Tersedia beasiswa penuh hingga parsial bagi calon siswa dengan prestasi akademik
                  (OSN/KIR), seni rupa, musik, olahraga, maupun aktif di OSIS.
                </p>
              </div>
            </div>

            {/* Kanan: Formulir PPDB */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border-t-4 border-t-[#FACC15] border border-[#E9D5FF] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
                <div className="border-b border-[#E9D5FF] pb-5">
                  <h3 className="font-serif-display text-2xl font-semibold text-[#1E1030]">
                    Formulir Pendaftaran PPDB & Tur Sekolah
                  </h3>
                  <p className="mt-1 text-sm text-[#4C3F5E]">
                    Dapatkan nomor registrasi awal dan konfirmasi jadwal kunjungan sekolah secara
                    langsung.
                  </p>
                </div>

                {receipt ? (
                  <div className="mt-6 space-y-5 rounded-lg border border-[#EAB308] bg-[#FEF9C3] p-6">
                    <div className="flex items-center gap-2.5 text-sm font-bold text-[#3B0764]">
                      <Check className="h-5 w-5" />
                      <span>Pendaftaran Berhasil Dicatat</span>
                    </div>
                    <p className="text-sm leading-relaxed text-[#1E1030]">{receipt.message}</p>
                    <dl className="grid grid-cols-1 gap-3 border-y border-[#EAB308]/40 py-4 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-[#4C3F5E]">Nomor Registrasi</dt>
                        <dd className="mt-0.5 font-bold text-[#6B21A8] tabular-nums">
                          {receipt.referenceCode}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#4C3F5E]">Nama Calon Siswa</dt>
                        <dd className="mt-0.5 font-medium text-[#1E1030]">{receipt.studentName}</dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-[#4C3F5E]">Peminatan yang Dipilih</dt>
                        <dd className="mt-0.5 font-medium text-[#1E1030]">
                          {receipt.programTrack}
                        </dd>
                      </div>
                    </dl>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="min-h-[42px] rounded-md bg-[#6B21A8] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#581C87] cursor-pointer"
                    >
                      Daftarkan Siswa Lain
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                    {errorMessage && (
                      <div
                        role="alert"
                        className="rounded-md border-2 border-[#3B0764] bg-[#FEF9C3] px-4 py-3 text-sm font-semibold text-[#3B0764]"
                      >
                        Perhatian: {errorMessage}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="student-name"
                          className="block text-xs font-semibold text-[#1E1030]"
                        >
                          Nama Lengkap Calon Siswa
                        </label>
                        <input
                          id="student-name"
                          type="text"
                          required
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder="Contoh: Bima Pratama"
                          className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] placeholder:text-[#6B21A8]/55 focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="parent-name"
                          className="block text-xs font-semibold text-[#1E1030]"
                        >
                          Nama Orang Tua / Wali
                        </label>
                        <input
                          id="parent-name"
                          type="text"
                          required
                          value={parentName}
                          onChange={(e) => setParentName(e.target.value)}
                          placeholder="Contoh: Ibu Kartika Dewi"
                          className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] placeholder:text-[#6B21A8]/55 focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="admission-email"
                          className="block text-xs font-semibold text-[#1E1030]"
                        >
                          Alamat Surel Aktif
                        </label>
                        <input
                          id="admission-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="keluarga@surel.id"
                          className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] placeholder:text-[#6B21A8]/55 focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admission-phone"
                          className="block text-xs font-semibold text-[#1E1030]"
                        >
                          Nomor WhatsApp / Telepon
                        </label>
                        <input
                          id="admission-phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0812-3456-7890"
                          className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] placeholder:text-[#6B21A8]/55 focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="program-track"
                          className="block text-xs font-semibold text-[#1E1030]"
                        >
                          Kelompok Peminatan Utama
                        </label>
                        <select
                          id="program-track"
                          value={programTrack}
                          onChange={(e) => setProgramTrack(e.target.value)}
                          className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                        >
                          {ACADEMIC_PROGRAMS.map((prog) => (
                            <option key={prog.id} value={prog.title}>
                              {prog.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="entry-grade"
                          className="block text-xs font-semibold text-[#1E1030]"
                        >
                          Jenjang Pendaftaran
                        </label>
                        <select
                          id="entry-grade"
                          value={entryGrade}
                          onChange={(e) => setEntryGrade(e.target.value)}
                          className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                        >
                          <option value="Kelas X (Siswa Baru)">Kelas X (Siswa Baru)</option>
                          <option value="Kelas XI (Pindahan)">Kelas XI (Pindahan)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="notes" className="block text-xs font-semibold text-[#1E1030]">
                        Minat Ekstrakurikuler atau Pertanyaan Tambahan
                      </label>
                      <textarea
                        id="notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Ceritakan minat ekstrakurikuler (KIR, debat, seni, basket, paduan suara) atau pertanyaan beasiswa..."
                        className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] placeholder:text-[#6B21A8]/55 focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                      />
                    </div>

                    <label className="flex min-h-[40px] items-center gap-3 text-sm text-[#4C3F5E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={requestCampusTour}
                        onChange={(e) => setRequestCampusTour(e.target.checked)}
                        className="h-4 w-4 rounded border-[#E9D5FF] accent-[#6B21A8]"
                      />
                      <span>Jadwalkan tur sekolah bersama orang tua pada hari Rabu atau Sabtu</span>
                    </label>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#6B21A8] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#581C87] disabled:opacity-60 sm:w-auto cursor-pointer"
                      >
                        <span>{submitting ? 'Mengirim...' : 'Kirim Formulir PPDB'}</span>
                        <ArrowRight className="h-4 w-4 text-[#FACC15]" />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

interface EventsPageProps {
  savedEventIds: string[];
  onSelectEvent: (event: CalendarEvent) => void;
}

export function EventsPage({ savedEventIds, onSelectEvent }: EventsPageProps) {
  return (
    <div>
      <PageBanner
        eyebrow="Kalender Akademik"
        title="Agenda & Kegiatan Sekolah"
        description="Jadwal Open House PPDB, pentas seni budaya, ekspo robotika, serta batas waktu penting semester berjalan."
      />

      <section className="bg-[#FEFCE8] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {CALENDAR_EVENTS.map((evt, idx) => {
              const isSaved = savedEventIds.includes(evt.id);
              const cardBorder =
                idx % 2 === 0 ? 'border-t-4 border-t-[#6B21A8]' : 'border-t-4 border-t-[#FACC15]';
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => onSelectEvent(evt)}
                  className={`group flex items-start gap-5 rounded-xl border border-[#E9D5FF] bg-[#FFFFFF] p-6 text-left transition-colors hover:border-[#6B21A8] cursor-pointer ${cardBorder}`}
                >
                  <div className="flex w-16 shrink-0 flex-col items-center rounded-lg bg-[#3B0764] py-3 text-center text-[#FFFFFF]">
                    <span className="font-serif-display text-2xl font-bold leading-none text-[#FACC15] tabular-nums">
                      {evt.day}
                    </span>
                    <span className="mt-1 text-xs font-bold tracking-wider text-[#E9D5FF]">
                      {evt.month}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4C3F5E]">
                      <span className="font-bold text-[#6B21A8]">{evt.category}</span>
                      {isSaved && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#3B0764]">
                            <Check className="h-3.5 w-3.5" />
                            Tersimpan
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-serif-display text-2xl font-semibold text-[#1E1030] group-hover:text-[#6B21A8] transition-colors">
                      {evt.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4C3F5E]">
                      {evt.description}
                    </p>
                    <p className="mt-3 text-xs font-medium text-[#6B21A8]">
                      {evt.time} · {evt.location}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

interface GalleryPageProps {
  onSelectPhoto: (photo: GalleryPhoto) => void;
}

const GALLERY_CATEGORIES = [
  'Semua',
  'Lingkungan Sekolah',
  'Kelas & Lab',
  'Studio Seni',
  'Kegiatan Siswa',
] as const;

export function GalleryPage({ onSelectPhoto }: GalleryPageProps) {
  const [filter, setFilter] = useState<string>('Semua');

  const photos =
    filter === 'Semua'
      ? GALLERY_PHOTOS
      : GALLERY_PHOTOS.filter((p) => p.category === filter);

  return (
    <div>
      <PageBanner
        eyebrow="Galeri Dokumentasi Sekolah"
        title="Potret Kehidupan Siswa"
        description="Kumpulan foto kegiatan belajar di kelas, laboratorium IPA dan robotika, studio seni rupa, hingga perlombaan siswa di SMA Cendekia Nusantara."
      />

      <section className="bg-[#FAF5FF] py-14 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E9D5FF] pb-6">
            <p className="text-sm font-medium text-[#4C3F5E] tabular-nums">
              Menampilkan {photos.length} foto kegiatan · Klik foto untuk memperbesar
            </p>
            <div
              role="tablist"
              aria-label="Filter galeri foto"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E9D5FF] bg-[#FFFFFF] p-1"
            >
              {GALLERY_CATEGORIES.map((cat) => {
                const isActive = filter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilter(cat)}
                    className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#6B21A8] text-[#FFFFFF]'
                        : 'text-[#4C3F5E] hover:text-[#3B0764]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onSelectPhoto(photo)}
                className="group overflow-hidden rounded-xl border border-[#E9D5FF] border-t-4 border-t-[#FACC15] bg-[#FFFFFF] text-left transition-colors hover:border-[#6B21A8] cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3E8FF]">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs text-[#4C3F5E]">
                    <span className="font-bold text-[#6B21A8]">{photo.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{photo.date}</span>
                  </div>
                  <h3 className="mt-1.5 font-serif-display text-xl font-semibold text-[#1E1030] group-hover:text-[#6B21A8] transition-colors">
                    {photo.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#4C3F5E]">{photo.caption}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Kunjungan Sekolah & PPDB');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || !message.trim()) return;
    setSent(true);
  };

  return (
    <div>
      <PageBanner
        eyebrow="Hubungi Kami"
        title="Kontak & Lokasi SMA Cendekia Nusantara"
        description="Hubungi Bagian Tata Usaha, Panitia PPDB, atau Bimbingan Konseling untuk penjadwalan kunjungan sekolah dan informasi orang tua."
      />

      <section className="bg-[#FAF5FF] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-xl border border-[#E9D5FF] border-t-4 border-t-[#6B21A8] bg-[#FFFFFF] p-6">
                <h2 className="font-serif-display text-2xl font-semibold text-[#1E1030]">
                  Alamat & Jam Layanan
                </h2>
                <div className="mt-5 space-y-4 text-sm text-[#4C3F5E]">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6B21A8]" />
                    <span>Jl. Kemang Timur Raya No. 48, Jakarta Selatan 12730</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 shrink-0 text-[#6B21A8]" />
                    <span className="tabular-nums">(021) 719-4820 · Tata Usaha & PPDB</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 shrink-0 text-[#6B21A8]" />
                    <span>ppdb@cendekianusantara.sch.id</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 shrink-0 text-[#6B21A8]" />
                    <span>Senin – Jumat: 07.00 – 16.00 WIB · Sabtu: 08.30 – 12.30 WIB</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#FEF9C3] border border-[#EAB308] p-6">
                <h3 className="font-serif-display text-xl font-semibold text-[#3B0764]">
                  Jadwal Kunjungan Orang Tua Mingguan
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#1E1030]">
                  Tur pengenalan lingkungan sekolah bersama tim guru dilaksanakan setiap hari Rabu
                  pukul 09.00 WIB dan hari Sabtu pukul 09.30 WIB.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-xl border border-[#E9D5FF] border-t-4 border-t-[#FACC15] bg-[#FFFFFF] p-6 sm:p-8">
                <h2 className="font-serif-display text-2xl font-semibold text-[#1E1030]">
                  Kirim Pesan ke Tata Usaha
                </h2>
                {sent ? (
                  <div className="mt-6 rounded-lg border border-[#EAB308] bg-[#FEF9C3] p-6">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#3B0764]">
                      <Check className="h-5 w-5" />
                      <span>Pesan Terkirim</span>
                    </div>
                    <p className="mt-2 text-sm text-[#1E1030]">
                      Terima kasih, {name}. Staf tata usaha kami akan membalas ke surel {email} pada
                      hari kerja berikutnya.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setName('');
                        setEmail('');
                        setMessage('');
                        setSent(false);
                      }}
                      className="mt-4 min-h-[40px] rounded-md bg-[#6B21A8] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#581C87] cursor-pointer"
                    >
                      Kirim Pesan Lain
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="mt-6 space-y-5">
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-semibold text-[#1E1030]"
                        >
                          Nama Lengkap
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Nama Anda"
                          className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-semibold text-[#1E1030]"
                        >
                          Alamat Surel
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="nama@surel.id"
                          className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-topic"
                        className="block text-xs font-semibold text-[#1E1030]"
                      >
                        Keperluan / Bagian
                      </label>
                      <select
                        id="contact-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                      >
                        <option value="Kunjungan Sekolah & PPDB">Kunjungan Sekolah & PPDB</option>
                        <option value="Kurikulum & Peminatan">Kurikulum & Peminatan</option>
                        <option value="Ekstrakurikuler & Prestasi">Ekstrakurikuler & Prestasi</option>
                        <option value="Tata Usaha Umum">Tata Usaha Umum</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-semibold text-[#1E1030]"
                      >
                        Isi Pesan
                      </label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tuliskan pertanyaan atau jadwal kunjungan yang Anda inginkan..."
                        className="mt-1.5 w-full rounded-md border border-[#E9D5FF] bg-[#FAF5FF] px-3.5 py-2.5 text-sm text-[#1E1030] focus:border-[#6B21A8] focus:bg-[#FFFFFF] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#6B21A8] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#581C87] cursor-pointer"
                    >
                      <span>Kirim Pesan</span>
                      <ArrowRight className="h-4 w-4 text-[#FACC15]" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

interface FooterSectionProps {
  onNavigate: (path: PageRoute) => void;
}

export function FooterSection({ onNavigate }: FooterSectionProps) {
  return (
    <footer className="border-t-4 border-t-[#FACC15] bg-[#2E1049] text-[#FFFFFF]">
      <div className="mx-auto max-w-[1200px] px-6 py-14 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-serif-display text-3xl font-semibold tracking-tight text-[#FFFFFF]">
              SMA Cendekia Nusantara
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#E9D5FF]">
              Sekolah menengah atas modern tempat rasa ingin tahu, guru berdedikasi, dan komunitas
              orang tua bersinergi menumbuhkan potensi setiap siswa.
            </p>

            <div className="mt-6 space-y-2.5 text-sm text-[#F3E8FF]">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FACC15]" />
                <span>Jl. Kemang Timur Raya No. 48, Jakarta Selatan 12730</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#FACC15]" />
                <span className="tabular-nums">(021) 719-4820 · Bagian Tata Usaha & PPDB</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#FACC15]" />
                <span>ppdb@cendekianusantara.sch.id</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-6">
            <div>
              <h3 className="text-xs font-bold tracking-widest text-[#FDE047] uppercase">
                Halaman
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-[#E9D5FF]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="hover:text-[#FFFFFF] hover:underline cursor-pointer"
                  >
                    Beranda
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/tentang')}
                    className="hover:text-[#FFFFFF] hover:underline cursor-pointer"
                  >
                    Tentang
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/berita')}
                    className="hover:text-[#FFFFFF] hover:underline cursor-pointer"
                  >
                    Berita
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/pendaftaran')}
                    className="hover:text-[#FFFFFF] hover:underline cursor-pointer"
                  >
                    Pendaftaran
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-widest text-[#FDE047] uppercase">
                Sekolah
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-[#E9D5FF]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/agenda')}
                    className="hover:text-[#FFFFFF] hover:underline cursor-pointer"
                  >
                    Agenda
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/galeri')}
                    className="hover:text-[#FFFFFF] hover:underline cursor-pointer"
                  >
                    Galeri
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/kontak')}
                    className="hover:text-[#FFFFFF] hover:underline cursor-pointer"
                  >
                    Kontak
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-xs font-bold tracking-widest text-[#FDE047] uppercase">
                Jam Layanan
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-[#E9D5FF]">
                <li>Senin – Jumat</li>
                <li className="tabular-nums text-[#F3E8FF]">07.00 – 16.00 WIB</li>
                <li className="pt-1">Sabtu (PPDB)</li>
                <li className="tabular-nums text-[#F3E8FF]">08.30 – 12.30 WIB</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#E9D5FF]/20 pt-6 text-xs text-[#E9D5FF]/85 sm:flex-row sm:items-center">
          <p>© 2026 SMA Cendekia Nusantara. Seluruh hak cipta dilindungi undang-undang.</p>
          <p>NPSN 20109482 · Terakreditasi A (Unggul) · Berdiri 1984</p>
        </div>
      </div>
    </footer>
  );
}
