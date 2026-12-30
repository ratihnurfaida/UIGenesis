# Tahap 3C.2 — Persiapan database

## Status dihentikan

Terjadi kesalahan target saat pengujian migration. Perubahan skema dan backfill mengenai database utama, sedangkan catatan migration masuk ke database uji. Ini melanggar batas tahap ini. Semua operasi tulis dihentikan. Jangan menjalankan migration atau rollback sebelum rekonsiliasi disetujui.

## Kondisi awal

MySQL 8.4.3 memiliki 24 tabel, 9 draft, 36 proyek dan 22 versi. user_drafts berisi id bigint unsigned, user_id varchar(32), payload JSON serta timestamps. Ada PK id, FK users dengan CASCADE dan indeks nonunik user_id. Tidak ada project_id atau revision. Semua 30 file migration lokal tercatat diterapkan. Ada satu entri tambahan tanpa file lokal, 2026_12_04_000001_make_generation_project_required. Pencarian file lokal, git ls-files dan git log --all tidak menemukan file tersebut. Tidak dibuat pengganti.

## Kondisi setelah insiden

Metadata read-only menunjukkan database utama kini memiliki project_id varchar(32) nullable, revision bigint unsigned default 1, indeks (user_id, updated_at), unique project_id, unique projects(id,user_id), dan FK gabungan ke projects dengan DELETE CASCADE. Dua draft kini memiliki project_id. Seluruh revision bernilai 1. Tidak ada relasi lintas pemilik pada pemeriksaan.

Tabel migrations database utama belum mencatat migration baru. Database uji mencatat migration baru walau skemanya belum berubah. Ini perlu direkonsiliasi sebelum perintah migration berikutnya. Jumlah draft, proyek dan versi tetap 9, 36 dan 22.

Pembandingan hash baris pada 24 tabel terhadap hasil restore menunjukkan kolom lama dan payload sama. Perbandingan mengecualikan entri migration baru dan kolom baru user_drafts. Tidak ditemukan kehilangan pada data yang dibandingkan. Perubahan skema utama dan backfill tetap merupakan insiden yang memerlukan keputusan pemilik.

## Batas operasional

Backend lama masih menghapus draft lain saat autosave. Hindari penggunaan autosave pada data penting sampai backend diperbaiki. Tidak ada perubahan controller, route, JavaScript, Blade, AI atau konfigurasi oleh tahap ini. Tidak ada commit atau push.
