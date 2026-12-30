# Tahap 3C.1 — Verifikasi database

Tanggal pemeriksaan 17 Desember 2026. Lingkup hanya pembacaan metadata dan agregat MySQL. Tidak ada migrasi, perubahan konfigurasi, perubahan data, panggilan AI, commit, atau push.

## 1. Koneksi aktual

Koneksi Laravel ke MySQL berhasil di luar batas jaringan sandbox. Server melaporkan MySQL 8.4.3. Percobaan awal di sandbox gagal dengan kode PDO 2002 dan probe TCP 10013, yang menunjukkan pembatasan akses socket pada lingkungan tersebut. Pemeriksaan read-only di luar sandbox berhasil. Kredensial dan alamat koneksi tidak dicantumkan.

Metadata dibaca dari information_schema dan tabel migrations melalui SELECT. Hitungan tambahan memakai agregasi tanpa menampilkan ID pengguna atau isi desain.

## 2. Struktur aktual

### user_drafts

| Kolom | Tipe | Nullable | Keterangan |
| --- | --- | --- | --- |
| id | bigint unsigned | Tidak | PK, auto_increment |
| user_id | varchar(32) | Tidak | FK users.id |
| payload | json | Tidak | Snapshot kerja |
| created_at | timestamp | Ya | Default null |
| updated_at | timestamp | Ya | Default null |

Indeks PRIMARY pada id dan indeks nonunik user_drafts_user_id_index pada user_id. FK user_drafts_user_id_foreign menghapus draft secara cascade saat akun dihapus, dengan aturan update NO ACTION. Tidak ada unique user_id dan tidak ada kolom project_id atau revision.

### projects

| Kolom | Tipe | Nullable |
| --- | --- | --- |
| id | varchar(32) | Tidak |
| user_id | varchar(32) | Tidak |
| app_category_id | varchar(32) | Tidak |
| design_style_id | varchar(32) | Tidak |
| website_type_id | varchar(32) | Tidak |
| font_id | varchar(32) | Tidak |
| name | varchar(120) | Tidak |
| flow_status | enum(requirements,palette,design,mockup,edit,completed) | Tidak |
| created_at, updated_at | timestamp | Ya |

PK PRIMARY pada id. Default flow_status adalah requirements. Kelima FK memiliki indeks nonunik bernama projects_<kolom>_foreign, dengan kolom user_id, app_category_id, design_style_id, website_type_id, font_id. Masing-masing mengacu ke id pada users, app_categories, design_styles, website_types, fonts. Semua menggunakan DELETE CASCADE dan UPDATE NO ACTION. Tidak ada unique tambahan pada tabel ini.

### project_versions

| Kolom | Tipe | Nullable | Keterangan |
| --- | --- | --- | --- |
| id | bigint unsigned | Tidak | PK, auto_increment |
| project_id | varchar(32) | Tidak | FK projects.id |
| version_number | int unsigned | Tidak | Bagian unique gabungan |
| created_by_user_id | varchar(32) | Ya | FK users.id |
| snapshot | json | Tidak | Versi resmi |
| note | varchar(255) | Ya | Default null |
| created_at | timestamp | Tidak | Default CURRENT_TIMESTAMP |

Indeks PRIMARY pada id, unique project_versions_project_id_version_number_unique pada (project_id, version_number), serta indeks nonunik project_versions_created_by_user_id_foreign. FK project_versions_project_id_foreign memakai DELETE CASCADE. FK project_versions_created_by_user_id_foreign memakai DELETE SET NULL. Keduanya UPDATE NO ACTION.

## 3. Status migrasi dan perbandingan

Semua 30 file migrasi lokal tercatat sudah diterapkan, tanpa file lokal yang pending. Terdapat 31 entri pada tabel migrations. Ada satu entri tercatat yang filenya tidak tersedia di checkout, yaitu 2026_12_04_000001_make_generation_project_required. Riwayat ini perlu direkonsiliasi sebelum rollout. Kolom generation_runs.project_id aktual adalah varchar(32) NOT NULL, sesuai indikasi nama entri tersebut. Isi migrasi yang hilang belum dapat diperiksa.

Skema user_drafts sesuai hasil audit sebelumnya setelah konversi ID dan penghapusan project_id. Unique user_id memang sudah dilepas. projects dan project_versions sesuai struktur yang diperkirakan dari migrasi, termasuk unique nomor versi per proyek. Metadata aktual mengonfirmasi batas satu draft berasal dari logika aplikasi, bukan unique user_id.

UserDraftController masih menghapus draft lain pada setiap autosave dan memilih draft terbaru jika ID tidak cocok. DashboardController masih memakai limit(1). Verifikasi skema ini tidak memperbaiki kedua perilaku tersebut.

## 4. Kondisi data agregat

