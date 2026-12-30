# Audit final dan stabilisasi UIGenesis

## Ringkasan

Audit dilakukan untuk persiapan draft Proyek 2. Hasilnya **layak untuk demonstrasi dengan batasan**. Alur utama lulus pada lingkungan uji terisolasi. Ekspor React dan Next.js belum dibuktikan melalui build dan runtime produksi karena DNS registry npm tidak tersedia. Penggunaan provider AI dan pembayaran nyata tidak diuji.

Baseline resmi 11F adalah 313 tes dan 1.096 assertion. Audit ini menghasilkan 327 tes dan 1.136 assertion, tanpa failure, error, atau skipped. Database utama, konfigurasi .env, harga, dan kebijakan kuota tidak diubah.

## Lingkup dan metode

Perubahan lokal diperiksa melalui status Git, diff, dan file untracked. Perubahan manual yang sudah ada dipertahankan. Pengujian PHP menggunakan PHPUnit, Xdebug, serta MySQL sementara yang terisolasi. Pengujian browser menggunakan Chrome dan fixture atau akun sintetis. Tidak ada panggilan AI berbayar atau transaksi nyata.

## Temuan dan perbaikan

| Temuan | Penyebab | Perbaikan dan bukti |
|---|---|---|
| Warna teks dapat kembali gelap | CSS anak atau gaya bawaan dengan `!important` dapat mengalahkan warna yang diterapkan pada induk. | Warna diterapkan pada target dan anak teks yang relevan, tanpa mengubah ikon atau membuat aturan global. Fixture Chrome memeriksa hasil setelah serialisasi dan pemuatan ulang. |
| Warna hilang pada ekspor React/Next.js | Nilai `!important` tidak dapat diwakili oleh properti style React biasa. | Konversi menempatkan prioritas pada elemen terkait melalui setProperty. Tes konversi PHP lulus. Runtime React/Next.js masih terhalang dependensi. |
| Kanvas dapat kehilangan desain setelah regenerasi gagal | Hasil sementara dapat menggantikan desain valid sebelum proses selesai. Respons juga dapat berisi fragmen kosong atau halaman dashboard. | Desain valid sebelumnya dipertahankan dan dipulihkan saat gagal. Respons kosong, hanya script, atau menyerupai dashboard ditolak. Tes fixture dan browser menguji kegagalan serta pemutusan respons. |
| Timeout pengujian browser | Chrome menggunakan jalur proxy saat membuka server lokal. | Pengujian lokal memakai Chrome tanpa proxy dan memeriksa kesiapan login. Pengujian ulang berhasil. |

Pengaturan notifikasi yang sudah diubah secara manual tetap dipertahankan dan diuji pada desktop, tablet, serta mobile. Perubahan teks bertingkat dan batas target diperiksa dengan fixture. Pengujian tidak membuktikan semua variasi desain yang mungkin dihasilkan model.

## Integrasi dan keamanan

Konfigurasi lokal menunjukkan provider teks OpenAI dengan model gpt-6.1-terra, sumber gambar Openverse, dan generasi gambar berbayar nonaktif. Anggaran dikonfigurasi sebesar USD 1 dengan scope development. Pemeriksaan ini membaca konfigurasi tanpa menampilkan kredensial. Jalur editing AI dan generate menggunakan provider yang dikonfigurasi, sedangkan pratinjau teks lokal tertentu memang tidak memanggil AI. Koneksi dan tagihan provider nyata tidak diverifikasi.

Tes provider tiruan meliputi HTTP 422, 429, 500, 503, timeout, respons kosong, dan JSON tidak valid. Pengamanan kuota serta anggaran diuji pada lingkungan terisolasi. Tidak ada pengujian berbayar.

Iframe desain AI dibatasi tanpa izin menjalankan script. Pesan pemblokiran script pada srcdoc dapat merupakan hasil yang diharapkan. Bundle template tepercaya memakai izin script dan same-origin untuk interaksinya, sehingga asal bundle perlu tetap dibatasi. Sandbox tidak dilonggarkan untuk menghilangkan pesan konsol.

