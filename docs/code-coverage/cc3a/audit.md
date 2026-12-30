# Audit fungsi dan kelas

Sumber: Clover CC.3A. Kolom metode belum dilewati menunjukkan count=0. Metode yang dilewati dapat tetap memiliki cabang yang belum diuji. Jumlah metode tercakup mengikuti metrik PHPUnit.

## Pengelompokan

- Tanpa database: PageLayoutBlueprint, WorkersAiResponse, jalur valid dan fungsi format pada MultipleDraftManager, helper markup ekspor, payload JSON draft, sanitasi desain, dan konversi payload lama. Sebagian helper privat diuji lewat refleksi.
- Memerlukan database: DraftProjectManager, alokasi ReadableCode, transaksi dan pemeriksaan kepemilikan pada MultipleDraftManager, serta endpoint proyek, draft, profil, aktivitas dan kuota.
- Memerlukan layanan atau lingkungan Laravel: alur AI, autentikasi, email, middleware, view dan endpoint HTTP. Respons AI diuji sebagai data lokal melalui WorkersAiResponse. Layanan nyata tidak dipanggil.

Beberapa controller memuat lebih dari satu kelompok. Rincian metode yang belum dilewati tersedia di bawah.

## Metrik per berkas

| Berkas | Metode tercakup | Metode belum dilewati | Kelompok / alasan |
| --- | --- | --- | --- |
| ActivityController.php | 0/1 | store | Database, autentikasi dan request HTTP. |
| AiMockupController.php | 1/13 | __invoke, generate, buildPagePrompt, extractPageFromResponse, openAiRequestException, requestJson, removeGeneratedAssets, pageKey, text, refundUsage, recordGenerationRun | Sanitasi HTML/CSS diuji dengan fixture. Alur AI dan pencatatan memerlukan integrasi. |
| AiPaletteController.php | 0/1 | __invoke | Request HTTP dan layanan AI. |
| AuthController.php | 0/15 | showLogin, showRegister, showForgotPassword, sendPasswordReset, showResetPassword, resetPassword, register, verifyEmail, login, logout, ensureDemoAccount, importLegacyAccounts, uniqueUsername, startSession, sendVerification | Sesi, autentikasi, database dan email. |
| DashboardController.php | 0/1 | index | Query database dan render Blade. |
| HomeController.php | 0/1 | index | Render view Laravel. |
| MockupUsageController.php | 0/1 | consume | Kuota dan database. |
| ProfileController.php | 0/1 | update | Autentikasi dan database. |
| ProjectController.php | 1/13 | store, update, saveEnvelope, destroy, destroyAll, importLegacy, validatedPayload, persist, syncProjectOptions, syncPalette, lookup, userId | Konversi payload lama diuji. Penyimpanan dan validasi memerlukan Laravel dan database. |
| ProjectExportController.php | 3/8 | __invoke, exportCurrent, download, bundleUserImages | Konversi markup diuji dengan fixture DOM. Unduhan dan aset memerlukan pengujian terisolasi. |
| StorePaletteController.php | 0/1 | __invoke | Database dan request HTTP. |
| UserAssetController.php | 0/1 | __invoke | Penyimpanan aset dan request HTTP. |
| UserDraftController.php | 1/9 | userId, draftId, rules, show, store, update, destroy, result | Helper JSON diuji tanpa bootstrap. Endpoint memerlukan Laravel dan database. |
| EnsureSessionUser.php | 0/1 | handle | Middleware memerlukan sesi dan autentikasi. |
| AppServiceProvider.php | 0/2 | register, boot | Siklus hidup bootstrap Laravel. |
| DraftProjectManager.php | 0/2 | ensure, lookup | Query dan transaksi database. |
| MultipleDraftManager.php | 2/13 | lockUser, draft, conflict, receipt, log, create, update, destroy | Fingerprint, referensi, format, revision cocok dan jalur proyek null diuji. Jalur transaksi, konflik HTTP dan validasi memerlukan pengujian lanjutan. |
| PageLayoutBlueprint.php | 4/7 | — | Fungsi murni diuji melalui API publik. Tidak semua cabang pemetaan diuji. |
| ReadableCode.php | 0/1 | — | Tabel tidak dikenal diuji sebelum DB. Alokasi ID memerlukan transaksi database. |
| WorkersAiResponse.php | 1/1 | — | Parsing fixture lokal diuji tanpa menghubungi layanan AI. |

## Prioritas lanjutan

1. Perluas pengujian helper murni berdasarkan cabang yang belum tercakup, termasuk pemetaan blueprint dan validasi referensi.
2. Transaksi, konflik revision, idempotensi, kepemilikan, dan penghapusan draft memerlukan MySQL terisolasi. Gunakan akun yang tidak mempunyai hak ke database utama dan periksa identitas koneksi sebelum operasi tulis.
3. Autentikasi, middleware, view, penyimpanan berkas dan endpoint diuji dengan lingkungan Laravel terisolasi pada tahap integrasi. Layanan eksternal menggunakan mock atau fixture lokal.

Tidak ada API nyata atau database yang digunakan untuk memperoleh metrik ini.
