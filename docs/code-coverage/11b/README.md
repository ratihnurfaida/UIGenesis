# Tahap 11B — Pengujian CRUD dan code coverage

Pengukuran dilakukan pada 29 Desember 2026 menggunakan PHP 8.4.16, PHPUnit 11.5.58, dan Xdebug 3.5.3. Cakupan sumber tetap seluruh folder app/.

| Ukuran | Baseline aktual | Setelah 11B |
|---|---:|---:|
| Test | 203 | 225 |
| Assertion | 565 | 656 |
| Lines | 36,57% (1.535/4.198) | 43,16% (1.812/4.198) |
| Methods | 28,46% (74/260) | 33,08% (86/260) |
| Classes | 17,86% (10/56) | 17,86% (10/56) |

Baseline diukur sebelum penambahan tes tahap ini. Angka awal dalam instruksi 11A adalah 188 tes dan 368 assertion. Suite lokal saat audit sudah memuat pengujian tambahan. Target 50% belum tercapai.

Laporan HTML tersedia di [coverage/11b/index.html](../../../coverage/11b/index.html) dan data Clover di [clover.xml](../../../coverage/11b/clover.xml).

## Mengulang di PowerShell

Jalankan dari root proyek. Pastikan PHP memiliki Xdebug dan ZipArchive serta tersedia binary MySQL untuk server sementara. Harness membuat datadir, port, dan akun uji tersendiri.

~~~powershell
$previous = $env:XDEBUG_MODE
try {
    $env:XDEBUG_MODE = "coverage"
    php vendor/bin/phpunit --do-not-cache-result --coverage-text --coverage-html coverage/11b --coverage-clover coverage/11b/clover.xml
} finally {
    $env:XDEBUG_MODE = $previous
}
Start-Process .\coverage\11b\index.html
~~~

Perintah tersebut memperbarui laporan 11b. Untuk mempertahankan laporan lama, pilih direktori keluaran lain pada kedua opsi coverage.

## Coverage kelas yang menjadi prioritas

Persentase di bawah adalah coverage baris dari laporan teks.

| Kelas | Sebelum | Sesudah |
|---|---:|---:|
| ProjectController | 83,06% | 95,02% |
| UserDraftController | 11,76% | 94,12% |
| ProjectExportController | 32,17% | 78,29% |
| DashboardController | 0% | 94,20% |
| AiElementSource | 4,55% | 77,27% |
| MultipleDraftManager | 97,52% | 98,35% |
| SimulatedSubscriptions | 48,54% | 60,19% |
| MockupQuota | 85,71% | 85,71% |
| AiCostGuard | 94,52% | 94,52% |
| AiUsage | 96,30% | 96,30% |

## Hasil dan batas pengujian

Suite final lulus, 225 tes dan 656 assertion. Pada pengukuran awal 11B, satu assertion baru gagal karena membandingkan urutan key JSON MySQL. Assertion diperbaiki untuk membandingkan fingerprint kanonis, lalu suite lengkap dijalankan kembali dan lulus.

Pengujian integrasi memakai server MySQL sementara, akun terbatas, pemeriksaan identitas koneksi, dan fixture sintetis. HTTP eksternal dicegah oleh harness. Tidak ada panggilan API berbayar atau transaksi nyata dalam pengujian ini. Skema uji adalah representasi terpilih dari skema aplikasi, bukan salinan penuh database utama.

Controller dipanggil langsung sehingga middleware, CSRF, sesi HTTP nyata, dan browser belum tercakup oleh skenario baru. Worker konkurensi berjalan pada proses terpisah dan eksekusi barisnya tidak tercakup dalam coverage proses PHPUnit utama. Isi ZIP diuji, runtime framework hasil ekspor belum diuji pada tahap ini.

Rincian terdapat di [pengujian CRUD](integration-crud.md) dan [unit testing](unit-testing.md).

## Prioritas 11C

1. Uji HTTP terintegrasi untuk autentikasi, CSRF, otorisasi, dan respons validasi.
2. Uji jalur generator AI dengan provider tiruan, termasuk kegagalan dan pembatalan.
3. Perluas pengujian pembayaran dengan respons tiruan dan alur ekspor runtime.
4. Tambahkan pengujian cabang yang belum tercakup pada layanan langganan dan pengamanan kuota.

Coverage tidak membuktikan seluruh perilaku benar. Target 50–70% memerlukan pengujian modul yang masih sedikit tercakup, terutama controller generator dan pembayaran.
