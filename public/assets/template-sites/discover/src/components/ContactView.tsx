import React, { useState } from 'react';
import {
  ChevronDown,
  TrainFront,
  Car,
  Bike,
  CheckCircle2,
  Send,
  Building2,
  MapPin,
  Clock,
  Phone,
  Copy,
  Check,
} from 'lucide-react';

const FAQS = [
  {
    q: 'Apa yang membedakan kami?',
    a: 'Kami menghadirkan solusi yang terpersonalisasi, memastikan bahwa setiap pelanggan menerima layanan terbaik yang disesuaikan ke kebutuhan mereka.',
  },
  {
    q: 'Apakah website user-friendly?',
    a: 'Website kami dirancang untuk navigasi gampang, sehingga Anda dapat menemukan informasi yang Anda butuhkan dengan cepat dan efisien.',
  },
  {
    q: 'Apakah Anda dapat mempercayai partner kami?',
    a: 'Kami berkolaborasi dengan partner yang terpercaya dan berkualitas tinggi untuk menghadirkan produk dan layanan yang andal dan terbaik.',
  },
  {
    q: 'Apa bantuan yang kami tawarkan?',
    a: 'Kami menyediakan bantuan 24/7 melalui beragam channel, termasuk live chat, email, dan telepon, untuk membantu Anda menjawab pertanyaan apa pun.',
  },
  {
    q: 'Bagaimana data Anda diamankan?',
    a: 'Data Anda dilindungi oleh enkripsi dan protokol keamanan tingkat lanjut, sehingga informasi pribadi Anda aman.',
  },
  {
    q: 'Apakah link ke website lain disetujui?',
    a: 'Walau Website ini mungkin terhubung ke website lainnya, kami tidak, langsung atau tidak langsung, mengimplikasikan persetujuan apa pun.',
  },
];

