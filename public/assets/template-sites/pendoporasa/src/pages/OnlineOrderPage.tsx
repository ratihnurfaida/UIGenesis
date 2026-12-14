import { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { CartItem, MenuItem, PageRoute } from '../types';
import { MENU_ITEMS, formatRupiah } from '../data/restaurantData';
import { PhotoFrame } from '../components/PhotoFrame';

interface OnlineOrderPageProps {
  cart: CartItem[];
  onAddToCart: (item: MenuItem) => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onNavigate: (page: PageRoute) => void;
}

interface CompletedOrder {
  id: string;
  nama: string;
  alamat: string;
  kota: string;
  metodeBayar: string;
  total: number;
  status: string;
  items: Array<{ id: string; nama: string; harga: number; qty: number }>;
}

const PAYMENT_METHODS = [
  'QRIS (Semua E-Wallet & Mobile Banking)',
  'Transfer Bank (BCA / Mandiri)',
  'GoPay / OVO / DANA',
  'Bayar di Tempat (COD)',
];

export function OnlineOrderPage({
  cart,
  onAddToCart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNavigate,
}: OnlineOrderPageProps) {
  const [nama, setNama] = useState('');
  const [telepon, setTelepon] = useState('');
  const [alamat, setAlamat] = useState('');
  const [kota, setKota] = useState('Jakarta Selatan');
  const [metodeBayar, setMetodeBayar] = useState(PAYMENT_METHODS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<CompletedOrder | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  const subtotal = cart.reduce((sum, entry) => sum + entry.menu.harga * entry.qty, 0);
  const ongkir = subtotal === 0 ? 0 : subtotal >= 150000 ? 0 : 15000;
  const pajak = Math.round(subtotal * 0.1);
  const total = subtotal + ongkir + pajak;

  function handleAddMenu(item: MenuItem) {
    onAddToCart(item);
    setAddedId(item.id);
    setTimeout(() => setAddedId(null), 1200);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (cart.length === 0) {
      setErrorMsg('Pilih minimal satu hidangan dari daftar menu di atas.');
      return;
    }
    if (!nama.trim() || !telepon.trim() || !alamat.trim()) {
      setErrorMsg('Mohon lengkapi nama penerima, nomor WhatsApp, dan alamat pengiriman.');
      return;
    }

    setSubmitting(true);
    try {
      const payloadItems = cart.map((entry) => ({
        id: entry.menu.id,
        nama: entry.menu.nama,
        harga: entry.menu.harga,
        qty: entry.qty,
      }));
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama,
          telepon,
          alamat,
          kota,
          metodeBayar,
          items: payloadItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal membuat pesanan.');
        return;
      }
      setReceipt(data.order);
      onClearCart();
    } catch {
      setErrorMsg('Kendala koneksi saat mengirim pesanan. Silakan coba kembali.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* 1. Bagian Pertama: Daftar Menu Nusantara */}
      <section className="w-full bg-[#FAF6F0] py-14 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center">
            <h1 className="font-script text-4xl sm:text-5xl text-[#B57647]">
              Menu Masakan Nusantara
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {MENU_ITEMS.map((item) => {
              const justAdded = addedId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-md overflow-hidden shadow-xs flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#E6DDD2]">
                    <PhotoFrame
                      src={item.gambar || ''}
                      alt={item.altGambar || item.nama}
                      caption={item.nama}
                      className="w-full h-full"
                      imgClassName="hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span className="absolute top-0 right-0 bg-[#B57647]/95 text-[#1E140E] text-sm font-bold px-3.5 py-1.5 tabular-nums">
                      {formatRupiah(item.harga)}
                    </span>
                    <div className="absolute bottom-0 inset-x-0 bg-[#B57647]/90 py-2.5 px-2 text-center">
                      <h2 className="text-sm font-semibold uppercase tracking-wide text-[#1E140E] truncate">
                        {item.nama}
                      </h2>
                    </div>
                  </div>

                  <div className="bg-[#382820] p-5 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => handleAddMenu(item)}
                      className={`px-6 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                        justAdded
                          ? 'bg-[#FAF6F0] text-[#2B1E17]'
                          : 'bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E]'
                      }`}
                    >
                      {justAdded ? 'Ditambahkan' : 'Masukkan Keranjang'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Bagian Kedua: Keranjang Pesanan (Cart) */}
      <section className="w-full bg-[#F2EAE0] border-t border-[#E6DDD2] py-14 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="text-center">
            <h2 className="font-script text-4xl text-[#B57647]">
              Keranjang Pesanan
            </h2>
          </div>

          <div className="bg-[#FFFDF9] border border-[#E6DDD2] rounded-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6DDD2] pb-3">
              <div className="flex items-center gap-2 font-brand text-xl uppercase text-[#2B1E17]">
                <ShoppingBag className="w-5 h-5 text-[#B57647]" />
                <span>Daftar Hidangan Dipilih</span>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-semibold text-[#666666] hover:text-red-700 cursor-pointer"
                >
                  Kosongkan Keranjang
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#666666]">
                Keranjang Anda masih kosong. Klik tombol <strong>Masukkan Keranjang</strong> pada daftar menu di atas untuk menambahkan hidangan.
              </p>
            ) : (
              <ul className="divide-y divide-[#E6DDD2]">
                {cart.map((entry) => (
                  <li
                    key={entry.menu.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-base font-semibold text-[#2B1E17]">
                        {entry.menu.nama}
                      </p>
                      <p className="text-xs text-[#777777] tabular-nums">
                        {formatRupiah(entry.menu.harga)} / porsi
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center border border-[#D8CEC2] rounded-full overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.menu.id, -1)}
                          aria-label={`Kurangi ${entry.menu.nama}`}
                          className="p-2 text-[#2B1E17] hover:bg-[#F2EAE0] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-sm font-semibold tabular-nums">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.menu.id, 1)}
                          aria-label={`Tambah ${entry.menu.nama}`}
                          className="p-2 text-[#2B1E17] hover:bg-[#F2EAE0] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="w-28 text-right text-sm font-bold text-[#2B1E17] tabular-nums">
                        {formatRupiah(entry.menu.harga * entry.qty)}
                      </span>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(entry.menu.id)}
                        aria-label={`Hapus ${entry.menu.nama}`}
                        className="p-2 text-[#777777] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* 3. Bagian Ketiga: Checkout & Konfirmasi Pesanan */}
      <section className="w-full bg-[#FAF6F0] border-t border-[#E6DDD2] py-14 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center">
            <h2 className="font-script text-4xl text-[#B57647]">Checkout</h2>
          </div>

          {receipt ? (
            <div className="bg-[#F2EAE0] border border-[#E6DDD2] rounded-md p-8 space-y-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-[#B57647] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#9B6136] uppercase">
                    Pesanan Diterima · {receipt.id}
                  </p>
                  <h3 className="font-brand text-3xl uppercase text-[#2B1E17] mt-1">
                    Terima Kasih, {receipt.nama}
                  </h3>
                  <p className="text-sm text-[#555555] mt-1">
                    Status saat ini: <strong className="text-[#2B1E17]">{receipt.status}</strong>
                  </p>
                </div>
              </div>

              <div className="border-y border-[#D8CEC2] py-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#666666]">Alamat Pengiriman</span>
                  <span className="text-[#2B1E17] font-medium text-right max-w-sm">
                    {receipt.alamat}, {receipt.kota}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">Metode Pembayaran</span>
                  <span className="text-[#2B1E17] font-medium">{receipt.metodeBayar}</span>
                </div>
              </div>

              <div className="space-y-2">
                <ul className="divide-y divide-[#E6DDD2] text-sm">
                  {receipt.items.map((item) => (
                    <li key={item.id} className="py-2 flex justify-between">
                      <span>
                        {item.nama} × {item.qty}
                      </span>
                      <span className="font-medium tabular-nums">
                        {formatRupiah(item.harga * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-3 border-t border-[#D8CEC2] flex justify-between text-base font-bold text-[#2B1E17]">
                  <span>Total Pembayaran</span>
                  <span className="tabular-nums text-[#9B6136]">
                    {formatRupiah(receipt.total)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#9B6136] text-[#1E140E] cursor-pointer"
                >
                  Buat Pesanan Baru
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('beranda')}
                  className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#2B1E17] text-[#E0A97B] cursor-pointer"
                >
                  Kembali ke Beranda
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleCheckout}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              <div className="lg:col-span-7 bg-[#F2EAE0] border border-[#E6DDD2] rounded-md p-6 space-y-4">
                <h3 className="font-brand text-2xl uppercase text-[#2B1E17]">
                  Data Pengiriman &amp; Pembayaran
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#444444] mb-1">
                      Nama Lengkap Penerima
                    </label>
                    <input
                      type="text"
                      required
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      placeholder="Contoh: Rizky Pratama"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md focus:outline-none focus:border-[#B57647]"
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
                      placeholder="0812-3456-7890"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md focus:outline-none focus:border-[#B57647]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#444444] mb-1">
                      Wilayah Pengiriman
                    </label>
                    <select
                      value={kota}
                      onChange={(e) => setKota(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md focus:outline-none focus:border-[#B57647]"
                    >
                      <option value="Jakarta Selatan">Jakarta Selatan</option>
                      <option value="Jakarta Pusat">Jakarta Pusat</option>
                      <option value="Jakarta Barat">Jakarta Barat</option>
                      <option value="Jakarta Timur">Jakarta Timur</option>
                      <option value="Jakarta Utara">Jakarta Utara</option>
                      <option value="Tangerang Selatan / Depok / Bekasi">
                        Tangerang Selatan / Depok / Bekasi
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#444444] mb-1">
                      Metode Pembayaran
                    </label>
                    <select
                      value={metodeBayar}
                      onChange={(e) => setMetodeBayar(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md focus:outline-none focus:border-[#B57647]"
                    >
                      {PAYMENT_METHODS.map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#444444] mb-1">
                    Alamat Lengkap
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    placeholder="Jl. Bangka Raya No. 14, Pela Mampang..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8CEC2] rounded-md focus:outline-none focus:border-[#B57647]"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#2B1E17] text-white rounded-md p-6 space-y-5">
                <h3 className="font-brand text-2xl uppercase text-[#E0A97B]">
                  Ringkasan Pembayaran
                </h3>
                <div className="space-y-2.5 text-sm text-[#E5DCD5]">
                  <div className="flex justify-between">
                    <span>Subtotal Hidangan</span>
                    <span className="tabular-nums">{formatRupiah(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Ongkos Kirim</span>
                    <span className="tabular-nums">
                      {subtotal === 0
                        ? formatRupiah(0)
                        : ongkir === 0
                        ? 'Gratis'
                        : formatRupiah(ongkir)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>PPN Restoran (10%)</span>
                    <span className="tabular-nums">{formatRupiah(pajak)}</span>
                  </div>
                  <div className="pt-3 border-t border-[#4A352A] flex justify-between text-base font-bold text-white">
                    <span>Total Pembayaran</span>
                    <span className="tabular-nums text-[#E0A97B]">
                      {formatRupiah(total)}
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-red-200 bg-red-950/60 border border-red-800 rounded-md px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || cart.length === 0}
                  className="w-full py-3 px-5 rounded-full text-sm font-semibold bg-[#B57647] hover:bg-[#E0A97B] text-[#1E140E] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Memproses Pesanan...' : 'Buat Pesanan Sekarang'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
