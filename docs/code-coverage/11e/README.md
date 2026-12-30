# Tahap 11E — Pengujian Services dan Console

## Tujuan dan metode

Pengujian memeriksa pencarian dan pengelolaan gambar Openverse, pengunduhan aman, serta perintah simulasi langganan dan pembayaran. PHPUnit 11.5.58 dijalankan dengan PHP 8.4.16 dan Xdebug 3.5.3. Seluruh folder `app/` tetap masuk pengukuran sesuai `phpunit.xml`.

Tes unit memakai konfigurasi lokal dalam memori, cache array, dan HTTP tiruan. Tes integrasi memakai server MySQL sementara dengan direktori data, port, basis data, dan akun khusus. Harness memeriksa identitas server dan hak akun sebelum menjalankan SQL. Pengunduh gambar diuji dengan transport dan DNS tiruan dalam proses terpisah. Tidak ada panggilan API nyata, pembayaran nyata, atau akses database utama dalam pengujian ini.

## Hasil pengukuran

Baseline berasal dari laporan HTML 11D dan hasil suite sebelumnya. Hasil akhir berasal dari suite kumulatif 11E.

| Ukuran | 11D | 11E |
|---|---:|---:|
| Tests | 251 | 292 |
| Assertions | 808 | 993 |
| Failures / errors / skipped | Tidak diukur ulang pada baseline | 0 / 0 / 0 |
| Lines seluruh aplikasi | 58,58% (2.457/4.194) | 68,29% (2.864/4.194) |
| Methods seluruh aplikasi | 38,85% (101/260) | 46,92% (122/260) |
| Classes seluruh aplikasi | 21,43% (12/56) | 26,79% (15/56) |
| Lines Services | 4,33% (17/393) | 97,96% (385/393) |
| Lines Console | 0% (0/38) | 100% (38/38) |

Kenaikan line coverage keseluruhan sebesar 9,71 poin persentase. Target minimal 90% untuk kedua folder tercapai. Jumlah tes bertambah 41 dan assertion bertambah 185.

| File | Lines 11D | Lines 11E | Methods 11E |
|---|---:|---:|---:|
| Services/OpenverseClient.php | 0/125 | 119/125 (95,20%) | 5/8 |
| Services/OpenverseImages.php | 17/205 | 203/205 (99,02%) | 16/18 |
| Services/SafeImageDownloader.php | 0/63 | 63/63 (100%) | 2/2 |
| Console/Commands/PrepareSimulatedProPlan.php | 0/18 | 18/18 (100%) | 1/1 |
| Console/Commands/SimulatePaymentStatus.php | 0/20 | 20/20 (100%) | 1/1 |

## Skenario

Hasil aktual di bawah merangkum keluaran yang diperiksa oleh assertion. Semua skenario tercakup dalam suite akhir yang lulus.

| No | ID | Fungsi | Input | Output yang Diharapkan | Output Aktual | Status |
|---:|---|---|---|---|---|---|
| 1 | U01 | OpenverseClient::search | Kata kunci sama, hasil kosong | Cache digunakan ulang | Dua request untuk empat pencarian | PASS |
| 2 | U02 | OpenverseClient::search | OAuth tiruan | Token digunakan ulang tanpa bocor | Satu autentikasi untuk dua pencarian | PASS |
| 3 | U03 | OpenverseClient::search | HTTP 429 dan Retry-After | Pencarian berikut ditahan | Satu request, jeda 42 detik | PASS |
| 4 | U04 | OpenverseClient::search | Cache gagal atau lock sibuk | Tidak menghubungi provider | Hasil null dan metrik sesuai | PASS |
| 5 | U05 | OpenverseClient::search | Respons salah, autentikasi gagal, transport gagal | Gagal aman dan pembatasan aktif | Hasil null sesuai skenario | PASS |
| 6 | U06 | OpenverseClient::retrySeconds | Detik, tanggal, nilai kosong | Waktu tunggu valid | Nilai dan fallback sesuai | PASS |
| 7 | U07 | OpenverseImages | Kategori, bentuk, lisensi, URL | Query dan validasi sesuai konteks | Nilai dan penolakan sesuai fixture | PASS |
| 8 | U08 | SafeImageDownloader::inspect | PNG valid, kecil, rusak, terlalu besar | Hanya gambar valid diterima | Dimensi dan batas diperiksa | PASS |
| 9 | U09 | SafeImageDownloader::download | DNS dan redirect tiruan, alamat privat, respons gagal | Pin IPv4 publik dan tolak respons berbahaya | Transport tiruan dan penolakan sesuai | PASS |
| 10 | I01 | OpenverseImages::resolve | Aset valid, cache kosong, pemilik berbeda | Aset dipakai ulang dan terisolasi | Satu unduhan, pemilik lain ditolak | PASS |
| 11 | I02 | OpenverseImages::resolve | Kandidat tidak valid, HTTP 429 | Aset lokal atau hasil kosong | Fallback dan metrik sesuai | PASS |
| 12 | I03 | OpenverseImages::resolve | Bentuk persegi dan potret | Aset mengikuti rasio | Tinggi 800 dan 1.000 sesuai fixture | PASS |
| 13 | I04 | PrepareSimulatedProPlan::handle | Referensi baru, berulang, tidak aktif | Satu paket atau penolakan | Harga, kuota dan status diperiksa | PASS |
| 14 | I05 | SimulatePaymentStatus::handle | Sukses, status salah, pesanan hilang | Aktivasi sekali atau penolakan | Satu langganan, status invalid ditolak | PASS |
| 15 | I06 | SimulatePaymentStatus::handle | Sukses lama tanpa langganan | Tidak mengaktifkan otomatis | Perintah gagal, tidak ada langganan | PASS |
| 16 | I07 | Kedua perintah Console | Lingkungan production | Perintah ditolak | Tidak ada paket atau perubahan | PASS |

## Batas pengujian

Baris tersisa pada `OpenverseClient::searchCached` meliputi pemeriksaan ulang cache setelah lock, `cooldown` meliputi kegagalan lock, dan `admit` meliputi timeout lock lalu lintas. Kondisi tersebut membutuhkan perubahan cache di sela proses atau kegagalan lock khusus. Pada `OpenverseImages::resolve` dan `store`, jalur exception saat penyimpanan aset masih belum seluruhnya tercakup. Pengujian lanjutan dapat memakai cache dan filesystem tiruan dengan kegagalan terkontrol.

Transport, DNS, dan provider ditiru. Pengujian ini tidak membuktikan konektivitas Openverse nyata, keamanan seluruh jaringan, atau perilaku balapan antarmesin. Coverage baris tidak mengukur seluruh kombinasi kondisi.

## Berkas pengujian

- `tests/Unit/OpenverseClientTest.php`
- `tests/Unit/OpenverseImagesTest.php`
- `tests/Unit/SafeImageTransportTest.php`
- `tests/Support/FakeImageTransport.php`
- `tests/Integration/OpenverseImagesIntegrationTest.php`
- `tests/Integration/ConsoleCommandsTest.php`
- `tests/Support/IntegrationSchema.php` ditambah kolom referensi paket pada skema sintetis.

## Menjalankan ulang

Di PowerShell dari akar proyek, dengan MySQL lokal yang dapat dijalankan oleh harness dan Xdebug tersedia

```powershell
$env:XDEBUG_MODE = "coverage"
php vendor/bin/phpunit --coverage-text --coverage-html coverage/11e --coverage-clover coverage/11e/clover.xml
Remove-Item Env:XDEBUG_MODE
```

Buka `coverage/11e/index.html` melalui browser. Laporan 11D tetap disimpan terpisah.