export const ContactView: React.FC = () => {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    subject: '',
    message: '',
  });
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const officeAddress = '250 Executive Park Blvd, Suite 3400, San Francisco, CA 94134';

  const handleCopyAddress = () => {
    navigator.clipboard?.writeText(officeAddress);
    setCopiedAddress(true);
    window.setTimeout(() => setCopiedAddress(false), 2500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.subject.trim() ||
      !form.message.trim()
    ) {
      setError('Mohon lengkapi seluruh kolom yang bertanda wajib (*).');
      return;
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(form.email.trim())) {
      setError('Format alamat email belum valid.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <div className="bg-[#f4f7fb]">
      {/* 1. Hubungi Kami Split: Form Left + Architectural Image Right (matching screenshot) */}
      <section className="mx-auto max-w-[1280px] px-6 py-14 md:py-16">
        <div className="grid grid-cols-1 items-stretch gap-10 md:grid-cols-12">
          {/* Left: Form */}
          <div className="md:col-span-7 flex flex-col justify-center">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#141f2e] md:text-4xl">
              Hubungi kami
            </h1>
            <p className="mt-2.5 max-w-xl text-base text-[#495057]">
              Hubungi kami untuk menanyakan apa pun yang berkaitan dengan perusahaan
              atau layanan kami.
            </p>

            {submitted ? (
              <div className="mt-8 rounded-2xl border border-[#cedef4] bg-white p-8 shadow-xs">
                <div className="flex items-center gap-3 text-[#0A58CA]">
                  <CheckCircle2 className="h-6 w-6" />
                  <h2 className="font-display text-xl font-bold text-[#141f2e]">
                    Pesan Anda berhasil dikirim
                  </h2>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#495057]">
                  Terima kasih, {form.name}. Tim kami telah menerima pertanyaan Anda
                  mengenai &ldquo;{form.subject}&rdquo; dan biasanya memberi tanggapan
                  dalam 1-2 hari kerja.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setForm({
                      name: '',
                      phone: '',
                      email: '',
                      company: '',
                      subject: '',
                      message: '',
                    });
                  }}
                  className="mt-6 rounded-lg bg-[#0A58CA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#094db2] transition-colors"
                >
                  Kirim Pesan Lainnya
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs space-y-5"
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-1.5 block text-xs font-semibold text-[#141f2e]"
                    >
                      Nama *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      placeholder="Nama Anda"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#212529] placeholder:text-[#adb5bd] focus:border-[#0A58CA] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="mb-1.5 block text-xs font-semibold text-[#141f2e]"
                    >
                      Nomor Telepon
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      placeholder="+62"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#212529] placeholder:text-[#adb5bd] focus:border-[#0A58CA] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1.5 block text-xs font-semibold text-[#141f2e]"
                    >
                      Email *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      placeholder="nama@email.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#212529] placeholder:text-[#adb5bd] focus:border-[#0A58CA] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-company"
                      className="mb-1.5 block text-xs font-semibold text-[#141f2e]"
                    >
                      Perusahaan
                    </label>
                    <input
                      id="contact-company"
                      type="text"
                      placeholder="ACME Corp"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#212529] placeholder:text-[#adb5bd] focus:border-[#0A58CA] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="mb-1.5 block text-xs font-semibold text-[#141f2e]"
                  >
                    Subject *
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    placeholder="Jelaskan permintaan Anda"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#212529] placeholder:text-[#adb5bd] focus:border-[#0A58CA] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1.5 block text-xs font-semibold text-[#141f2e]"
                  >
                    Pesan *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    placeholder="Tulis pesan Anda"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#212529] placeholder:text-[#adb5bd] focus:border-[#0A58CA] focus:outline-none"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-red-600" role="alert">
                    {error}
                  </p>
                )}

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#6c757d]">
                    Kami biasanya memberi tanggapan dalam 1-2 hari kerja.
                  </p>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A58CA] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#094db2] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Send className="h-4 w-4" />
                    <span>Kirim Pesan</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right: Tall Architectural Visual matching screenshot */}
          <div className="md:col-span-5">
            <div className="h-full min-h-[440px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              {imgFailed ? (
                <div className="flex h-full flex-col items-center justify-center bg-[#eef3fb] p-8 text-center">
                  <Building2 className="h-12 w-12 text-[#0A58CA]" />
                  <p className="mt-3 font-display text-lg font-semibold text-[#141f2e]">
                    250 Executive Park Blvd, Suite 3400
                  </p>
                </div>
              ) : (
                <img
                  src="/src/assets/images/offer_results_1796994775029.jpg"
                  alt="Gedung kantor modern arsitektural"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Full-Width Cobalt Blue Banner with Inward-Curving Top & Bottom Caps */}
      <section className="relative bg-[#0A58CA] text-white">
        {/* Top cap matching section above (#f4f7fb) curving inward at bottom corners */}
        <div
          aria-hidden="true"
          className="h-14 w-full rounded-b-[48px] bg-[#f4f7fb] md:h-16 md:rounded-b-[64px]"
        />

        <div className="px-6 py-20 text-center md:px-12 md:py-28">
          <div className="mx-auto max-w-[1060px]">
            <h2
              className="font-display text-3xl font-medium tracking-tight md:text-[2.75rem]"
              style={{ textWrap: 'balance', lineHeight: 1.2 }}
            >
              50.000+ perusahaan menggunakan layanan kami untuk mengembangkan
              bisnis mereka.
            </h2>
            <p className="mt-5 text-sm text-white/90 md:text-base">
              Bergabung dengan kami dan membuat perusahaan Anda tempat yang lebih
              baik.
            </p>
          </div>
        </div>

        {/* Bottom cap matching FAQ section below (#eef3fb) curving inward at top corners */}
        <div
          aria-hidden="true"
          className="h-14 w-full rounded-t-[48px] bg-[#eef3fb] md:h-16 md:rounded-t-[64px]"
        />
      </section>

      {/* 3. FAQ Section matching "Butuh bantuan?" */}
      <section className="bg-[#eef3fb] py-16">
        <div className="mx-auto max-w-[920px] px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#141f2e]">
              Butuh bantuan?
            </h2>
            <p className="mt-2.5 text-sm text-[#495057]">
              Di bagian ini, Anda dapat menjawab pertanyaan yang kerap ditanyakan dengan
              lebih efisien.
            </p>
          </div>

          <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-2xs">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-display text-base font-semibold text-[#141f2e] hover:text-[#0A58CA] transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#0A58CA]' : 'text-[#6c757d]'
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-[#495057]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Kunjungi Kami */}
      <section className="bg-[#f4f7fb] py-16">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#141f2e]">
              Kunjungi Kami
            </h2>
            <p className="mt-2 text-base text-[#495057]">
              Cara mudah untuk menjangkau kami, apa pun transportasi favorit Anda.
            </p>
          </div>

          {/* Alamat Lengkap + Peta Lokasi */}
          <div className="mt-8 grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs md:grid-cols-12">
            <div className="flex flex-col justify-between gap-6 p-6 md:col-span-5 md:p-8">
              <div className="space-y-5">
                <div>
                  <span className="text-xs font-semibold tracking-wide text-[#0A58CA]">
                    Alamat Kantor
                  </span>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#141f2e]">
                    250 Executive Park Blvd, Suite 3400
                  </h3>
                  <p className="mt-1 text-sm text-[#495057]">
                    San Francisco, CA 94134, Amerika Serikat
                  </p>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-4 text-sm text-[#495057]">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0A58CA]" />
                    <span>Area Executive Park, dekat Bayshore Boulevard &amp; Bay Trail</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 shrink-0 text-[#0A58CA]" />
                    <span>Senin – Jumat, 09.00 – 17.00</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 shrink-0 text-[#0A58CA]" />
                    <a
                      href="tel:+15555555556"
                      className="font-medium text-[#141f2e] hover:text-[#0A58CA] tabular-nums"
                    >
                      +1 555-555-5556
                    </a>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#141f2e] hover:border-[#0A58CA] hover:text-[#0A58CA] transition-colors"
                >
                  {copiedAddress ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Alamat tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Salin Alamat</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Peta Lokasi Vector */}
            <div className="relative min-h-[260px] border-t border-slate-200 bg-[#e9eff8] md:col-span-7 md:border-l md:border-t-0">
              <svg
                viewBox="0 0 640 320"
                className="h-full w-full object-cover"
                role="img"
                aria-label="Peta lokasi kantor di 250 Executive Park Blvd, Suite 3400"
              >
                <rect width="640" height="320" fill="#e9eff8" />
                {/* Water / Bay area */}
                <path
                  d="M490 0 L640 0 L640 320 L430 320 C455 240 475 130 490 0 Z"
                  fill="#cfe0f7"
                />
                {/* Park green blocks */}
                <rect x="210" y="34" width="160" height="72" rx="12" fill="#dce8df" />
                <rect x="64" y="185" width="120" height="82" rx="12" fill="#dce8df" />
                {/* Roads */}
                <path
                  d="M0 150 L460 150"
                  stroke="#ffffff"
                  strokeWidth="14"
                  strokeLinecap="round"
                />
                <path
                  d="M140 0 L140 320"
                  stroke="#ffffff"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path
                  d="M40 0 L195 320"
                  stroke="#f8d794"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M455 0 C435 120 420 220 400 320"
                  stroke="#ffffff"
                  strokeWidth="8"
                  strokeDasharray="6 6"
                />

                {/* Street Labels */}
                <text
                  x="275"
                  y="142"
                  className="fill-[#495057] text-[11px] font-semibold"
                >
                  Executive Park Blvd
                </text>
                <text
                  x="154"
                  y="78"
                  className="fill-[#495057] text-[10px] font-medium"
                >
                  Bayshore Blvd
                </text>
                <text
                  x="55"
                  y="42"
                  className="fill-[#8a6318] text-[10px] font-bold"
                >
                  US-101 South
                </text>
                <text
                  x="525"
                  y="180"
                  className="fill-[#0A58CA] text-[11px] font-semibold"
                >
                  San Francisco Bay
                </text>

                {/* Bus 29 Marker */}
                <circle cx="235" cy="150" r="6" fill="#141f2e" />
                <text
                  x="212"
                  y="174"
                  className="fill-[#141f2e] text-[10px] font-medium"
                >
                  Halte Bus 29
                </text>

                {/* Main Location Pin */}
                <g transform="translate(345, 118)">
                  <circle cx="0" cy="32" r="14" fill="#0A58CA" opacity="0.2" />
                  <path
                    d="M0 0 C-11 0 -20 9 -20 20 C-20 34 0 50 0 50 C0 50 20 34 20 20 C20 9 11 0 0 0 Z"
                    fill="#0A58CA"
                  />
                  <circle cx="0" cy="19" r="7" fill="#ffffff" />
                </g>
              </svg>

              <div className="absolute bottom-4 left-4 rounded-lg border border-slate-200 bg-white/95 px-3.5 py-2 shadow-xs">
                <div className="text-xs font-bold text-[#141f2e]">
                  Suite 3400 · Kantor Utama
                </div>
                <div className="text-[11px] text-[#495057]">
                  250 Executive Park Blvd
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#eef3fb] text-[#0A58CA]">
                <TrainFront className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#141f2e]">
                Dengan Kereta
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#495057]">
                Naik BART ke Stasiun Balboa Park. Dari sana, naik bus nomor 29 menuju
                Bayview dan turun di Executive Park. Gedung di 250 Executive Park Blvd,
                Suite 3400, hanya berjarak beberapa langkah dari halte.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#eef3fb] text-[#0A58CA]">
                <Car className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#141f2e]">
                Dengan Mobil
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#495057]">
                Dari pusat kota San Francisco, ikuti US-101 South dan keluar di Bayshore
                Boulevard. Belok kiri ke Executive Park Blvd, lalu lurus terus hingga
                mencapai 250 Executive Park Blvd. Ada tempat parkir di lokasi dekat Suite
                3400.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#eef3fb] text-[#0A58CA]">
                <Bike className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#141f2e]">
                Dengan Sepeda
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#495057]">
                Pengendara sepeda dapat mengikuti Bay Trail ke selatan dari pusat kota
                dan masuk lewat Geneva Avenue. Jalan ke Executive Park Blvd, dan akan
                ada rak sepeda di 250 Executive Park Blvd, Suite 3400.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
