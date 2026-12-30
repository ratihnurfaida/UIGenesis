# Keamanan dan integritas data

Temuan merupakan analisis statis. Tidak ada percobaan akses lintas akun atau penghapusan pada database aktual.

| Prioritas | Bukti dan dampak | Rekomendasi |
| --- | --- | --- |
| Kritis | UserDraftController:31–50 menerima ID yang tidak ditemukan atau bukan milik akun lalu memilih draft terbaru dan menghapus draft lain akun itu. Tidak terlihat akses ke isi akun lain, tetapi ID salah dapat menimpa draft sendiri. | Tolak ID tak cocok dengan 404. Tanpa ID buat draft baru. Hapus hanya melalui tindakan eksplisit. |
| Tinggi | UserDraftController:36–50 tidak memakai transaksi atau revisi. Dua request bisa saling menimpa atau menghapus draft yang baru dibuat. | ID stabil, transaksi, revisi atomik dan respons konflik 409. |
| Tinggi | ProjectController:186–194 membaca MAX versi lalu insert tanpa lock proyek yang eksplisit. Dua simpan dapat memilih nomor sama. Unique migrasi menolak salah satunya bila terpasang. | Lock baris proyek dalam transaksi dan kontrol revisi, idempotency key untuk pengulangan. |
| Tinggi | UserAssetController:18–27 menulis file ke direktori publik dan mengembalikan URL. Tidak ditemukan penghapusan aset dalam ProjectController:38–49. File bisa diakses melalui URL dan tertinggal setelah proyek dihapus. | Tentukan kebijakan akses dan retensi, catat referensi aset, lakukan pembersihan berbasis referensi setelah persetujuan. |
| Tinggi | ProjectController:99–103 menerima array aiMockup dan HTML kustom; dashboard menampilkan iframe sandbox untuk kode AI (mockups.js:935–942), tetapi ekspor dapat menghasilkan HTML dari konten tersimpan (ProjectExportController:35–63). Konten dapat berbahaya ketika dibuka di luar sandbox. | Validasi struktur dan sanitasi dengan kebijakan eksplisit, uji URL, skrip, event handler dan CSS sebelum render/ekspor. |
| Sedang | ProjectController:204–206 menghapus draft berdasarkan ID dan pemilik tanpa memeriksa kesesuaian dengan project_id yang disimpan. | Verifikasi relasi draft–proyek dan revisi sebelum finalisasi. |
| Sedang | ProjectController:258–290 memeriksa kepemilikan palet sebelum mengaitkan, tetapi pembacaan warna lebih awal dilakukan berdasarkan ID saja. | Batasi seluruh query palet ke pemilik atau palet pustaka yang sah. |
| Sedang | ProjectController:129–140 membuat lookup sebelum transaksi utama. Kegagalan berikutnya dapat meninggalkan baris referensi. | Pindahkan operasi terkait ke transaksi atau buat lookup idempoten. |
| Sedang | DashboardController:60 dan dashboard.js:2645–2650 menyembunyikan draft tambahan yang terkait satu proyek. | Tampilkan tiap working copy secara eksplisit dengan identitasnya. |

## Kontrol yang sudah ada

EnsureSessionUser:12–22 memeriksa sesi dan email. Route dashboard berada di grup auth.session dan menggunakan web middleware CSRF Laravel. Fetch menyertakan token CSRF. ProjectController:154–158 memeriksa pemilik saat update, :38–48 membatasi delete pada pemilik, dan ProjectExportController:27–32 memeriksa pemilik serta status. UserDraftController:11–16 membatasi delete berdasarkan ID dan akun. Transaksi ProjectController:142–209 mencakup proyek, relasi, versi dan penghapusan draft. Pemeriksaan ini belum diuji melalui request HTTP pada tahap audit.

## Penghapusan dan data tertinggal

FK migrasi menghapus versi, halaman, fitur dan relasi palet bersama proyek. generation_runs juga CASCADE, activity_logs menjadi null, exports dapat menolak delete. Palet yang tidak lagi terhubung dan file publik dapat tertinggal. Draft yang menyimpan ID proyek dalam JSON tidak ikut cascade. Tidak ada jaminan penghapusan aset yang masih dipakai proyek lain aman dilakukan tanpa inventaris referensi.

## Batas keamanan

Periksa kebijakan ukuran request, akses file publik, sanitasi HTML, konfigurasi middleware aktual dan perilaku FK pada lingkungan uji terisolasi. Jangan melakukan uji destruktif pada data pengguna.
