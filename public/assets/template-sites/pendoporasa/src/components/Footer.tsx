import { useState } from 'react';
import { ArrowUp, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { PageRoute } from '../types';
import { BRAND_INFO, ROUTE_TO_PATH } from '../data/restaurantData';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  async function handleNewsletter(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setStatus('error');
      setFeedback('Masukkan alamat email yang valid.');
      return;
    }
    setStatus('loading');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setFeedback(data.error || 'Gagal mendaftar buletin.');
        return;
      }
      setStatus('success');
      setFeedback('Terima kasih! Info sajian terbaru telah dikirim ke email Anda.');
      setEmail('');
    } catch {
      setStatus('error');
      setFeedback('Terjadi kendala jaringan, silakan coba lagi.');
    }
  }

  function go(page: PageRoute, e: React.MouseEvent) {
    e.preventDefault();
    onNavigate(page);
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <footer className="w-full">
      {/* Bagian Atas Footer: Bilah Cokelat Kayu Manis Penuh "Dapatkan Info Kuliner" */}
      <section className="w-full bg-[#B57647] py-12 px-4">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <h2 className="font-script text-4xl sm:text-5xl text-[#231812]">
            Dapatkan Info Kuliner Terbaru
          </h2>

          <form
            onSubmit={handleNewsletter}
            className="max-w-md mx-auto flex items-center bg-white border border-[#231812] rounded-full overflow-hidden shadow-xs"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Masukkan Email Anda"
              aria-label="Masukkan Email Anda"
              className="flex-1 min-w-0 px-5 py-3 text-sm text-[#231812] placeholder-[#777777] bg-transparent focus:outline-none"
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className="px-7 py-3 text-sm font-semibold rounded-full bg-[#231812] hover:bg-[#1E140E] text-[#E0A97B] transition-colors cursor-pointer shrink-0 disabled:opacity-60"
            >
              {status === 'loading' ? '...' : 'Kirim'}
            </button>
          </form>

          {feedback && (
            <p
              className={`text-xs font-semibold ${
                status === 'success' ? 'text-[#1E140E]' : 'text-[#7F1D1D]'
              }`}
            >
              {feedback}
            </p>
          )}
        </div>
      </section>

      {/* Bagian Bawah Footer: Bilah Espresso Tua Hak Cipta & Lingkaran Kayu Manis */}
      <section className="w-full bg-[#231812] text-[#E0A97B] py-8 px-4 sm:px-6 border-t border-[#4A352A]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Kiri: Alamat Indonesia + Hak Cipta */}
          <div className="text-center md:text-left space-y-1.5 text-sm">
            <p className="text-[#E0A97B]">
              {BRAND_INFO.nama}, Jl. Kemang Raya No. 48, Jakarta Selatan
            </p>
            <p>
              © Hak Cipta{' '}
              <a
                href={ROUTE_TO_PATH.beranda}
                onClick={(e) => go('beranda', e)}
                className="font-semibold text-white hover:text-[#E0A97B]"
              >
                {BRAND_INFO.nama}
              </a>
              . Seluruh Hak Dilindungi
            </p>
          </div>

          {/* Kanan: 4 Tombol Lingkaran Kayu Manis + Ke Atas */}
          <div className="flex items-center gap-2.5">
            <a
              href={ROUTE_TO_PATH.kontak}
              onClick={(e) => go('kontak', e)}
              aria-label="Lokasi Pendopo Rasa"
              title="Lokasi & Kontak"
              className="w-10 h-10 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors"
            >
              <MapPin className="w-4 h-4" />
            </a>
            <a
              href={`tel:${BRAND_INFO.telepon.replace(/[^+\d]/g, '')}`}
              aria-label="Telepon Pendopo Rasa"
              title={BRAND_INFO.telepon}
              className="w-10 h-10 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors"
            >
              <Phone className="w-4 h-4" />
            </a>
            <a
              href={`mailto:${BRAND_INFO.email}`}
              aria-label="Email Pendopo Rasa"
              title={BRAND_INFO.email}
              className="w-10 h-10 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors"
            >
              <Mail className="w-4 h-4" />
            </a>
            <a
              href={ROUTE_TO_PATH.ulasan}
              onClick={(e) => go('ulasan', e)}
              aria-label="Galeri & Ulasan Tamu"
              title="Ulasan Tamu"
              className="w-10 h-10 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] flex items-center justify-center transition-colors"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Kembali ke atas"
              title="Kembali ke atas"
              className="w-10 h-10 rounded-full bg-[#382820] hover:bg-[#B57647] text-[#E0A97B] hover:text-[#1E140E] flex items-center justify-center transition-colors cursor-pointer ml-1"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </footer>
  );
}
