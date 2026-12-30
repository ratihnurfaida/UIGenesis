# Rencana migration dan rekonsiliasi

## File yang disiapkan

database/migrations/2026_12_17_000000_add_multiple_draft_links_and_revision.php disiapkan sebagai migration aditif. File ini belum dinyatakan lolos pengujian. Jangan menjalankannya pada database utama. Database utama telah berubah sebagian sesuai rencana tanpa catatan migration, sehingga kondisi awal yang diasumsikan file sudah tidak berlaku.

## Desain

- Tambahkan project_id varchar(32) nullable dan revision bigint unsigned default 1 pada user_drafts.
- Unique project_id mengizinkan banyak NULL di MySQL. Indeks gabungan user_id dan updated_at mendukung daftar draft.
- Unique projects(id,user_id) mendukung FK gabungan user_drafts(project_id,user_id). FK ini menolak tautan lintas pemilik. DELETE CASCADE berlaku ketika proyek asli dihapus. Menghapus draft tidak menghapus proyek atau versi.
- Backfill memeriksa editingId dan state.projectId, memerlukan ID valid, pemilik cocok, dan referensi tunggal. Referensi ganda, konflik, tidak valid atau lintas pemilik tidak ditautkan. Payload dan timestamps dipertahankan. Draft mandiri tetap NULL.
- Status diturunkan dari relasi dan flow_status. Draft terkait proyek completed menjadi Draft perubahan. Proyek completed tanpa draft menjadi Tersimpan. Proyek non-completed dan draft mandiri tetap Draft.

## Langkah pemulihan yang diusulkan

1. Bekukan penerapan migration dan hentikan autosave yang dapat menghapus draft. Ambil keputusan operasional bersama pemilik.
2. Pertahankan backup terenkripsi dan salinan uji untuk pemeriksaan. Bandingkan seluruh kolom, indeks, FK, backfill dan catatan migration dengan skema yang diharapkan.
3. Tentukan apakah skema utama yang sudah berubah akan diadopsi melalui rekonsiliasi catatan migration yang ditinjau atau dipulihkan secara terencana. Jangan menambahkan catatan migration atau menghapus kolom secara otomatis.
4. Perbaiki harness uji agar nama koneksi Laravel dan nama database keduanya menunjuk salinan. Verifikasi target setiap operasi DDL/DML, dan gunakan akun MySQL yang tidak memiliki hak tulis pada database utama.
5. Ulangi pengujian pada salinan baru dari backup. Koordinasikan penerapan akhir dengan perbaikan backend dan frontend.

MySQL melakukan implicit commit untuk DDL. Metode down pada file menolak rollback ketika ada tautan atau revision berubah. Pemulihan database harus mempertimbangkan perubahan setelah backup.
