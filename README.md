# UIGenesis

UIGenesis adalah aplikasi Laravel 12 untuk membuat dan mengelola desain website, menggunakan template atau bantuan AI. Pembayaran yang tersedia menggunakan Midtrans Sandbox untuk pengujian.

## Persyaratan

- PHP 8.4.1 atau lebih baru yang memenuhi `composer.lock`. Lingkungan pengujian menggunakan PHP 8.4.28.
- Ekstensi PHP Laravel, termasuk PDO MySQL, OpenSSL, cURL, Mbstring, XML, Fileinfo, dan ZIP. ZIP diperlukan untuk ekspor.
- Composer 2, MySQL, Node.js dan npm.
- Untuk Midtrans, sertifikat CA tepercaya yang dapat digunakan PHP.

## Instalasi lokal

Jalankan dari direktori proyek.

```bash
composer install
composer check-platform-reqs
npm ci
```

Salin `.env.example` menjadi `.env` lokal. Isi konfigurasi sesuai lingkungan masing-masing. Contoh berikut menggunakan placeholder yang harus diganti.

```dotenv
APP_ENV=local
APP_DEBUG=true
APP_URL=http://localhost:8000
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=<nama_database_lokal>
DB_USERNAME=<pengguna_mysql_lokal>
DB_PASSWORD=<kata_sandi_lokal>
MAIL_MAILER=log
```

Jangan membagikan atau memasukkan `.env` ke Git. Untuk instalasi baru, jalankan `php artisan key:generate`. Jika aset Tailwind perlu dibangun ulang, jalankan `npm run build:tailwind`.

### Database baru

Buat database MySQL kosong khusus instalasi ini. Periksa target koneksi di `.env`, lalu jalankan

```bash
php artisan migrate:status
php artisan migrate
```

Status migration pada database baru dapat melaporkan bahwa tabel migration belum tersedia. Pastikan database benar sebelum menjalankan migration.

### Database lama atau bersama

1. Periksa identitas server, nama database, dan status migration dengan `php artisan migrate:status`.
2. Buat backup lengkap menggunakan alat MySQL. Contoh berikut meminta kata sandi secara interaktif. Simpan hasil di lokasi privat di luar repository.

```bash
mysqldump --single-transaction --routines --triggers -u <pengguna> -p --result-file=<lokasi_backup.sql> <nama_database>
```

3. Pulihkan backup ke MySQL terisolasi dan verifikasi skema serta data. Pada salinan tersebut, tinjau migration yang masih pending dan uji `php artisan migrate`.
4. Jadwalkan penerapan pada database lama setelah hasil uji dan backup disetujui. Migration lama dapat mengubah ID, foreign key, sesi, dan kolom draft. Jangan menjalankan reset, fresh, atau refresh pada database bersama.

### Midtrans Sandbox

Aplikasi mendukung QRIS, transfer bank BCA/BNI/BRI, serta dompet digital GoPay dan ShopeePay dalam Sandbox. Gunakan akun dan kunci Sandbox milik lingkungan pengujian sendiri. Isi nilai secara lokal di `.env`.

```dotenv
MIDTRANS_SERVER_KEY=<server_key_sandbox>
MIDTRANS_SIGNATURE_SECRET_KEY=<signature_secret_sandbox>
MIDTRANS_IS_PRODUCTION=false
MIDTRANS_QRIS_ENABLED=false
MIDTRANS_BANK_ENABLED=false
MIDTRANS_WALLET_ENABLED=false
MIDTRANS_CA_BUNDLE=<path_ca_bundle_jika_diperlukan>
```

Setel flag metode ke `true` hanya setelah konfigurasi Sandbox, TLS, dan migration siap. Biarkan `MIDTRANS_IS_PRODUCTION=false`. Jika PHP membutuhkan CA khusus, gunakan bundle tepercaya dan jangan menonaktifkan verifikasi TLS. Untuk referensi Pro simulasi pada lingkungan lokal pengujian, perintah `php artisan subscription:prepare-simulated-pro` menyiapkan referensi paket tanpa mengaktifkan kuota AI. Periksa target database sebelum menjalankannya.

Kunci penyedia AI dan konfigurasi email juga bersifat privat. Pengujian lokal dapat menggunakan respons AI tiruan. Jangan mengaktifkan layanan berbayar untuk sekadar menjalankan aplikasi.

## Menjalankan aplikasi

```bash
php artisan serve
```

Buka http://localhost:8000. Pada Windows dengan Laragon tersedia `.\artisan.ps1 serve`. Wrapper ini menggunakan lokasi PHP Laragon yang tercantum dalam `artisan.ps1`, sehingga perlu disesuaikan jika instalasi berbeda.

Verifikasi email lokal dengan mailer `log` tersedia di log Laravel. Perlakukan tautan verifikasi sebagai data sensitif. Untuk SMTP, isi konfigurasi `MAIL_*` secara privat.

## Status fitur

- Tersedia — dashboard, proyek, multiple draft, autosave, editor template dengan Undo/Redo, pratinjau responsif, palet, dan ekspor HTML, React, Next.js, serta Laravel.
- Tersedia sesuai konfigurasi — pembuatan desain dan rekomendasi berbantuan AI, langganan Pro Sandbox Rp49.000 per 30 hari, checkout, riwayat, status pembayaran, dan kedaluwarsa.
- Ditunda — paket Studio, penerapan kuota 15 kredit AI, dan pembayaran Production. Pengiriman webhook melalui HTTPS publik memerlukan pengujian serta persetujuan terpisah.

Lihat [audit kesiapan serah terima](docs/release-readiness-audit/README.md) untuk cakupan pengujian dan keterbatasan.
