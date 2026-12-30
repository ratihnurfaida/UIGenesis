# Tahap 11C — Pengujian fitur utama

Pengukuran 29 Desember 2026 menggunakan PHP 8.4.16, PHPUnit 11.5.58, dan Xdebug 3.5.3. Seluruh folder app/ tetap masuk cakupan phpunit.xml. Hasil 11A dan 11B dipertahankan.

| Ukuran | 11B | 11C |
|---|---:|---:|
| Tests | 225 | 244 |
| Assertions | 656 | 736 |
| Failures | 0 | 0 |
| Errors | 0 | 0 |
| Skipped | 0 | 0 |
| Lines | 43,16% (1.812/4.198) | 58,91% (2.473/4.198) |
| Methods | 33,08% (86/260) | 38,85% (101/260) |
| Classes | 17,86% (10/56) | 21,43% (12/56) |

Suite final juga menjalankan 12 skenario CRUD I01–I12 dari 11B dan semuanya lulus. Laporan tersedia pada [HTML](../../../coverage/11c/index.html) dan [Clover](../../../coverage/11c/clover.xml).

## Baseline dan audit

Angka 11A yang diberikan adalah 188 tes, 368 assertion, dan line coverage 21,69%. Saat memulai 11B, pengukuran aktual menunjukkan 203 tes, 565 assertion, dan 36,57% baris. Penambahan tes lokal dan perbedaan jumlah baris sumber memengaruhi perbandingan. Tanpa snapshot tepat saat pengukuran 11A, penyebab setiap selisih historis tidak dapat dipastikan. Angka pembanding 11C memakai laporan final 11B.

Jumlah baris belum tercakup berikut dihitung dari Clover 11B. Prioritas mempertimbangkan dampak pengguna dan keamanan, termasuk saat jumlah barisnya kecil.

| File | Baris belum tercakup 11B | Alasan prioritas |
|---|---:|---|
| AiMockupController | 464 | Generasi, validasi, sanitasi, dan kegagalan provider |
| OpenverseImages | 205 | Aset visual dan lisensi |
| AuthController | 193 | Login, registrasi, pemulihan akun |
| AiPaletteController | 127 | Validasi dan penyimpanan palet |
| OpenverseClient | 125 | Integrasi pencarian gambar |
| MidtransQrisPayments | 101 | Pembayaran dan aktivasi |
| MidtransBankPayments | 98 | Pembayaran bank |
| MidtransWalletPayments | 84 | Pembayaran dompet |
| AiElementProvider | 83 | Batas dan validasi usulan AI |
| GuardAiRequest | 69 | Otorisasi, batas biaya, dan konkurensi |

## Coverage kelas terpilih

| Kelas | Baris 11B | Baris 11C |
|---|---:|---:|
| AiMockupController | 8,30% | 59,68% |
| AuthController | 0% | 59,59% |
| ProfileController | 0% | 100% |
| AiPaletteController | 0% | 88,98% |
| AiElementEditController | 0% | 75,00% |
| AiSectionEditController | 0% | 75,56% |
| GuardAiRequest | 0% | 84,06% |
| AiUsage | 96,30% | 100% |
| AiCostGuard | 94,52% | 95,89% |
| SimulatedSubscriptions | 60,19% | 66,99% |

## Mengulang pengujian

Jalankan PowerShell dari root proyek. PHP membutuhkan Xdebug, ZipArchive, dan binary MySQL yang dapat digunakan harness. Harness membuat server dan akun MySQL sementara.

~~~powershell
$previous = $env:XDEBUG_MODE
try {
    $env:XDEBUG_MODE = "coverage"
    php vendor/bin/phpunit --do-not-cache-result --coverage-text --coverage-html coverage/11c --coverage-clover coverage/11c/clover.xml
} finally {
    $env:XDEBUG_MODE = $previous
}
Start-Process .\coverage\11c\index.html
~~~

## Isolasi dan keterbatasan

Harness memverifikasi identitas database, port, datadir, dan akun sebelum query. HTTP dalam tes fitur dijawab oleh fake lokal dengan pencegahan permintaan tak terduga. Email dan pembayaran menggunakan tiruan atau simulasi. Tidak ada panggilan provider nyata, perubahan .env, atau penulisan database utama.

Controller dipanggil langsung. Middleware HTTP lengkap, browser, runtime ekspor, dan layanan eksternal nyata belum diuji pada tahap ini. Tes generator memanggil metode internal untuk menghindari perubahan output buffering oleh stream. Jalur stream penuh dan sebagian cabang provider masih perlu pengujian terisolasi berikutnya. Coverage worker terpisah tidak terhitung di proses PHPUnit utama.

Lihat [skenario akademik](skenario.md) dan [temuan](temuan.md). Coverage baris 58,91% memenuhi rentang target internal. Coverage metode dan kelas tetap lebih rendah dan tidak membuktikan semua kasus tepi telah diuji.