## Hasil pengujian

PASS berarti skenario terkait dijalankan pada lingkungan yang disebutkan. BLOCKED berarti ada hambatan lingkungan. NOT TESTED berarti belum dilakukan.

| ID | Fungsi | Input | Output yang diharapkan | Output aktual | Status |
|---|---|---|---|---|---|
| E01 | Warna teks | Tombol dengan warna anak !important | Warna bertahan setelah muat ulang | Fixture Chrome mempertahankan warna | PASS |
| E02 | Target bertingkat | Span, strong, ikon, pilihan cakupan | Struktur dan elemen di luar target utuh | 26 skenario fixture editor lulus | PASS |
| E03 | Regenerasi gagal | HTTP 503 dan respons terputus | Desain sebelumnya tetap ada | Browser Laravel/MySQL memulihkan desain | PASS |
| E04 | Preview dan editor AI | Hero, produk, pricing, terapkan/batal | Undo, redo, autosave, buka ulang bekerja | Browser terisolasi lulus | PASS |
| E05 | Provider AI | 422, 429, 500, 503, timeout, kosong, JSON rusak | Kegagalan ditangani tanpa pengurangan kuota mockup | Tes provider tiruan lulus | PASS |
| I01 | Membuat proyek | Data proyek valid | Proyek dan versi awal tersimpan | Tersimpan untuk pemilik | PASS |
| I02 | Daftar proyek | Dua pemilik | Hanya proyek sendiri tampil | Daftar terfilter | PASS |
| I03 | Memperbarui proyek | Simpan perubahan proyek | Versi baru tersimpan | Versi diperbarui | PASS |
| I04 | Menghapus proyek | Proyek milik pengguna | Proyek terhapus sesuai aturan | Tes integrasi lulus | PASS |
| I05 | Membuat draft | Payload valid | Draft baru terbentuk | Draft tersimpan | PASS |
| I06 | Membaca draft | ID milik pengguna | Payload dapat dibaca | Tes integrasi lulus | PASS |
| I07 | Memperbarui draft | Payload dan revision valid | Revision bertambah | Tes integrasi lulus | PASS |
| I08 | Menghapus draft | Draft milik pengguna | Draft dihapus | Tes integrasi lulus | PASS |
| I09 | Duplikasi | Permintaan draft berulang | Tidak terbentuk duplikat | Tes integrasi lulus | PASS |
| I10 | Konflik | Revision lama | Pembaruan ditolak | Konflik terdeteksi | PASS |
| I11 | Akses lintas akun | ID pengguna lain | Akses ditolak | Tes integrasi lulus | PASS |
| I12 | Revision kosong | Pembaruan tanpa revision | Ditolak | Tes integrasi lulus | PASS |
| B01 | Prototype | Navigasi, modal, scroll, FAQ, kembali | Interaksi berjalan tanpa mengubah desain atau kuota | Chrome fixture dan MySQL terisolasi lulus | PASS |
| B02 | Mobile | Lebar 320–1440, sentuhan dan landscape | Tidak overflow, editor dapat digunakan | Tidak ada overflow atau error browser tercatat | PASS |
| B03 | Notifikasi | Mobile, tablet, desktop | Notifikasi kecil di tengah atas | Pemeriksaan posisi lulus | PASS |
| B04 | Pembayaran | QRIS dan bank simulasi | Alur simulasi bekerja | Tes browser simulasi lulus | PASS |
| X01 | ZIP empat format | HTML, Laravel, React, Next.js | Berkas ekspor tersedia | Pemeriksaan ZIP lulus | PASS |
| X02 | Runtime HTML/Laravel | Navigasi hasil ekspor | Halaman berjalan | HTML dan Blade terkompilasi diuji di browser | PASS |
| X03 | Runtime React/Next.js | Build produksi | Aplikasi berjalan | DNS registry npm gagal, dependensi belum tersedia | BLOCKED |
| X04 | Provider dan pembayaran nyata | API dan transaksi asli | Verifikasi langsung | Tidak dijalankan sesuai batasan | NOT TESTED |
| X05 | Perangkat fisik | HP dan keyboard perangkat | Interaksi perangkat nyata | Hanya emulasi Chrome | NOT TESTED |