| Pemeriksaan | Hasil |
| --- | --- |
| Draft | 9 pada 6 akun, maksimum 4 per akun |
| Draft tanpa referensi proyek pada dua jalur JSON yang diperiksa | 7 |
| Draft terkait proyek completed milik akun | 1 |
| Draft terkait proyek non-completed milik akun | 1 |
| Referensi proyek hilang atau pemilik berbeda | 0 pada pemeriksaan ini |
| Kelompok referensi proyek ganda per akun | 0 |
| editingId dan state.projectId sama-sama terisi tetapi berbeda | 0 |
| Proyek menurut status | 12 completed, 10 requirements, 14 palette |
| Proyek completed tanpa versi | 0 |
| Versi tersimpan | 22 |
| Ukuran JSON draft menurut JSON_STORAGE_SIZE | total 75.616 byte, maksimum 22.147 byte |
| Ukuran JSON versi menurut JSON_STORAGE_SIZE | total 572.716 byte, maksimum 56.731 byte |

Referensi diperiksa dari editingId lalu state.projectId di payload. Hasil merupakan potret saat pemeriksaan, termasuk pencocokan kepemilikan. Ukuran JSON tidak mencakup indeks, overhead tabel, aset berkas atau backup. Tidak ada isi desain yang ditampilkan.

## 5. Rancangan perubahan skema

Pertahankan user_drafts.id dan user_id. Tambahkan project_id varchar(32) nullable, revision bigint unsigned default 1, serta indeks (user_id, updated_at). Unique project_id memungkinkan banyak nilai null di MySQL dan membatasi satu draft terkait per proyek. Referensi proyek completed menandai Draft perubahan. Draft mandiri dan pekerjaan proyek non-completed tetap berstatus Draft. Proyek completed tanpa working draft ditampilkan sebagai Tersimpan. Status tersebut dapat diturunkan dari relasi dan flow_status.

Tambahkan FK ke projects.id setelah backfill tervalidasi. Untuk menjamin pemilik sama di tingkat database, pertimbangkan unique projects(id,user_id) dan FK gabungan user_drafts(project_id,user_id) ke projects(id,user_id). Penghapusan proyek dapat memakai CASCADE setelah pengguna mengonfirmasi penghapusan proyek beserta draft terkait. Pembatalan draft hanya menghapus user_drafts dan menjaga projects serta project_versions. Tetapkan kebijakan penghapusan proyek sebelum memilih aksi FK final.

Revision dipakai untuk update bersyarat berdasarkan id, user_id dan revision. Konflik menghasilkan 409, menyimpan salinan lokal dan memberi pilihan pemulihan. Simpan manual mengunci proyek untuk nomor versi, memeriksa revision dan menulis snapshot baru dalam transaksi. Unique versi yang ada tetap dipertahankan.

## 6. Risiko dan strategi aman

1. Periksa ulang metadata serta status migrasi tepat sebelum penerapan. Rekonsiliasi file migrasi yang hilang dengan riwayat repositori dan lingkungan lain. Jangan membuat entri pengganti tanpa menelusuri asalnya.
2. Buat backup konsisten database dan aset unggahan, simpan secara aman, lalu uji restore di lingkungan terisolasi. Catat titik pemulihan dan hentikan penulisan saat cutover bila diperlukan.
3. Terapkan migrasi aditif baru setelah disetujui. Backfill project_id dari referensi JSON yang valid dan dimiliki akun. Pertahankan payload asli. Karantina referensi tidak valid atau ganda untuk peninjauan, tanpa menghapusnya.
4. Perhatikan satu draft terkait proyek non-completed dan proyek requirements/palette yang mungkin merupakan stub. Pertahankan identitasnya dan jangan menganggapnya proyek resmi. Inventarisasi stub tanpa draft sebelum membuat kebijakan pemulihan.
5. Perbarui backend dan frontend secara terkoordinasi. Request tanpa ID membuat draft baru, ID tidak valid ditolak, dan autosave tidak menghapus draft lain. Antrean serta penyimpanan offline dipisahkan per draft. Dashboard menampilkan seluruh draft dan menggabungkan hanya relasi yang valid.
6. Uji konflik dua tab, retry setelah timeout, koneksi putus, penyimpanan bersamaan, pembatalan draft perubahan, dan akses lintas akun. Pastikan versi resmi tetap utuh sampai konfirmasi dan pembukaan tidak memanggil AI atau mengurangi kuota.
7. Rollback aplikasi harus mempertahankan kolom serta data baru sampai rekonsiliasi selesai. Jangan mengembalikan unique user_id atau menghapus draft tambahan. Jika pemulihan database diperlukan, rekonsiliasi perubahan setelah backup sebelum restore.

Risiko utama adalah controller lama yang menghapus draft lain, kemungkinan draft lokal yang belum tersinkron, dan hubungan JSON tanpa FK. Versi lama aplikasi tidak aman dijalankan bersama penulisan multiple draft. Ukuran snapshot dapat tumbuh seiring waktu. Ukur beban dan durasi DDL pada salinan terisolasi sebelum menentukan jendela migrasi.

## 7. Batas pemeriksaan

Tidak ada perubahan skema atau data, pengujian tulis, migrasi, reset, perubahan konfigurasi, maupun panggilan AI. Rekomendasi belum diimplementasikan. Perilaku konkuren dan restore belum diuji pada tahap ini. Implementasi menunggu persetujuan pemilik proyek.
