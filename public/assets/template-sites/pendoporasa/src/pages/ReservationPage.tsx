import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2 } from 'lucide-react';
import { BRAND_INFO, HERO_IMAGE } from '../data/restaurantData';
import { PhotoFrame } from '../components/PhotoFrame';
import { QuickReservationPrefill } from './HomePage';

interface ReservationItem {
  id: string;
  nama: string;
  telepon: string;
  tanggal: string;
  jam: string;
  jumlahTamu: number;
  area: string;
}

interface ReservationPageProps {
  prefill?: QuickReservationPrefill | null;
}

export function ReservationPage({ prefill }: ReservationPageProps) {
  const [nama, setNama] = useState('');
  const [telepon, setTelepon] = useState('');
  const [email, setEmail] = useState('');
  const [tanggal, setTanggal] = useState(
    () => prefill?.tanggal || new Date().toISOString().split('T')[0]
  );
  const [jam, setJam] = useState(() => prefill?.jam || '19:00');
  const [jumlahTamu, setJumlahTamu] = useState(() => prefill?.jumlahTamu || 4);
  const [area, setArea] = useState('Pendopo Utama');
  const [catatan, setCatatan] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmed, setConfirmed] = useState<ReservationItem | null>(null);

  useEffect(() => {
    if (prefill) {
      setTanggal(prefill.tanggal);
      setJam(prefill.jam);
      setJumlahTamu(prefill.jumlahTamu);
    }
  }, [prefill]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (!nama.trim() || !telepon.trim() || !tanggal || !jam) {
      setErrorMsg('Mohon lengkapi nama, nomor WhatsApp, tanggal, dan jam kedatangan.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama,
          telepon,
          email,
          tanggal,
          jam,
          jumlahTamu,
          area,
          catatan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal menyimpan reservasi.');
        return;
      }
      setConfirmed(data.reservation);
    } catch {
      setErrorMsg('Kendala jaringan saat mengirim reservasi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="text-center space-y-2 border-b border-[#E6DDD2] pb-8">
        <h1 className="font-script text-4xl sm:text-5xl text-[#B57647]">
          Reservasi Meja
        </h1>
        <p className="text-base text-[#555555]">
          Amankan meja untuk makan siang keluarga, jamuan kantor, atau perayaan spesial di {BRAND_INFO.nama}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#E6DDD2] rounded-lg p-6 sm:p-8">
          {confirmed ? (
            <div className="space-y-6 py-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-[#B57647] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#9B6136] uppercase">
                    Kode Reservasi · {confirmed.id}
                  </p>
                  <h2 className="font-brand text-3xl uppercase text-[#2B1E17] mt-1">
                    Meja Anda Telah Dipesan
                  </h2>
                  <p className="text-sm text-[#555555] mt-1">
                    Tunjukkan kode reservasi ini kepada penerima tamu saat tiba di Pendopo Rasa.
                  </p>
                </div>
              </div>

              <div className="bg-[#F2EAE0] border border-[#E6DDD2] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#777777]">Nama Pemesan</p>
                  <p className="font-semibold text-[#2B1E17]">{confirmed.nama}</p>
                </div>
                <div>
                  <p className="text-xs text-[#777777]">Nomor WhatsApp</p>
                  <p className="font-semibold text-[#2B1E17] tabular-nums">{confirmed.telepon}</p>
                </div>
                <div>
                  <p className="text-xs text-[#777777]">Tanggal &amp; Jam</p>
                  <p className="font-semibold text-[#2B1E17] tabular-nums">
                    {confirmed.tanggal} · {confirmed.jam} WIB
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#777777]">Jumlah Tamu &amp; Area</p>
                  <p className="font-semibold text-[#2B1E17]">
                    {confirmed.jumlahTamu} Orang · {confirmed.area}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setConfirmed(null)}
                className="px-7 py-2.5 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] cursor-pointer"
              >
                Buat Reservasi Baru
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center gap-2 text-[#2B1E17]">
                <CalendarDays className="w-5 h-5 text-[#B57647]" />
                <h2 className="font-brand text-2xl uppercase">
                  Formulir Pemesanan Meja
                </h2>
              </div>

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
                    placeholder="Contoh: Ibu Dewi Lestari"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8CEC2] rounded-md bg-[#FFFDF9] focus:outline-none focus:border-[#B57647]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#444444] mb-1">
                    Nomor WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={telepon}
                    onChange={(e) => setTelepon(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8CEC2] rounded-md bg-[#FFFDF9] focus:outline-none focus:border-[#B57647]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#444444] mb-1">
                    Tanggal Kunjungan
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8CEC2] rounded-md bg-[#FFFDF9] focus:outline-none focus:border-[#B57647]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#444444] mb-1">
                    Jam Kedatangan (WIB)
                  </label>
                  <select
                    value={jam}
                    onChange={(e) => setJam(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8CEC2] rounded-md bg-[#FFFDF9] focus:outline-none focus:border-[#B57647]"
                  >
                    {['11:00', '12:30', '14:00', '17:30', '19:00', '20:30'].map((t) => (
                      <option key={t} value={t}>
                        {t} WIB
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#444444] mb-1">
                    Jumlah Tamu
                  </label>
                  <select
                    value={jumlahTamu}
                    onChange={(e) => setJumlahTamu(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8CEC2] rounded-md bg-[#FFFDF9] focus:outline-none focus:border-[#B57647]"
                  >
                    {[2, 3, 4, 6, 8, 12, 20].map((n) => (
                      <option key={n} value={n}>
                        {n} Orang
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#444444] mb-1">
                    Pilihan Area Duduk
                  </label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8CEC2] rounded-md bg-[#FFFDF9] focus:outline-none focus:border-[#B57647]"
                  >
                    <option value="Pendopo Utama">Pendopo Utama (Non-Smoking)</option>
                    <option value="Teras Taman">Teras Taman (Outdoor Asri)</option>
                    <option value="Ruang VIP Keluarga">Ruang VIP Keluarga (Privat)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#444444] mb-1">
                    Email Konfirmasi (Opsional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8CEC2] rounded-md bg-[#FFFDF9] focus:outline-none focus:border-[#B57647]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#444444] mb-1">
                  Catatan Khusus
                </label>
                <textarea
                  rows={2}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: Mohon siapkan 1 kursi bayi dan meja dekat taman."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8CEC2] rounded-md bg-[#FFFDF9] focus:outline-none focus:border-[#B57647]"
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
                className="w-full py-3 px-6 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Mengirim Reservasi...' : 'Konfirmasi Reservasi Meja'}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between bg-[#2B1E17] text-white rounded-lg overflow-hidden">
          <PhotoFrame
            src={HERO_IMAGE.src}
            alt={HERO_IMAGE.alt}
            caption="Ruang makan Pendopo Rasa"
            className="aspect-[16/10]"
          />
          <div className="p-6 space-y-4">
            <h3 className="font-script text-3xl text-[#E0A97B]">
              Informasi Kunjungan
            </h3>
            <p className="text-sm text-[#E5DCD5] leading-relaxed">
              {BRAND_INFO.alamat}
            </p>
            <div className="space-y-1.5 text-sm text-[#E5DCD5]">
              {BRAND_INFO.jamBuka.map((item) => (
                <div key={item.hari} className="flex justify-between">
                  <span>{item.hari}</span>
                  <span className="font-medium text-white tabular-nums">{item.jam}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#C7B7AB] pt-2 border-t border-[#4A352A]">
              Tersedia parkir valet gratis dan musala yang nyaman di area belakang pendopo.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
