import React, { useEffect, useState } from 'react';
import {
  Info,
  ArrowRight,
  Send,
  CreditCard,
  Flag,
  Lock,
  Settings,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Quote,
} from 'lucide-react';
import { PageRoute } from '../types';
import { DoughnutChartCard, LineChartCard } from './Charts';

interface HomeViewProps {
  onNavigate: (route: PageRoute) => void;
}

const PARTNER_BRANDS = [
  { name: 'VortexLabs', shape: 'circle' },
  { name: 'Kinetix', shape: 'square' },
  { name: 'NordicOps', shape: 'triangle' },
  { name: 'Aurelia', shape: 'diamond' },
  { name: 'StrataFlow', shape: 'hex' },
  { name: 'Meridian', shape: 'bars' },
];

const FEATURES = [
  {
    title: 'Keandalan',
    description:
      'Performa dan uptime konsisten memastikan layanan yang efisien dan andal dengan gangguan minim dan waktu respons yang cepat.',
    icon: Send,
  },
  {
    title: 'Performa',
    description:
      'Kecepatan dan efisiensi memastikan task diselesaikan dengan mudah dan sumber daya digunakan secara optimal, meningkatkan produktivitas dan kepuasan.',
    icon: CreditCard,
  },
  {
    title: 'Skalabilitas',
    description:
      'Kapabilitas pertumbuhan adalah kemampuan sistem untuk dikembangkan dan diadaptasikan, memenuhi permintaan yang lebih banyak dan kebutuhan yang berevolusi seiring dengan kesuksesan jangka-panjang.',
    icon: Flag,
  },
  {
    title: 'Security',
    description:
      'Advanced encryption and proactive threat detection keep your data safe, ensuring privacy and compliance at every level.',
    icon: Lock,
  },
  {
    title: 'Automation',
    description:
      'Streamline repetitive tasks with intelligent workflows that save time, reduce errors, and let your team focus on what matters.',
    icon: Settings,
  },
  {
    title: 'Analytics',
    description:
      'Real-time dashboards and detailed reports give you actionable insights to make smarter decisions and track progress effortlessly.',
    icon: BarChart3,
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Perusahaan ini mentransformasi bisnis kami. Solusi mereka inovatif dan dapat diandalkan.',
    name: 'Jane DOE',
    role: 'CEO MyCompany',
    initials: 'JD',
  },
  {
    quote:
      'A trusted partner for growth. Professional, efficient, and always ahead of the curve.',
    name: 'John DOE',
    role: 'CCO MyCompany',
    initials: 'JD',
  },
  {
    quote:
      'Outstanding service and results! They exceeded our expectations in every project.',
    name: 'Iris DOE',
    role: 'Manajer MyCompany',
    initials: 'ID',
  },
];

const KEY_OFFERINGS = [
  {
    num: '01',
    caption: 'Berikan bantuan kepada pelanggan demi meraih sukses',
    image: '/src/assets/images/offer_customer_success_1796994776182.jpg',
    alt: 'Tim konsultan berdiskusi dengan klien untuk meraih kesuksesan bisnis',
    aspect: 'aspect-[4/3]',
  },
  {
    num: '02',
    caption: 'Tampilkan keahlian yang mendukung layanan Anda',
    image: '/src/assets/images/offer_expertise_1796994775967.jpg',
    alt: 'Spesialis mempresentasikan dasbor analitik bisnis di studio modern',
    aspect: 'aspect-[3/4]',
  },
  {
    num: '03',
    caption: 'Soroti kualitas di balik setiap project pelanggan',
    image: '/src/assets/images/offer_quality_1796994775857.jpg',
    alt: 'Meja kerja arsitektural rapi dengan laptop dan catatan perancangan',
    aspect: 'aspect-[4/3]',
  },
  {
    num: '04',
    caption: 'Tunjukkan hasil yang dapat diharapkan pelanggan',
    image: '/src/assets/images/offer_results_1796994775029.jpg',
    alt: 'Tim profesional berjalan di atrium kantor kaca merayakan pencapaian proyek',
    aspect: 'aspect-[3/4]',
  },
];

