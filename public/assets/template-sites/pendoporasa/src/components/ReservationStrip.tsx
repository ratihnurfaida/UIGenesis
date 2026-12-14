import { useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { QuickReservationPrefill } from '../pages/HomePage';

interface ReservationStripProps {
  onQuickReserve: (prefill: QuickReservationPrefill) => void;
}

export function ReservationStrip({ onQuickReserve }: ReservationStripProps) {
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().split('T')[0]);
  const [jam, setJam] = useState('19:00');
  const [jumlahTamu, setJumlahTamu] = useState(3);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onQuickReserve({ tanggal, jam, jumlahTamu });
  }

  return (
    <section className="w-full bg-[#2B1E17] py-9 px-4">
      <div className="max-w-5xl mx-auto text-center space-y-6">
        <h2 className="font-script text-3xl sm:text-4xl text-[#E0A97B]">
          Reservasi Meja
        </h2>

        <form
          onSubmit={handleSubmit}
          className="flex flex-wrap items-center justify-center gap-3 sm:gap-4"
        >
          <div className="flex items-center bg-white rounded-full overflow-hidden h-11 px-4 w-full sm:w-52">
            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              aria-label="Tanggal reservasi"
              className="w-full text-sm text-[#382820] bg-transparent focus:outline-none tabular-nums"
            />
            <Calendar className="w-4 h-4 text-[#555555] shrink-0 ml-2" />
          </div>

          <div className="flex items-center bg-white rounded-full overflow-hidden h-11 px-4 w-full sm:w-44">
            <select
              value={jam}
              onChange={(e) => setJam(e.target.value)}
              aria-label="Jam kedatangan"
              className="w-full text-sm text-[#382820] bg-transparent focus:outline-none tabular-nums"
            >
              {['11:00', '12:30', '14:00', '17:30', '19:00', '20:30'].map((slot) => (
                <option key={slot} value={slot}>
                  {slot} WIB
                </option>
              ))}
            </select>
            <Clock className="w-4 h-4 text-[#555555] shrink-0 ml-2" />
          </div>

          <div className="flex items-center bg-white rounded-full overflow-hidden h-11 px-4 w-full sm:w-40">
            <select
              value={jumlahTamu}
              onChange={(e) => setJumlahTamu(Number(e.target.value))}
              aria-label="Jumlah tamu"
              className="w-full text-sm text-[#382820] bg-transparent focus:outline-none"
            >
              {[2, 3, 4, 6, 8, 12].map((n) => (
                <option key={n} value={n}>
                  {n} Orang
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="h-11 px-8 rounded-full bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] text-sm font-semibold transition-colors cursor-pointer w-full sm:w-auto whitespace-nowrap"
          >
            Pesan Meja
          </button>
        </form>
      </div>
    </section>
  );
}
