# CC.3A — Unit testing dan coverage PHP

Pengujian dijalankan dengan PHP 8.4.16, PHPUnit 11.5.58 dan Xdebug 3.5.3. Seluruh pengukuran memakai `phpunit.xml` yang sudah tersedia, dengan sumber `app/`.

| Ukuran | Baseline terukur | CC.3A |
| --- | --- | --- |
| Test / assertion | 3 / 3 | 53 / 174 |
| Line | 0,37% (8/2.134) | 26,97% (575/2.132) |
| Method | 1,08% (1/93) | 13,98% (13/93) |
| Class | 0% (0/20) | 5,00% (1/20) |

Baseline diukur ulang hanya dengan `MultipleDraftManagerTest.php`. Selisih dua baris terukur berasal dari `PageLayoutBlueprint.php` (382 pada baseline, 380 pada pengukuran penuh). Konfigurasi dan sumber tidak diubah. Perbedaan ini terlihat pada dua laporan Clover; persentase mengikuti hasil PHPUnit masing-masing.

Laporan HTML baru ada di `storage/app/private/coverage/php-unit-cc3a/index.html`. Buka file tersebut dengan browser. Laporan baseline `php-unit/` tidak ditimpa. Folder baru juga berisi `clover.xml` dan `baseline-comparison.xml` untuk pembandingan per berkas.

## Mengulang melalui Git Bash

Dari root proyek, jalankan

```bash
XDEBUG_MODE=coverage php vendor/bin/phpunit --do-not-cache-result \
  --coverage-html storage/app/private/coverage/php-unit-cc3a \
  --coverage-text --only-summary-for-coverage-text
```

Perintah ini mengganti laporan CC.3A pada lokasi tersebut. Gunakan direktori lain jika ingin menyimpan hasil sebelumnya. Untuk menjalankan tes saja

```bash
php vendor/bin/phpunit --no-coverage --do-not-cache-result
```

## Berkas hasil

- [Audit dan daftar metode](audit.md)
- [Skenario dan hasil](test-results.md)
- [Daftar hasil PHPUnit](testdox.txt)

## Batas pengujian

Tes menggunakan `PHPUnit\Framework\TestCase` dan autoload Composer, tanpa membuat aplikasi Laravel. Fixture berada di memori. Tidak ada pemanggilan koneksi database, HTTP, OAuth, email, atau layanan AI. `DB_CONNECTION` pada konfigurasi PHPUnit adalah `phpunit_disabled`. Ini merupakan bukti dari konfigurasi dan jalur kode tes, tanpa perekaman lalu lintas jaringan. Tidak ada migration, seeder, perubahan `.env`, atau perubahan source aplikasi.

Pengujian berikutnya dapat memakai MySQL terisolasi dengan akun yang tidak memiliki akses ke database utama, verifikasi identitas koneksi sebelum setiap operasi tulis, dan fixture sintetis. Tahap tersebut memerlukan persetujuan terpisah.
