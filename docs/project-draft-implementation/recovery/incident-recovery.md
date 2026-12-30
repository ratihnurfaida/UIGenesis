# Tahap 3C.2-R1 — Pemulihan insiden

## Status

Pemeriksaan dan pengujian terisolasi selesai. Rekonsiliasi database utama belum dilakukan dan menunggu persetujuan pemilik.

## Pembekuan aplikasi

Laravel diaktifkan dalam mode maintenance melalui `php artisan down`, tanpa secret bypass. Pengujian HTTP lokal terhadap GET dan PUT `/user-draft` menghasilkan 503. Tidak ditemukan proses worker atau scheduler Laravel saat pemeriksaan. Mode maintenance sengaja tetap aktif setelah tahap ini.

Mode maintenance melindungi jalur HTTP aplikasi. Pemeriksaan ini tidak menjamin klien SQL eksternal tidak dapat menulis. Tidak ada perubahan hak akses atau penguncian database utama. Pastikan tidak ada penulis eksternal sebelum rekonsiliasi.

## Pemeriksaan utama

Koneksi awal ditolak ketika MySQL belum tersedia. Pemeriksaan diulang setelah layanan tersedia dan berhasil secara read-only. Skema dan hash data utama diambil sebelum dan sesudah pengujian, dan keduanya cocok untuk 24 tabel. Tidak ada migration, rollback, restore, atau perubahan tabel migrations pada database utama selama R1.

Tabel user_drafts memiliki kolom project_id varchar(32) nullable dan revision unsigned bigint default 1. PK id dan kolom lama tetap ada. Indeks gabungan user_id dan updated_at, unique project_id, unique projects(id,user_id), serta FK gabungan ke projects sesuai hasil migration uji. FK menggunakan ON DELETE CASCADE dan ON UPDATE RESTRICT.

Terdapat 9 draft, 36 proyek, 22 versi, dan 2 draft tertaut. Dua tautan cocok dengan pemilik, dan seluruh revision bernilai 1. Struktur, indeks, FK, constraint dan hash tautan cocok dengan hasil uji. Catatan migration baru masih tidak ada pada database utama. Hash kolom lama seluruh tabel cocok dengan backup sebelum insiden setelah mengecualikan kolom baru dan catatan migration baru.

## Bukti

Backup DPAPI dan database uji insiden sebelumnya dipertahankan. Dua database uji baru dibuat dalam instance MySQL terpisah, dengan direktori data dan port loopback tersendiri. Setelah pengujian, instance baru dihentikan secara terverifikasi dan direktori datanya dipertahankan di storage/app/private. Kredensial uji tersimpan terenkripsi dengan DPAPI CurrentUser. Pemulihan memerlukan profil Windows yang sama.

Tidak ada commit, push, panggilan AI, atau perubahan fitur aplikasi.
