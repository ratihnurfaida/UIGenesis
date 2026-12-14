import { useState } from 'react';
import { CheckCircle2, UserCheck } from 'lucide-react';
import { MemberAccount, PageRoute, TestimonialItem } from '../types';
import {
  ABOUT_IMAGE,
  BRAND_INFO,
  CHEFS,
  HERO_IMAGE,
  TESTIMONIALS,
} from '../data/restaurantData';
import { PhotoFrame } from '../components/PhotoFrame';

/* -------------------------------------------------------------------------- */
/* Halaman Tim Koki                                                           */
/* -------------------------------------------------------------------------- */
export function ChefsPage({ onNavigate }: { onNavigate: (page: PageRoute) => void }) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="text-center space-y-2 border-b border-[#E6DDD2] pb-8">
        <h1 className="font-script text-4xl sm:text-5xl text-[#B57647]">
          Tim Koki Nusantara
        </h1>
        <p className="text-base text-[#555555]">
          Para juru masak berpengalaman penjaga keaslian resep daerah di {BRAND_INFO.nama}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-brand text-3xl uppercase text-[#2B1E17]">
            Keahlian Dari Empat Penjuru Nusantara
          </h2>
          <p className="text-base text-[#555555] leading-relaxed">
            Dapur {BRAND_INFO.nama} dipimpin oleh empat juru masak berpengalaman dari Jawa Tengah, Sumatera Barat, Jawa Timur, dan Sunda yang memadukan teknik tradisional dengan standar kebersihan modern.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('reservasi')}
            className="px-7 py-2.5 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] cursor-pointer"
          >
            Reservasi Meja Sekarang
          </button>
        </div>
        <div className="lg:col-span-6">
          <PhotoFrame
            src={ABOUT_IMAGE.src}
            alt={ABOUT_IMAGE.alt}
            caption="Persiapan bumbu ulek di dapur Pendopo Rasa"
            className="rounded-lg aspect-[4/3] border border-[#E6DDD2]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CHEFS.map((chef) => (
          <article
            key={chef.id}
            className="bg-[#F2EAE0] border border-[#E6DDD2] rounded-lg overflow-hidden grid grid-cols-1 sm:grid-cols-12"
          >
            <div className="sm:col-span-5 aspect-[3/4] sm:aspect-auto">
              <PhotoFrame
                src={chef.foto}
                alt={chef.altFoto}
                caption={chef.nama}
                className="w-full h-full"
                imgClassName="object-top"
              />
            </div>
            <div className="sm:col-span-7 p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h3 className="font-brand text-2xl uppercase text-[#2B1E17]">
                  {chef.nama}
                </h3>
                <p className="text-xs font-semibold text-[#9B6136]">{chef.jabatan}</p>
                <p className="text-xs text-[#777777]">
                  {chef.daerahAsal} · {chef.pengalaman}
                </p>
                <p className="text-sm text-[#444444] pt-1">
                  <span className="font-semibold text-[#2B1E17]">Keahlian: </span>
                  {chef.spesialisasi}
                </p>
              </div>
              <blockquote className="text-sm italic text-[#555555] pt-3 border-t border-[#D8CEC2]">
                “{chef.kutipan}”
              </blockquote>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Halaman Ulasan Tamu                                                        */
/* -------------------------------------------------------------------------- */
export function ReviewsPage() {
  const [reviews, setReviews] = useState<TestimonialItem[]>(TESTIMONIALS);
  const [nama, setNama] = useState('');
  const [kota, setKota] = useState('Jakarta');
  const [hidanganFavorit, setHidanganFavorit] = useState('Rendang Daging Minang');
  const [komentar, setKomentar] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function handleAddReview(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim() || !komentar.trim()) return;
    const entry: TestimonialItem = {
      id: `tamu-${Date.now()}`,
      nama: nama.trim(),
      status: 'Tamu Terverifikasi',
      kota: kota.trim() || 'Indonesia',
      hidanganFavorit,
      komentar: komentar.trim(),
      foto: HERO_IMAGE.src,
      altFoto: HERO_IMAGE.alt,
    };
    setReviews((prev) => [entry, ...prev]);
    setNama('');
    setKomentar('');
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="text-center space-y-2 border-b border-[#E6DDD2] pb-8">
        <h1 className="font-script text-4xl sm:text-5xl text-[#B57647]">
          Kata Pencinta Kuliner
        </h1>
        <p className="text-base text-[#555555]">
          Kesan para tamu setelah menikmati hidangan Nusantara di {BRAND_INFO.nama}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 grid grid-cols-1 gap-5">
          {reviews.map((item) => (
            <article
              key={item.id}
              className="bg-[#382820] text-white rounded-lg overflow-hidden grid grid-cols-1 sm:grid-cols-12"
            >
              <div className="sm:col-span-4 aspect-[4/3] sm:aspect-auto">
                <PhotoFrame
                  src={item.foto}
                  alt={item.altFoto}
                  caption={item.nama}
                  className="w-full h-full"
                />
              </div>
              <div className="sm:col-span-8 p-6 space-y-2.5 flex flex-col justify-center">
                <div>
                  <h2 className="text-lg font-semibold text-[#E0A97B]">{item.nama}</h2>
                  <p className="text-xs font-semibold text-white">
                    {item.status} · {item.kota}
                  </p>
                </div>
                <p className="text-sm italic text-[#EAEAEA] leading-relaxed">
                  “{item.komentar}”
                </p>
                <p className="text-xs text-[#E0A97B]">
                  Favorit: {item.hidanganFavorit}
                </p>
              </div>
            </article>
          ))}
        </div>

        <form
          onSubmit={handleAddReview}
          className="lg:col-span-5 bg-[#2B1E17] text-white rounded-lg p-6 space-y-4"
        >
          <h2 className="font-script text-3xl text-[#E0A97B]">
            Bagikan Pengalaman
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[#CCCCCC] mb-1">
              Nama Anda
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Adi Nugroho"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] text-[#222222] rounded-md"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#CCCCCC] mb-1">
                Kota Asal
              </label>
              <input
                type="text"
                value={kota}
                onChange={(e) => setKota(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] text-[#222222] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CCCCCC] mb-1">
                Menu Favorit
              </label>
              <input
                type="text"
                value={hidanganFavorit}
                onChange={(e) => setHidanganFavorit(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] text-[#222222] rounded-md"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CCCCCC] mb-1">
              Ulasan Singkat
            </label>
            <textarea
              rows={3}
              required
              value={komentar}
              onChange={(e) => setKomentar(e.target.value)}
              placeholder="Ceritakan cita rasa dan suasana bersantap Anda..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] text-[#222222] rounded-md"
            />
          </div>
          {submitted && (
            <p className="text-xs font-medium text-emerald-300">
              Terima kasih! Ulasan Anda berhasil ditambahkan.
            </p>
          )}
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] cursor-pointer"
          >
            Kirim Ulasan
          </button>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Halaman Buat Akun & Masuk Anggota                                          */
/* -------------------------------------------------------------------------- */
interface LoginPageProps {
  member: MemberAccount | null;
  onLogin: (user: MemberAccount, token: string) => void;
  onLogout: () => void;
  onNavigate: (page: PageRoute) => void;
}

export function LoginPage({ member, onLogin, onLogout, onNavigate }: LoginPageProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [nama, setNama] = useState('');
  const [telepon, setTelepon] = useState('');
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  function switchMode(nextMode: 'register' | 'login') {
    setMode(nextMode);
    setErrorMsg('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'register') {
      if (nama.trim().length < 2) {
        setErrorMsg('Masukkan nama lengkap minimal 2 karakter.');
        return;
      }
      if (!email.includes('@')) {
        setErrorMsg('Masukkan alamat email yang valid.');
        return;
      }
      if (sandi.length < 6) {
        setErrorMsg('Kata sandi minimal 6 karakter.');
        return;
      }
    } else {
      if (!email.includes('@') || !sandi) {
        setErrorMsg('Masukkan alamat email dan kata sandi Anda.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { nama, email, telepon, sandi }
          : { email, sandi };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal memproses akun.');
        return;
      }
      onLogin(data.user, data.token);
      setSandi('');
    } catch {
      setErrorMsg('Gagal terhubung ke server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-14">
      <div className="bg-[#FFFDF9] border border-[#E6DDD2] rounded-lg p-8 space-y-6">
        {member ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#2B1E17] text-[#E0A97B] flex items-center justify-center">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-[#9B6136] font-semibold uppercase">
                  {member.tingkat}
                </p>
                <h1 className="font-brand text-3xl uppercase text-[#2B1E17]">
                  {member.nama}
                </h1>
              </div>
            </div>

            <div className="bg-[#F2EAE0] border border-[#E6DDD2] rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#777777]">Email Terdaftar</span>
                <span className="font-medium text-[#2B1E17]">{member.email}</span>
              </div>
              {member.telepon && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#777777]">Nomor WhatsApp</span>
                  <span className="font-medium text-[#2B1E17] tabular-nums">
                    {member.telepon}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <span className="text-[#777777]">Saldo Poin Pendopo</span>
                <span className="font-bold text-[#9B6136] tabular-nums">
                  {member.poin} Poin
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('pesan-online')}
                className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] cursor-pointer"
              >
                Pesan Online
              </button>
              <button
                type="button"
                onClick={() => onNavigate('reservasi')}
                className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#F2EAE0] hover:bg-[#E6DDD2] text-[#2B1E17] cursor-pointer"
              >
                Reservasi Meja
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#2B1E17] text-[#E0A97B] cursor-pointer"
              >
                Keluar Akun
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="text-center space-y-1">
              <h1 className="font-script text-4xl text-[#B57647]">
                {mode === 'register' ? 'Buat Akun Anggota' : 'Masuk Anggota'}
              </h1>
              <p className="text-sm text-[#555555]">
                {mode === 'register'
                  ? `Daftar gratis untuk mendapatkan 100 poin awal dan kemudahan pemesanan di ${BRAND_INFO.nama}.`
                  : `Masuk ke akun ${BRAND_INFO.nama} Anda untuk melihat saldo poin anggota.`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-[#F2EAE0] p-1 rounded-full border border-[#E6DDD2]">
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 text-xs sm:text-sm font-semibold rounded-full transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#2B1E17] text-[#E0A97B]'
                    : 'text-[#444444] hover:text-[#2B1E17]'
                }`}
              >
                Buat Akun
              </button>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 text-xs sm:text-sm font-semibold rounded-full transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#2B1E17] text-[#E0A97B]'
                    : 'text-[#444444] hover:text-[#2B1E17]'
                }`}
              >
                Sudah Punya Akun
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#444444] mb-1">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      placeholder="Contoh: Putri Maharani"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#444444] mb-1">
                      Nomor WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={telepon}
                      onChange={(e) => setTelepon(e.target.value)}
                      placeholder="0812-3456-7890"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#444444] mb-1">
                  Alamat Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#444444] mb-1">
                  Kata Sandi
                </label>
                <input
                  type="password"
                  required
                  value={sandi}
                  onChange={(e) => setSandi(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? 'Memproses...'
                  : mode === 'register'
                  ? 'Daftar Akun Sekarang'
                  : 'Masuk Sekarang'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Halaman Kontak & Lokasi                                                    */
/* -------------------------------------------------------------------------- */
export function ContactPage() {
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [subjek, setSubjek] = useState('Jamuan Keluarga / Katering');
  const [pesan, setPesan] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleContact(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (!nama.trim() || !email.trim() || !pesan.trim()) {
      setErrorMsg('Mohon lengkapi nama, email, dan isi pesan Anda.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama, email, subjek, pesan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal mengirim pesan.');
        return;
      }
      setSent(true);
      setNama('');
      setEmail('');
      setPesan('');
    } catch {
      setErrorMsg('Kendala jaringan saat mengirim pesan.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full bg-[#FAF6F0] py-14 px-4 sm:px-6 space-y-12">
      {/* Judul Skrip Kayu Manis + Kotak Dua Warna Jam Buka & Info Kontak */}
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="font-script text-4xl sm:text-5xl text-[#B57647]">
            Hubungi Kami
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 rounded-sm overflow-hidden shadow-xs">
          {/* Kiri: Jam Buka (Latar Kayu Manis, Teks Putih) */}
          <div className="bg-[#9A5F36] text-white p-10 text-center flex flex-col justify-center space-y-3">
            <h2 className="text-xl font-bold text-white mb-1">Jam Buka</h2>
            {BRAND_INFO.jamBuka.map((item) => (
              <p key={item.hari} className="text-sm text-white/95 tabular-nums">
                {item.hari}: {item.jam}
              </p>
            ))}
          </div>

          {/* Kanan: Info Kontak (Latar Espresso Tua, Teks Putih) */}
          <div className="bg-[#2B1E17] text-white p-10 text-center flex flex-col justify-center space-y-3">
            <h2 className="text-xl font-bold text-white mb-1">Info Kontak</h2>
            <p className="text-sm text-white/95">{BRAND_INFO.alamat}</p>
            <p className="text-sm text-white/95 tabular-nums">
              {BRAND_INFO.telepon} · WhatsApp {BRAND_INFO.whatsapp}
            </p>
            <p className="text-sm text-white/95">{BRAND_INFO.email}</p>
          </div>
        </div>
      </div>

      {/* Peta Lokasi & Formulir Kirim Pesan */}
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-[#2B1E17] text-white rounded-sm p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="font-script text-3xl text-[#E0A97B]">
              Lokasi Kemang
            </h2>
            <p className="text-sm text-[#E5DCD5] leading-relaxed">
              Terletak di jantung kawasan kuliner Kemang Raya, Jakarta Selatan. Tersedia area parkir luas dengan layanan valet gratis dan ruang VIP berkapasitas hingga 24 tamu.
            </p>
          </div>
          <div className="pt-4 border-t border-[#4A352A] text-xs text-[#E0A97B] space-y-1">
            <p>Koordinat: 6.2615° LS, 106.8147° BT</p>
            <p>Kemang Raya, Mampang Prapatan, Jakarta Selatan</p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#F2EAE0] border border-[#E6DDD2] rounded-sm p-6 sm:p-8">
          {sent ? (
            <div className="py-8 space-y-4">
              <div className="flex items-center gap-2 text-[#B57647]">
                <CheckCircle2 className="w-6 h-6" />
                <h2 className="font-brand text-2xl uppercase text-[#2B1E17]">
                  Pesan Anda Terkirim
                </h2>
              </div>
              <p className="text-sm text-[#555555]">
                Tim pelayanan tamu Pendopo Rasa akan menghubungi Anda maksimal dalam 1×24 jam kerja.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#B57647] text-[#1E140E] cursor-pointer"
              >
                Kirim Pesan Lainnya
              </button>
            </div>
          ) : (
            <form onSubmit={handleContact} className="space-y-4">
              <h2 className="font-brand text-2xl uppercase text-[#2B1E17]">
                Kirim Pesan Langsung
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#444444] mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Nama Anda"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#444444] mb-1">
                    Alamat Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#444444] mb-1">
                  Topik Pertanyaan
                </label>
                <select
                  value={subjek}
                  onChange={(e) => setSubjek(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md"
                >
                  <option value="Jamuan Keluarga / Katering">
                    Jamuan Keluarga / Katering
                  </option>
                  <option value="Paket Nasi Kotak Kantor">Paket Nasi Kotak Kantor</option>
                  <option value="Kerja Sama Acara">Kerja Sama Acara</option>
                  <option value="Saran & Masukan">Saran &amp; Masukan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#444444] mb-1">
                  Pesan
                </label>
                <textarea
                  rows={4}
                  required
                  value={pesan}
                  onChange={(e) => setPesan(e.target.value)}
                  placeholder="Tuliskan kebutuhan acara atau pertanyaan Anda..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="px-8 py-2.5 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Mengirim...' : 'Kirim Pesan'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
