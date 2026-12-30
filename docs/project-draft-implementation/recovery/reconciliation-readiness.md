# Tahap 3C.2-R2 — Kesiapan rekonsiliasi

## Kesimpulan

Siap untuk ditinjau pemilik. Belum ada perubahan catatan migration utama. Rencana di bawah memerlukan persetujuan terpisah dan pemeriksaan ulang tepat sebelum eksekusi.

## Pembekuan dan sesi

Mode maintenance tetap aktif dengan status 503 dan tanpa secret bypass. Tidak ditemukan worker atau scheduler Laravel saat pemeriksaan. Akun pemeriksa memiliki visibilitas PROCESS. Pada pemeriksaan sebelum dan sesudah backup, tidak ada sesi klien lain atau transaksi InnoDB lain yang terlihat. Tidak ada event MySQL di skema aplikasi.

Maintenance menutup jalur HTTP. Pemeriksaan sesi tidak mencegah klien eksternal tersambung kembali. Tidak ada penguncian atau perubahan hak akses pada database utama. Sebelum eksekusi, pemilik perlu memastikan semua penulis eksternal berhenti dan mengulang pemeriksaan sesi.

## Backup dan restore

Backup database terbaru tersimpan di `storage/app/private/backups/reconciliation-r2-2148bd0e7627417ebc849fd87d52b2f7/`. Dump dibuat dengan mysqldump single-transaction tanpa table lock, dienkripsi DPAPI CurrentUser, dan hash dekripsi diverifikasi. Folder dibatasi ke pengguna Windows saat ini dan SYSTEM. Manifest menyimpan SHA-256 dan ukuran dump. Pemulihan memerlukan profil Windows yang sama. Backup ini mencakup database, tanpa aset berkas.

Restore berhasil ke instance MySQL baru dengan direktori data, port loopback, dan akun khusus yang hanya memiliki hak pada database uji. Akses baca ke nama database utama ditolak pada instance tersebut. Setiap pernyataan restore diperiksa targetnya. Instance uji dihentikan setelah pemeriksaan dan data serta backup dipertahankan. Referensi R1 dibuka dengan super-read-only, lalu dihentikan kembali.

## Hasil verifikasi

- Skema seluruh 24 tabel cocok dengan referensi R1 dan hasil restore. Pemeriksaan mencakup 169 kolom, 71 entri indeks, 66 entri constraint, dan 29 entri kolom FK.
- Hash data lama dan tautan cocok pada 24 tabel. Terdapat 9 draft, 36 proyek, dan 22 versi. Dua draft tertaut. Semua revision bernilai 1.
- Pemeriksaan ulang aturan backfill menemukan 0 ketidaksesuaian, 0 relasi lintas pemilik, dan 0 tautan proyek ganda. Hash data utama tetap sama pada pemeriksaan akhir.
- Tabel migrations utama berisi 31 catatan dengan batch tertinggi 12. Migration baru belum tercatat. Satu file lokal masih pending, yaitu `2026_12_17_000000_add_multiple_draft_links_and_revision`.
- Catatan lama `2026_12_04_000001_make_generation_project_required` tetap ada satu kali meski file lokalnya belum ditemukan. Catatan ini tidak diubah.

Tidak ada migration atau migration rollback dijalankan pada R2. Tidak ada perubahan struktur, data pengguna, atau tabel migrations utama. Utilitas read-only dan restore terisolasi ditambahkan di `scripts/reconciliation-r2-schema.php` dan `scripts/reconciliation-r2-restore.php`.

## Batch yang diusulkan

Gunakan batch **13**, yaitu maksimum batch saat ini 12 ditambah 1. Batch baru memisahkan pencatatan ini dari kelompok migration terdahulu. Jika maksimum berubah, rencana ini tidak berlaku dan perlu ditinjau ulang.

## Rencana SQL untuk ditinjau

SQL berikut **belum dijalankan**. Periksa kembali maintenance, tidak adanya penulis eksternal, backup terbaru, fingerprint skema dan data, serta hasil pemeriksaan R2 sebelum memulai. Jangan gunakan `artisan migrate` untuk rekonsiliasi ini.

Mulai transaksi dan kunci baris riwayat untuk pemeriksaan akhir.

```sql
START TRANSACTION;
SELECT id, migration, batch FROM migrations ORDER BY id FOR UPDATE;
SELECT COUNT(*) AS total, MAX(batch) AS max_batch FROM migrations;
SELECT COUNT(*) AS target_count FROM migrations
WHERE migration = '2026_12_17_000000_add_multiple_draft_links_and_revision';
SELECT COUNT(*) AS legacy_count FROM migrations
WHERE migration = '2026_12_04_000001_make_generation_project_required';
```

Lanjut hanya jika total 31, maksimum 12, target 0, legacy 1, seluruh riwayat lama cocok, dan skema serta data masih cocok. Jika ada perbedaan, hentikan dan batalkan transaksi tanpa commit.

Satu-satunya perubahan metadata yang diusulkan

```sql
INSERT INTO migrations (migration, batch)
VALUES ('2026_12_17_000000_add_multiple_draft_links_and_revision', 13);
SELECT ROW_COUNT() AS inserted;
SELECT id, migration, batch FROM migrations
WHERE migration = '2026_12_17_000000_add_multiple_draft_links_and_revision';
```

Commit hanya jika inserted = 1 dan tepat satu baris target memiliki batch 13. Jika pemeriksaan gagal, batalkan transaksi tanpa commit. Setelah commit, verifikasi read-only bahwa jumlah menjadi 32, seluruh catatan lama tetap sama, dan skema serta data pengguna tidak berubah.

Maintenance tetap aktif. Pembukaan aplikasi dan perbaikan backend autosave memerlukan keputusan terpisah. Tidak ada commit Git atau push.