const SteppedBlueWave: React.FC<{ variant: 'v-shape' | 'rise-right' | 'center-peak' }> = ({
  variant,
}) => {
  const columns = 36;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[62%] items-end overflow-hidden"
    >
      {Array.from({ length: columns }).map((_, idx) => {
        const t = idx / (columns - 1);
        const distFromCenter = Math.abs(t - 0.5) * 2;
        const heightPct =
          variant === 'v-shape'
            ? 24 + Math.pow(distFromCenter, 1.35) * 74
            : variant === 'center-peak'
            ? 18 + Math.pow(1 - distFromCenter, 1.15) * 80
            : 18 + Math.pow(t, 1.45) * 80;
        const opacity =
          variant === 'v-shape'
            ? 0.28 + Math.pow(distFromCenter, 1.1) * 0.68
            : variant === 'center-peak'
            ? 0.16 + Math.pow(1 - distFromCenter, 1.1) * 0.78
            : 0.14 + Math.pow(t, 1.2) * 0.8;

        return (
          <div
            key={idx}
            className="flex-1"
            style={{
              height: `${heightPct}%`,
              background: `linear-gradient(to top, rgba(10, 88, 202, ${opacity.toFixed(
                2
              )}) 0%, rgba(10, 88, 202, ${(opacity * 0.48).toFixed(
                2
              )}) 48%, rgba(255, 255, 255, 0) 100%)`,
              borderRight: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          />
        );
      })}
    </div>
  );
};

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate }) => {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [quotesPaused, setQuotesPaused] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (quotesPaused) return;
    const timer = window.setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [quotesPaused]);

  const markImgError = (key: string) => {
    setImgErrors((prev) => ({ ...prev, [key]: true }));
  };

  const activeQuote = TESTIMONIALS[quoteIdx];

  return (
    <div className="overflow-x-hidden">
      {/* 1. Hero Discovery Section with Stepped Cobalt Blue Wave Backdrop */}
      <section className="relative overflow-hidden bg-white pt-16 pb-32 md:pt-24 md:pb-44">
        <SteppedBlueWave variant="v-shape" />

        <div className="relative z-10 mx-auto max-w-[960px] px-6 text-center">
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="group mb-7 inline-flex items-center gap-2 rounded-full border border-slate-300/90 bg-white/95 px-4 py-1.5 text-sm text-[#212529] shadow-2xs transition-colors hover:border-[#0A58CA]/50"
          >
            <Info className="h-4 w-4 text-[#212529]/70" />
            <span>What&apos;s new ?</span>
            <span className="inline-flex items-center gap-1 font-medium text-[#0A58CA]">
              Explore
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </span>
          </button>

          <h1
            className="mx-auto max-w-3xl font-display font-bold tracking-tight text-[#212529]"
            style={{
              fontSize: 'clamp(2.5rem, 5.2vw, 4.25rem)',
              lineHeight: 1.08,
              textWrap: 'balance',
            }}
          >
            Discover our solutions
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#212529]/80 md:text-lg">
            Tulis satu atau dua paragraf keterangan produk, layanan atau fitur
            spesifik Anda. Agar sukses konten Anda harus berguna untuk pembaca Anda.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="rounded-md bg-[#0A58CA] px-6 py-3 text-base font-medium text-white shadow-xs transition-colors hover:bg-[#094db2]"
            >
              Browse Courses
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="rounded-md bg-[#dec9ab] px-6 py-3 text-base font-medium text-[#212529] shadow-xs transition-colors hover:bg-[#d3ba96]"
            >
              Browse Courses
            </button>
          </div>
        </div>
      </section>

      {/* 2. Partner References Strip on Soft Cool Surface */}
      <section
        aria-label="Referensi mitra"
        className="border-y border-slate-200 bg-[#eef3fb] py-10"
      >
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-2 items-center gap-8 sm:grid-cols-3 lg:grid-cols-6">
            {PARTNER_BRANDS.map((brand) => (
              <div
                key={brand.name}
                className="flex items-center justify-center gap-2.5 text-[#141f2e]/75 transition-opacity hover:opacity-100"
              >
                <svg
                  viewBox="0 0 28 28"
                  className="h-6 w-6 shrink-0 fill-current text-[#0A58CA]/80"
                  aria-hidden="true"
                >
                  {brand.shape === 'circle' && (
                    <circle cx="14" cy="14" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" />
                  )}
                  {brand.shape === 'square' && (
                    <rect x="5" y="5" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2.5" />
                  )}
                  {brand.shape === 'triangle' && (
                    <polygon points="14,4 25,23 3,23" fill="none" stroke="currentColor" strokeWidth="2.5" />
                  )}
                  {brand.shape === 'diamond' && (
                    <polygon points="14,3 25,14 14,25 3,14" fill="none" stroke="currentColor" strokeWidth="2.5" />
                  )}
                  {brand.shape === 'hex' && (
                    <polygon points="14,3 24,8.5 24,19.5 14,25 4,19.5 4,8.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
                  )}
                  {brand.shape === 'bars' && (
                    <>
                      <rect x="4" y="12" width="4" height="12" rx="1" />
                      <rect x="12" y="6" width="4" height="18" rx="1" />
                      <rect x="20" y="9" width="4" height="15" rx="1" />
                    </>
                  )}
                </svg>
                <span className="font-display text-sm font-semibold tracking-tight text-[#141f2e]/85">
                  {brand.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Features Grid with Crisp Contrast Cards */}
      <section className="bg-[#f4f7fb] py-20 md:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="max-w-2xl">
            <h2
              className="font-display text-3xl font-bold tracking-tight text-[#141f2e] md:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Semua yang Anda butuhkan
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#212529]/75">
              Tuliskan dan deskripsikan fitur-fitur kunci solusi atau layanan Anda.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="group rounded-xl border border-slate-200/90 bg-white p-7 shadow-2xs transition-colors hover:border-[#0A58CA]/40"
                >
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#cedef4] bg-[#eef3fb] text-[#0A58CA]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#141f2e]">
                    {feat.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#212529]/75">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Tingkatkan pengalaman Anda — SIDE-BY-SIDE (md:grid-cols-12) */}
      <section className="border-t border-slate-200 bg-white py-20 md:py-24">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 px-6 md:grid-cols-12">
          <div className="md:col-span-6 space-y-5">
            <h2
              className="font-display text-3xl font-bold tracking-tight text-[#141f2e] md:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Tingkatkan pengalaman Anda
            </h2>
            <p className="text-base leading-relaxed text-[#212529]/80">
              Tulis satu atau dua paragraf keterangan produk atau layanan Anda. Agar
              sukses konten Anda harus berguna untuk pembaca Anda.
            </p>
            <p className="text-base leading-relaxed text-[#212529]/80">
              Mulai dengan pelanggan – cari apa yang mereka inginkan dan berikan ke
              mereka.
            </p>
          </div>

          <div className="md:col-span-6">
            <DoughnutChartCard />
          </div>
        </div>
      </section>

      {/* 5. Quotes Carousel on Deep Contrast Slate-Blue Tint */}
      <section
        aria-label="Testimoni klien"
        className="border-y border-slate-200 bg-[#e9eff8] py-16 md:py-20"
      >
        <div className="mx-auto max-w-[880px] px-6 text-center">
          <Quote
            aria-hidden="true"
            className="mx-auto mb-6 h-10 w-10 text-[#0A58CA]"
          />

          <blockquote className="min-h-[96px] flex items-center justify-center">
            <p className="font-display text-xl font-medium leading-relaxed text-[#141f2e] md:text-2xl">
              &ldquo;{activeQuote.quote}&rdquo;
            </p>
          </blockquote>

          <div className="mt-7 flex flex-col items-center justify-center gap-2">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#0A58CA] font-display text-sm font-bold text-white">
              {activeQuote.initials}
            </div>
            <div>
              <div className="font-display text-sm font-semibold text-[#141f2e]">
                {activeQuote.name}
              </div>
              <div className="text-xs text-[#212529]/70">{activeQuote.role}</div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() =>
                setQuoteIdx(
                  (prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length
                )
              }
              aria-label="Testimoni sebelumnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#212529] hover:border-[#0A58CA] hover:text-[#0A58CA] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              {TESTIMONIALS.map((item, idx) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setQuoteIdx(idx)}
                  aria-label={`Lihat testimoni ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    idx === quoteIdx
                      ? 'w-7 bg-[#0A58CA]'
                      : 'w-2 bg-slate-400/60 hover:bg-slate-500'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setQuoteIdx((prev) => (prev + 1) % TESTIMONIALS.length)
              }
              aria-label="Testimoni berikutnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#212529] hover:border-[#0A58CA] hover:text-[#0A58CA] transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setQuotesPaused((p) => !p)}
              aria-label={quotesPaused ? 'Putar slide' : 'Jeda slide'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#212529]/75 hover:border-[#0A58CA] hover:text-[#0A58CA] transition-colors"
            >
              {quotesPaused ? (
                <Play className="h-3.5 w-3.5" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* 6. Temukan peluang baru — SIDE-BY-SIDE (md:grid-cols-12) + Stepped Blue Wave Backdrop */}
      <section className="relative overflow-hidden bg-white py-24 md:py-32">
        <SteppedBlueWave variant="rise-right" />

        <div className="relative z-10 mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 px-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <LineChartCard />
          </div>

          <div className="md:col-span-7 md:pl-6 space-y-5">
            <h2
              className="font-display text-3xl font-bold tracking-tight text-[#141f2e] md:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Temukan peluang baru
            </h2>
            <p className="text-base leading-relaxed text-[#212529]/85">
              Tulis satu atau dua paragraf keterangan produk atau layanan Anda. Agar
              sukses konten Anda harus berguna untuk pembaca Anda.
            </p>
            <p className="text-base leading-relaxed text-[#212529]/85">
              Mulai dengan pelanggan – cari apa yang mereka inginkan dan berikan ke
              mereka.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Apa yang kami tawarkan ke pelanggan kami */}
      <section className="border-t border-slate-200 bg-[#f4f7fb] py-20 md:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="max-w-2xl">
            <h2
              className="font-display text-3xl font-bold tracking-tight text-[#141f2e] md:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Apa yang kami tawarkan ke pelanggan kami
            </h2>
            <p className="mt-3 text-base text-[#212529]/75">
              Lihat lebih lanjut kemampuan perusahaan kami.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2">
            {KEY_OFFERINGS.map((item) => {
              const failed = imgErrors[item.num];
              return (
                <article
                  key={item.num}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-sm font-bold text-[#0A58CA] tabular-nums">
                      {item.num}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-[#141f2e]">
                      {item.caption}
                    </h3>
                  </div>

                  <div
                    className={`overflow-hidden rounded-xl border border-slate-200 bg-[#eef3fb] ${item.aspect}`}
                  >
                    {failed ? (
                      <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                        <span className="font-display text-3xl font-bold text-[#0A58CA] tabular-nums">
                          {item.num}
                        </span>
                        <p className="mt-2 max-w-xs text-sm text-[#141f2e]/75">
                          {item.caption}
                        </p>
                      </div>
                    ) : (
                      <img
                        src={item.image}
                        alt={item.alt}
                        referrerPolicy="no-referrer"
                        onError={() => markImgError(item.num)}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Kinetic Marquee with Centered Stepped Cobalt-Blue Gradient Wave */}
      <section
        aria-label="Pengumuman layanan"
        className="marquee-hover-pause relative overflow-hidden border-t border-slate-200 bg-white pt-24 pb-28 md:pt-28 md:pb-36 text-[#212529]"
      >
        <SteppedBlueWave variant="center-peak" />

        <div className="relative z-10 overflow-hidden py-4">
          <div
            className={`animate-brand-marquee items-center ${
              marqueePaused ? 'paused' : ''
            }`}
          >
            {[0, 1].map((dup) => (
              <div
                key={dup}
                className="flex shrink-0 items-center whitespace-nowrap font-display text-5xl font-semibold tracking-tight text-[#212529] sm:text-6xl md:text-8xl"
              >
                <span className="px-8">Gratis Ongkir</span>
                <span className="text-[#212529]" aria-hidden="true">
                  •
                </span>
                <span className="px-8">Pembayaran Aman</span>
                <span className="text-[#212529]" aria-hidden="true">
                  •
                </span>
                <span className="px-8">Pengembalian Mudah</span>
                <span className="text-[#212529]" aria-hidden="true">
                  •
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setMarqueePaused((p) => !p)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-[#212529] shadow-2xs hover:border-[#0A58CA] hover:text-[#0A58CA] transition-colors"
          >
            {marqueePaused ? (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Lanjutkan animasi</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Jeda animasi</span>
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
};
