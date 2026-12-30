# Hasil verifikasi audit

## Pemeriksaan yang dilakukan

| Pemeriksaan | Hasil | Bukti |
| --- | --- | --- |
| Git sebelum audit | Terlihat perubahan lokal sebelumnya | DashboardController, ProjectController, ProjectExportController, config/database.php, aset CSS/JS/logo, Blade autentikasi/landing/dashboard, docs dan partials sudah muncul pada status awal. Tidak direset. |
| Dokumentasi sebelumnya | Dibaca | docs/ui-audit/README.md, docs/ui-refinement/README.md dan docs/dashboard-refinement/README.md. |
| Skema migrasi | Ditelusuri | Migrasi pembuatan tabel, konversi ID, pelepasan unique draft dan penghapusan project_id lama. Deklarasi awal ada di database-audit.md. |
| Database aktual | Gagal tersambung | Koneksi Laravel dan SELECT 1 gagal kode 2002. Tidak ada hasil introspeksi skema aktual. Tidak dilakukan perubahan data atau migrasi. |
| Backend | Analisis statis | UserDraftController:21–53, ProjectController:69–209, DashboardController:16–67, DraftProjectManager:20–55. |
| Frontend | Analisis statis | dashboard.js:44–190, 234–278, 2184–2218, 2523–2618, 2632–2671, 2746–2791, 2838–2953; app.js:66–94. |
| Keamanan | Analisis statis | Middleware sesi, route web, validasi dan pembatasan pemilik pada controller, serta definisi FK migrasi. |
| AI dan kuota | Analisis statis | Autosave hanya menuju endpoint draft. Panggilan AI dan increment kuota berada pada endpoint terpisah. Tidak ada panggilan AI saat audit. |

## Belum terverifikasi

- Skema, indeks, versi migrasi dan FK yang benar-benar terpasang pada database.
- Perilaku HTTP, CSRF, otorisasi lintas akun, kegagalan parsial dan race condition melalui uji integrasi.
- Ukuran payload nyata, pertumbuhan penyimpanan, pemulihan jaringan dan browser, serta keamanan HTML dan aset melalui pengujian dinamis.
- Efek penghapusan dengan FK aktual, ekspor dan versi pada skenario konkurensi.

Tidak dijalankan migrasi, reset, uji tulis, penghapusan, atau panggilan API AI berbayar. Tidak dibuat database uji karena tahap ini cukup menggunakan pembacaan kode. Seluruh temuan perilaku di lifecycle dan autosave berasal dari kode.

## Pemeriksaan akhir

Bandingkan git status dengan status awal. Perubahan audit hanya berada di docs/project-draft-audit/. Perubahan lokal yang telah ada dipertahankan. Tidak dilakukan commit, push, checkout atau perubahan konfigurasi.
