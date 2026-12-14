import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronDown,
  Clock,
  Plus,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import { CourseItem, CourseLevel } from '../types';

interface CoursesViewProps {
  initialSearch?: string;
  userName?: string | null;
}

const LEVELS: CourseLevel[] = ['Dasar', 'Intermediate', 'Lanjutan'];

export const CoursesView: React.FC<CoursesViewProps> = ({
  initialSearch = '',
  userName,
}) => {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<CourseLevel | 'Semua'>('Semua');
  const [levelDropdownOpen, setLevelDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showAllBadges, setShowAllBadges] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newLevel, setNewLevel] = useState<CourseLevel>('Dasar');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchesLevel =
        selectedLevel === 'Semua' || course.level === selectedLevel;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.description.toLowerCase().includes(q);
      return matchesLevel && matchesSearch;
    });
  }, [courses, selectedLevel, searchQuery]);

  const handleClearFilters = () => {
    setSelectedLevel('Semua');
    setSearchQuery('');
  };

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setFormError('Judul kursus wajib diisi.');
      return;
    }
    const created: CourseItem = {
      id: `course-${Date.now()}`,
      title: newTitle.trim(),
      description:
        newDesc.trim() ||
        'Materi pembelajaran terstruktur untuk meningkatkan kapabilitas tim Anda.',
      level: newLevel,
      lessonsCount: 6,
      duration: '2 jam 15 menit',
      enrolledCount: 1,
    };
    setCourses((prev) => [created, ...prev]);
    setNewTitle('');
    setNewDesc('');
    setNewLevel('Dasar');
    setFormError('');
    setShowCreateForm(false);
  };

  const displayName = userName || 'Nama Anda';
  const avatarInitial = displayName.charAt(0).toUpperCase();

  // XP progress arc for the circular rank ring
  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const xpProgress = 0.08 + Math.min(courses.length * 0.08, 0.72);
  const xpDash = ringCircumference * xpProgress;

  return (
    <div className="bg-[#f4f7fb] min-h-[75vh]">
      {/* Top Bar inside Courses Page */}
      <section className="border-b border-slate-200 bg-[#eef3fb] py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-6 md:flex-row md:items-center md:justify-between">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141f2e] md:text-3xl">
            Kursus
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            {/* Tingkatan Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLevelDropdownOpen((o) => !o)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#212529] hover:border-[#0A58CA] transition-colors"
              >
                <span>
                  {selectedLevel === 'Semua' ? 'Tingkatan' : selectedLevel}
                </span>
                <ChevronDown className="h-4 w-4 text-[#6c757d]" />
              </button>

              {levelDropdownOpen && (
                <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLevel('Semua');
                      setLevelDropdownOpen(false);
                    }}
                    className={`block w-full px-4 py-2 text-left text-sm ${
                      selectedLevel === 'Semua'
                        ? 'bg-[#eef3fb] font-semibold text-[#0A58CA]'
                        : 'text-[#212529] hover:bg-[#f0f2f5]'
                    }`}
                  >
                    Semua Tingkatan
                  </button>
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setSelectedLevel(lvl);
                        setLevelDropdownOpen(false);
                      }}
                      className={`block w-full px-4 py-2 text-left text-sm ${
                        selectedLevel === lvl
                          ? 'bg-[#eef3fb] font-semibold text-[#0A58CA]'
                          : 'text-[#212529] hover:bg-[#f0f2f5]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search Input */}
            <div className="relative">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kursus..."
                aria-label="Cari kursus"
                className="w-56 rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-9 text-sm text-[#212529] placeholder:text-[#6c757d] focus:border-[#0A58CA] focus:outline-none"
              />
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#495057]" />
            </div>

            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A58CA] px-4 py-2 text-sm font-semibold text-white hover:bg-[#094db2] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Baru</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-Column Content (Left: Courses / Empty State, Right: Yellow Rank Widget) */}
      <section className="mx-auto max-w-[1280px] px-6 py-10">
        {showCreateForm && (
          <form
            onSubmit={handleCreateCourse}
            className="mb-8 rounded-xl border border-[#cedef4] bg-white p-6 shadow-xs"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#141f2e]">
                Tambah Kursus Baru
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="text-xs font-medium text-[#6c757d] hover:text-[#141f2e]"
              >
                Tutup
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-[#141f2e]">
                  Judul Kursus *
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    setFormError('');
                  }}
                  placeholder="Contoh: Otomasi Alur Kerja Bisnis"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-[#0A58CA] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#141f2e]">
                  Tingkatan
                </label>
                <select
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value as CourseLevel)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-[#0A58CA] focus:outline-none"
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="mb-1.5 block text-xs font-semibold text-[#141f2e]">
                  Deskripsi Singkat
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Ringkasan topik yang dipelajari peserta..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-[#0A58CA] focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <p className="mt-3 text-xs font-medium text-red-600">{formError}</p>
            )}

            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#212529] hover:bg-[#f0f2f5]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0A58CA] px-5 py-2 text-sm font-semibold text-white hover:bg-[#094db2]"
              >
                Simpan Kursus
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 items-start">
          {/* Left Column: Courses or Empty State */}
          <div className="md:col-span-8">
            {filteredCourses.length === 0 ? (
              <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-2xs">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#eef3fb] text-[#0A58CA]">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#141f2e]">
                  Belum ada Kursus yang dibuat.
                </h2>
                <p className="mt-2 max-w-md text-sm text-[#495057]">
                  {selectedLevel !== 'Semua' || searchQuery
                    ? 'Tidak ada kursus yang sesuai dengan filter atau pencarian Anda.'
                    : 'Klik pada "Baru" di pojok kanan-atas untuk menulis kursus pertama Anda.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {(selectedLevel !== 'Semua' || searchQuery) && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#212529] hover:bg-[#f0f2f5]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Bersihkan Filter</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A58CA] px-5 py-2 text-sm font-semibold text-white hover:bg-[#094db2]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Buat Kursus</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {filteredCourses.map((course) => (
                  <article
                    key={course.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-2xs transition-colors hover:border-[#0A58CA]/40"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#6c757d]">
                        <span className="font-semibold text-[#0A58CA]">
                          {course.level}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {course.lessonsCount} modul
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-semibold text-[#141f2e]">
                        {course.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#495057]">
                        {course.description}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-[#6c757d]">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="h-3.5 w-3.5" />
                        {course.duration}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        {course.enrolledCount} peserta
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Right Sidebar: Yellow/Gold Rank Circle Badge + Level Card + Lencana */}
          <aside className="md:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
            {/* User Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#4a1d6e] font-display text-sm font-bold text-white">
                  {avatarInitial}
                </div>
                <div>
                  <div className="font-display text-sm font-semibold text-[#141f2e]">
                    {displayName}
                  </div>
                  <div className="text-xs text-[#6c757d] tabular-nums">
                    {2500 + courses.length * 250}XP
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAllBadges((v) => !v)}
                className="text-xs font-medium text-[#0A58CA] hover:underline"
              >
                Tampilan
              </button>
            </div>

            {/* Big Progress Ring + Yellow Circular Badge with Number "1" */}
            <div className="flex justify-center py-2">
              <div className="relative flex h-60 w-60 flex-col items-center justify-center">
                <svg
                  viewBox="0 0 248 248"
                  className="absolute inset-0 h-full w-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="124"
                    cy="124"
                    r={ringRadius}
                    fill="none"
                    stroke="#e9ecef"
                    strokeWidth="9"
                  />
                  <circle
                    cx="124"
                    cy="124"
                    r={ringRadius}
                    fill="none"
                    stroke="#0A58CA"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${xpDash} ${ringCircumference}`}
                  />
                </svg>

                <div className="relative z-10 flex flex-col items-center text-center">
                  {/* Gold / Yellow Circular Rank Medal */}
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#c99b08] p-1.5 shadow-sm">
                    <div className="flex h-full w-full items-center justify-center rounded-full border-2 border-white/90 bg-[#c99b08]">
                      <span className="font-display text-5xl font-extrabold text-white tabular-nums leading-none">
                        1
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 font-display text-lg font-bold text-[#141f2e]">
                    Doktor
                  </div>
                  <p className="mt-0.5 text-xs leading-snug text-[#495057]">
                    Dapatkan{' '}
                    <span className="font-semibold text-[#0A58CA] tabular-nums">
                      7.5k xp
                    </span>{' '}
                    untuk
                    <br />
                    level up!
                  </p>
                </div>
              </div>
            </div>

            {/* Next Rank Card */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#eef3fb] border border-[#cedef4] p-4">
              <p className="text-xs leading-relaxed text-[#141f2e]">
                Raih peringkat berikutnya dan menjadi user yang kuat!
              </p>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#c99b08] p-1 shadow-xs">
                <div className="flex h-full w-full items-center justify-center rounded-full border border-white/90">
                  <span className="font-display text-xl font-bold text-white tabular-nums">
                    1
                  </span>
                </div>
              </div>
            </div>

            {/* Lencana Section */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#141f2e]">
                  Lencana
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAllBadges((v) => !v)}
                  className="text-xs font-medium text-[#0A58CA] hover:underline"
                >
                  {showAllBadges ? 'Ringkas' : 'Lihat semua'}
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-[#f4f7fb] px-3.5 py-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#dec9ab] text-[#7a5a26]">
                    <Award className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-[#141f2e]">
                      Mulai
                    </div>
                    <div className="text-[11px] text-[#6c757d]">
                      Bergabung di platform pembelajaran
                    </div>
                  </div>
                </div>

                {showAllBadges && (
                  <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-[#f4f7fb] px-3.5 py-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#cedef4] text-[#0A58CA]">
                      <Award className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-[#141f2e]">
                        Pembelajar Aktif
                      </div>
                      <div className="text-[11px] text-[#6c757d]">
                        Selesaikan 1 kursus tingkat Dasar
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};
