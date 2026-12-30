# Skenario pengujian 11C

Pengujian integrasi berada di tests/Integration/CoreFeatureTest.php. Input memakai akun sintetis dan respons provider tiruan. Pengujian unit sanitasi berada di tests/Unit/MockupSanitizationTest.php. Pengujian CRUD terdahulu tetap berada di tests/Integration/ProjectDraftCrudTest.php.

| No | ID | Fungsi | Input | Output yang Diharapkan | Output Aktual | Status |
|---|---|---|---|---|---|---|
| 1 | C01 | AuthController::login, ProfileController::update | Login terverifikasi dan nama baru | Sesi dan profil diperbarui | Redirect 302, nama akun A berubah, B tetap | PASS |
| 2 | C02 | AuthController::verifyEmail | Token verifikasi sekali pakai | Verifikasi tersimpan dan token dihapus | Email terverifikasi, token kosong | PASS |
| 3 | C03 | ProfileController::update | Nama milik akun lain | Validasi menolak | Error field name | PASS |
| 4 | C04 | AuthController::register, sendPasswordReset | Akun baru, email tiruan | Akun dan token reset dibuat | Hash valid, dua pengiriman tiruan | PASS |
| 5 | C05 | AuthController::resetPassword | Token valid dan password baru | Hash diganti, token dihapus | Hash cocok, token hilang | PASS |
| 6 | C06 | GuardAiRequest::handle | Sesi kosong atau anggaran tidak valid | 401 atau 503 | Kode sesuai, tanpa request AI | PASS |
| 7 | C07 | GuardAiRequest::handle | Request sukses, ulang, gagal | Sukses tercatat, duplikat 409 | Status completed dan failed tercatat | PASS |
| 8 | C08 | GuardAiRequest::handle | Batas harian habis, payload besar | 429 dan 413 | Ditolak sebelum callback | PASS |
| 9 | C09 | GuardAiRequest::handle | Callback melempar exception | Status gagal, kunci aktif dilepas | failed dan active_key null | PASS |
| 10 | C10 | AiMockupController::__invoke | Halaman berlebih, regenerasi tidak dikenal, tanpa ID | 422 atau 400 | Ditolak tanpa reservasi kuota | PASS |
| 11 | C11 | AiMockupController::generate | Fixture dashboard dan respons tiruan | Halaman dan progres dihasilkan | Dashboard, event page dan image | PASS |
| 12 | C12 | AiMockupController::requestJson | JSON rusak lalu valid | Maksimal dua percobaan | Dua respons tercatat | PASS |
| 13 | C13 | AiMockupController::requestJson | Provider mengembalikan 429 kuota | Kesalahan diteruskan tanpa retry | Satu panggilan tiruan, provider_error | PASS |
| 14 | C14 | AiPaletteController::__invoke | Tiga palet berbeda | Palet disimpan untuk pemilik | Tiga palet akun A | PASS |
| 15 | C15 | AiPaletteController::__invoke | Provider 503 | 502 tanpa palet baru | 502 dan provider_error | PASS |
| 16 | C16 | AiElementEditController dan AiSectionEditController::preview, confirm | Target valid, tiket rusak atau akun lain | Patch sama, tiket ditolak | Patch sama, 422 dan 403 | PASS |
| 17 | C17 | SimulatedPaymentController::status | Pembayaran simulasi sukses dan akun lain | Status aktif, akses lain ditolak | active dan 404 | PASS |
| 18 | C18 | AiMockupController::sanitizeHtml | Script, event dan tautan eksternal | Konten berbahaya dihapus | Script dan event hilang, tautan internal dipertahankan | PASS |
| 19 | C19 | AiMockupController::sanitizeCss | Import, URL, posisi fixed dan ukuran viewport | CSS disanitasi | Import dan URL dihapus, ukuran diperbaiki | PASS |
| 20 | C20 | AiPaletteController::__invoke | Gaya tidak dikenal untuk proyek selesai | Seharusnya validasi 422 | 500 pada jalur terkarakterisasi, tanpa palet | FAIL |

C20 adalah pengujian karakterisasi yang lulus di PHPUnit karena memeriksa perilaku bermasalah saat ini. Status FAIL pada tabel menilai perilaku terhadap hasil yang diharapkan pengguna.

## Lokasi dan proses

- AuthController dan ProfileController diuji dengan data MySQL sintetis, pemeriksaan hash, sesi, dan kepemilikan.
- GuardAiRequest memeriksa konfigurasi, batas harian, ukuran request, duplikasi, dan status kegagalan.
- Generator dan palet memakai respons HTTP tiruan. Pengujian memeriksa keluaran serta pencatatan penggunaan.
- Editor AI memakai penyedia tiruan dan tiket terenkripsi. Tes memastikan preview tidak mengubah draft.
- SimulatedPaymentController membaca status dari layanan simulasi. Tidak ada transaksi nyata.
- Sanitasi HTML dan CSS diuji tanpa database melalui refleksi metode internal.
