# Hasil pengujian 3C.4

## Hasil

Pengujian unit JavaScript lulus 8 kasus. Kasus mencakup antrean independen, respons terlambat, retry POST/PUT setelah respons hilang, konflik revision, recovery offline per akun, kegagalan penyimpanan lokal, jurnal manual, kegagalan pemeriksaan konflik, dan draft server yang hilang.

Pengujian browser Chrome pada PHP dan MySQL terisolasi lulus untuk skenario berikut.

- Membuat beberapa draft, berpindah draft, melanjutkan, serta memulihkan perubahan setelah reload.
- Memutus dan menyambungkan koneksi, menyimulasikan timeout dan kegagalan penyimpanan lokal.
- Konflik dua tab dan menyimpan salinan lokal.
- Menyimpan proyek manual setelah respons pertama hilang, lalu mengulang dengan identitas permintaan yang sama.
- Membuka fixture AI dan palet sintetis tanpa generate ulang, memulihkan pilihan palet serta ringkasan, menjalankan preview dan editor template, memulihkan hasil edit, mengunduh ZIP HTML, serta membatalkan draft perubahan sambil mempertahankan proyek.
- Membuka dan menutup editor tanpa perubahan tidak membuat draft baru.
- Menolak pembacaan draft akun lain dan menampilkan pesan saat sesi berakhir.
- Memeriksa tampilan desktop 1440, tablet 768, dan mobile 390 piksel. Tidak ditemukan overflow horizontal pada pemeriksaan tablet dan mobile.

Router pengujian memblokir endpoint AI. Tidak ada panggilan AI berbayar. Kuota akun uji tetap nol. Pengujian memakai akun sintetis dan instance MySQL uji dengan pemeriksaan identitas koneksi. Server uji dihentikan sesudah pengujian.

## Kendala dan batas

Percobaan awal menemukan autosave saat membuka proyek, kesiapan iframe yang tidak konsisten, direktori ZIP yang belum tersedia di lingkungan uji, dan perlombaan navigasi. Perilaku frontend dan harness disesuaikan sebelum pengujian diulang hingga lulus.

Timeout dan respons hilang disimulasikan pada klien. Hasil AI memakai fixture sintetis sehingga kualitas generasi dan latensi layanan AI tidak diuji. Pengujian ZIP browser memeriksa unduhan HTML; format lain mengikuti pengujian ekspor tahap sebelumnya. Pemulihan setelah browser ditutup memerlukan penyimpanan lokal yang berhasil dan aplikasi yang dapat dibuka kembali. Web Locks membantu koordinasi tab pada browser yang mendukungnya.

Tangkapan tersedia di `screenshots/`. Integrasi kartu, status, dan filter dashboard secara menyeluruh menunggu tahap 3D.