Pengujian backend autentikasi, dashboard, paket, kuota, dan validasi tercakup dalam suite PHPUnit. Alur email dan pembayaran eksternal nyata belum diverifikasi. Pengujian browser mobile memakai emulasi, bukan perangkat fisik.

## Code coverage

| Ukuran | 11E | 11F | Final |
|---|---:|---:|---:|
| Lines | 68,29% | 78,95% | 79,01% |
| Methods | 46,92% | 58,85% | 58,33% |
| Classes | 26,79% | 28,57% | 28,57% |

Final mencakup 3.372/4.268 baris, 154/264 method, dan 16/56 class. Baseline 11F mencakup 3.311/4.194 baris dan 153/260 method. Persentase method turun karena jumlah method terukur bertambah. Target 80% belum tercapai. Tidak ada pengecualian source tambahan untuk menaikkan angka.

Laporan HTML tersedia di [coverage/final](../../coverage/final/index.html). Perintah PowerShell untuk mengulang pengujian pada lingkungan dengan MySQL uji dan Xdebug tersedia

```powershell
$env:XDEBUG_MODE = "coverage"
php vendor/bin/phpunit --coverage-text --coverage-html coverage/final --coverage-clover coverage/final/clover.xml
```

## File yang diperbaiki pada audit ini

| File | Fungsi |
|---|---|
| app/Http/Controllers/AiMockupController.php | Memvalidasi fragmen desain sebelum diterima |
| app/Http/Controllers/ProjectExportController.php | Mempertahankan prioritas CSS pada ekspor React/Next.js |
| public/assets/js/dashboard.js | Memulihkan desain valid jika proses gagal |
| public/assets/js/editor-ai-element.js | Menerapkan warna pada teks terpilih beserta anak yang relevan |
| public/assets/js/editor-ai-section.js | Menggunakan penerapan gaya terarah untuk section |
| tests/Unit/GeneratedDesignFragmentTest.php | Menguji validasi fragmen |
| tests/Unit/AiElementPatchTest.php dan tests/Unit/ExportMarkupConversionTest.php | Regresi teks bertingkat dan ekspor |
| tests/Integration/AiProviderSupportTest.php | Regresi kegagalan provider tiruan |
| tests/browser/ai-target-layout-regression.cjs dan tests/browser/ai-final-evidence.cjs | Fixture editor dan bukti visual |
| tests/browser/ai-section-integration.cjs, tests/browser/interactive-prototype.cjs, tests/browser/mobile-ux.cjs | Regresi browser dan penyesuaian koneksi lokal |

File lain yang terlihat pada Git status sudah memiliki perubahan lokal sebelumnya dan dipertahankan. Laporan coverage dan dokumentasi audit ini juga ditambahkan.

## Bukti visual

Gambar berikut menggunakan fixture sintetis untuk memperlihatkan warna sebelum dan sesudah perbaikan.

![Sebelum](screenshots/warna-sebelum.png)

![Sesudah](screenshots/warna-sesudah.png)

## Checklist pengumpulan

- [x] Suite PHP dan 12 skenario CRUD lulus pada database terisolasi.
- [x] Editor, autosave, prototype, dan tampilan responsif diuji dengan fixture atau akun sintetis.
- [x] ZIP empat format diperiksa dan runtime HTML/Laravel diuji.
- [x] Data utama, .env, serta laporan coverage sebelumnya dipertahankan.
- [ ] Jalankan build React/Next.js ketika registry npm dapat diakses.
- [ ] Periksa satu alur demonstrasi dengan provider nyata hanya jika pemilik menyetujui biaya.
- [ ] Jika tersedia, periksa editor dan keyboard pada HP fisik.

Tidak ada commit atau push. Tidak dilakukan migrasi maupun perubahan database utama. Rekomendasi ini berlaku untuk cakupan pengujian di atas.
