# Perubahan frontend

## Berkas aplikasi

- `public/assets/js/draft-sync.js` menyediakan antrean autosave per draft, penyimpanan recovery per akun, penguncian tab melalui Web Locks, retry, dan penanganan konflik.
- `public/assets/js/dashboard.js` menghubungkan formulir, editor, preview, resume, dan penyimpanan manual ke antrean tersebut. Membuka proyek tidak membuat draft. Pembatalan menghapus draft terkait melalui API dengan revision.
- Pilihan palet dan ringkasan desain dipulihkan dari payload tanpa memanggil AI. Respons resume yang sudah kedaluwarsa diabaikan ketika pengguna berpindah halaman.
- Editor menunggu iframe siap dan menyimpan perubahan konten saat terjadi. Membuka lalu menutup editor tanpa perubahan tidak membuat draft baru.
- `resources/views/dashboard.blade.php` memuat modul baru serta menyediakan indikator status dan dialog peninjauan konflik dengan gaya dialog yang sudah tersedia.

Status menyebutkan proses simpan, keberhasilan autosave, kondisi offline, kegagalan penyimpanan perangkat, sesi berakhir, atau konflik. Dialog konflik menampilkan ringkasan versi server dan lokal, detail opsional, serta pilihan versi server atau salinan lokal.

## Pengujian

`tests/js/draft-sync.test.cjs` menguji antrean dengan server sintetis. `tests/browser/` dan `scripts/run-draft-browser-tests.ps1` menjalankan Chrome dan PHP terhadap MySQL uji yang terisolasi. Router pengujian membatasi endpoint dan memblokir endpoint AI.

Kontrak backend, skema database, integrasi AI, subscription, warna mockup, dan design system dipertahankan.
