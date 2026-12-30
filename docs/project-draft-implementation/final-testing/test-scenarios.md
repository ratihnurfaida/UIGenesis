# Skenario pengujian

Semua operasi tulis dilakukan melalui instance uji terisolasi dengan akun sintetis. Endpoint AI diblokir oleh harness. Hasil AI dan palet disediakan sebagai fixture.

| Skenario | Metode | Hasil |
|---|---|---|
| Banyak draft Template dan AI, autosave independen | Backend, unit JS, browser | Lulus |
| Berpindah desain dan melanjutkan | Browser | Lulus |
| Refresh dan penutupan proses Chrome saat offline | Browser dengan profil persisten | Lulus |
| Sinkronisasi setelah jaringan kembali | Unit JS dan browser | Lulus |
| Konflik revision antartab dan salinan konflik | Unit JS, backend, browser | Lulus |
| Respons create, update, dan simpan manual hilang | Simulasi unit/browser | Lulus |
| Simpan manual, pembaruan proyek dan riwayat versi | Backend dan browser | Lulus |
| Batalkan draft perubahan tanpa menghapus proyek | Backend dan browser | Lulus |
| Hapus draft independen, cegah tautan ganda | Backend dan browser | Lulus |
| Status, kartu tunggal, pencarian, filter, urutan | Browser dashboard | Lulus |
| Draft lama dan proyek AI non-completed | Backend terisolasi | Lulus |
| Lanjut tanpa penggunaan kuota | Backend dan browser fixture | Lulus |
| Thumbnail siap, gagal, dan fallback | Browser, event error sintetis | Lulus |
| Login, logout, proteksi dashboard, CSRF | Browser dengan login sebenarnya pada akun uji | Lulus |
| Akses lintas akun dan sesi berakhir | Backend dan browser | Lulus |
| Ekspor HTML, React, Next.js, Laravel | Browser, pemeriksaan isi ZIP | Lulus |
| Lebar 1440, 1280, 1024, 768, 390, 375, 320 | Browser, pemeriksaan overflow | Lulus |
| Fokus awal dan Tab pada dialog, Escape, fokus drawer mobile kembali ke tombol menu | Browser | Lulus |
| Build proyek hasil ekspor di tiap framework | Belum dijalankan | Belum diverifikasi |
| Kualitas dan waktu respons AI langsung | Memerlukan layanan AI | Belum diverifikasi |
| Audit pembaca layar dan seluruh urutan fokus keyboard | Belum diuji menyeluruh | Belum diverifikasi |
