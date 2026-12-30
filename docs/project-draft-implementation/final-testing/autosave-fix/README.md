# Tahap 3E.1 — Perbaikan konflik autosave

## Akar masalah

Saat draft Template dibuka ulang dalam tab yang sama, penutupan editor dapat
menyimpan perubahan ke antrean lama setelah GET untuk pembukaan ulang.
Antrean baru memakai revision sebelum PUT lama selesai. PUT kedua ditolak
sebagai konflik walaupun tidak ada tab lain.

Respons PUT yang hilang juga tidak dapat dibedakan dari perubahan tab lain
melalui perbandingan JSON saja. Pemrosesan Laravel sebelumnya dapat mengubah
whitespace, string kosong, dan objek kosong. Recovery lama tanpa revision
langsung ditandai konflik ketika menemukan draft server.

## Perubahan

- `public/assets/js/draft-sync.js` menggunakan kembali record per draft,
  menunggu antrean sebelum membuka ulang, dan menjaga perubahan selama GET
  berlangsung. Recovery yang berbeda tetap tersedia untuk ditinjau.
- `public/assets/js/dashboard.js` menyelesaikan editor sebelum membuka draft.
  Recovery lama diperiksa terhadap data server. Salinan lama dipertahankan dan
  penanda impor mencegah impor berulang.
- PUT membawa `request_id` yang sama pada retry. Backend menyimpan bukti
  permintaan di `activity_logs` dalam transaksi yang sama dengan perubahan
  revision. Replay tidak menaikkan revision. Jika server sudah lebih baru,
  perubahan lokal tetap ditahan untuk peninjauan.
- `UserDraftController`, `MultipleDraftManager`, dan `bootstrap/app.php`
  mempertahankan tipe JSON serta whitespace payload draft. Pengecualian
  middleware hanya berlaku pada endpoint draft. Klien lama tanpa request ID
  tetap memakai pemeriksaan revision.
- Tidak ada perubahan skema. Setiap autosave baru mencatat satu bukti di
  `activity_logs`. Pertumbuhan log perlu dipantau pada penggunaan jangka panjang.

## Batasan

Recovery lama yang berbeda atau tidak dapat diverifikasi tetap memerlukan
peninjauan. Recovery lokal asli tidak dihapus oleh proses impor. Data draft
akun utama, termasuk draft yang dilaporkan, tidak diperiksa atau diubah.
