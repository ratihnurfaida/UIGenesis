# Rencana tahap implementasi

Rencana ini belum dijalankan dan membutuhkan persetujuan eksplisit.

## Alur dan data

1. Buat draft baru dengan ID server sendiri. Permintaan tanpa ID hanya membuat baris baru. Permintaan dengan ID harus cocok dengan akun dan mengembalikan 404 bila tidak ditemukan.
2. Pertahankan user_drafts.id, user_id, payload dan timestamps. Tambahkan project_id nullable dengan FK yang disepakati, revision unsigned integer dan indeks user_id/updated_at. Tentukan apakah satu proyek boleh memiliki beberapa working copy.
3. Autosave mengirim ID dan revision. Update bersyarat pada ID, pemilik, revision lalu increment. Konflik menghasilkan 409 dan salinan pemulihan lokal. Antrean per draft mengatur urutan.
4. Simpan manual memvalidasi pemilik draft/proyek dan revision dalam transaksi. Kunci proyek untuk nomor versi, tulis snapshot baru, lalu tutup atau hapus draft terkait sesuai keputusan. Gunakan idempotency key untuk retry.
5. Dashboard memuat semua draft dengan pagination dan menggabungkan hanya berdasarkan FK yang valid. Tampilkan versi resmi dan draft dengan jelas. Pulihkan dari payload tanpa AI. Penghapusan memerlukan ID eksplisit dan pemeriksaan draft aktif.

## Perkiraan perubahan

| Area | File dan endpoint |
| --- | --- |
| Backend | UserDraftController, ProjectController, DashboardController, DraftProjectManager bila perlu tautan awal, routes/web.php. PUT /user-draft, DELETE /user-draft/{draft}, POST/PUT /projects, GET /dashboard. Pertimbangkan POST /user-drafts untuk penciptaan eksplisit. |
| Frontend | public/assets/js/dashboard.js, resources/views/dashboard.blade.php dan partial workspace. Pisahkan timer, recovery dan antrean per ID. Pertahankan design system dan editor. |
| Database | Migrasi baru untuk referensi dan revisi jika disetujui. Verifikasi status migrasi dan constraint dahulu. Jangan mengubah migrasi lama. |

## Kompatibilitas, backup dan rollback

Ambil backup konsisten database serta aset publik dan uji pemulihan di lingkungan terisolasi. Inventarisasi draft lama dan proyek berdasarkan akun. Backfill project_id hanya jika payload memuat ID yang valid dan dimiliki akun. Simpan payload asli dan catat yang tidak dapat dipetakan. Lakukan rollout bertahap dengan pembacaan format lama dan baru. Rollback aplikasi harus mempertahankan data draft tambahan. Jangan mengembalikan unique user_id selama masih ada beberapa draft. Pemulihan database memerlukan rencana rekonsiliasi perubahan setelah backup.

## Pengujian yang direncanakan

- Dua draft satu akun, akun berbeda, ID kosong/salah/asing, hapus satu draft tanpa mengubah lainnya.
- Autosave berurutan, tertunda, gagal jaringan, retry, refresh, dua tab dengan revision sama dan konflik.
- Simpan bersamaan, retry setelah timeout, versi resmi tetap utuh sampai konfirmasi, tidak ada duplikasi.
- Buka kembali template dan AI beserta aset tanpa generate ulang atau konsumsi kuota.
- Dashboard filter, metadata metode, hubungan draft/proyek, ekspor versi resmi dan data lama.
- Validasi HTML dan aset, ukuran payload, FK, backup/restore dan rollback pada database sementara.

## Risiko dan keputusan

Kompleksitas sedang dengan risiko integritas tinggi pada migrasi serta rollout. Estimasi relatif memerlukan verifikasi skema server dan pengujian konkuren sebelum estimasi hari diberikan. Pemilik perlu menyetujui strategi satu atau beberapa working copy per proyek, retensi draft/aset, batas ukuran, kebijakan konflik, serta mekanisme backup dan waktu rollout. Integrasi AI, prompt dan kuota tetap di luar perubahan ini.
