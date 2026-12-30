# Isolasi koneksi pengujian

## Pengamanan

Harness mandiri berada di scripts/recovery-3c2.php, scripts/recovery-3c2-inspection.php, scripts/recovery-3c2-main-readonly.php dan scripts/recovery-3c2-credentials.ps1. Skrip utama tidak menyalin konfigurasi koneksi sumber. Konfigurasi koneksi Laravel diganti dengan satu koneksi bernama recovery tanpa fallback.

Instance pengujian memakai datadir terpisah, port loopback acak, dan akun berbeda untuk masing-masing database. Hak akun terbatas ke database uji masing-masing. SHOW GRANTS diperiksa dan SELECT terhadap nama database utama ditolak dengan kode akses 1044 atau 1142. Database utama tidak diakses untuk penulisan.

Sebelum setiap query Laravel dan setiap perintah tulis langsung melalui PDO, guard memeriksa SELECT DATABASE(), @@datadir, @@port, CURRENT_USER(), nama koneksi Laravel, koneksi default, dan koneksi repository migration beserta identitas PDO. Ketidakcocokan menghentikan proses. Migrator diarahkan eksplisit ke recovery.

## Pelaksanaan

Backup didekripsi dalam memori melalui DPAPI dan SQL dipulihkan ke database uji kosong. Setiap pernyataan restore diperiksa sebelum dieksekusi. Tabel data asli tidak dihapus. Fixture constraint dibuat dalam transaksi dan di-rollback setelah pengujian. Fixture backfill disimpan pada database uji kedua sebagai bukti.

Skrip hanya dapat digunakan saat instance uji yang benar dijalankan kembali dan RECOVERY_DIR menunjuk direktori instance tersebut secara eksplisit. RECOVERY_CASES=1 memilih database kasus kedua. Jangan memakai perintah artisan migrate tanpa pengamanan ini. Skrip main-readonly hanya membaca metadata serta hash.

Satu instance inisialisasi awal tidak dipakai karena akun root awal kedaluwarsa dan pemeriksaan identitas tidak dapat dilakukan. Instance tersebut dihentikan dan direktorinya dipertahankan. Instance pengganti berhasil melewati verifikasi.
