# Rencana rekonsiliasi catatan migration

## Kondisi dan keputusan

Migration 2026_12_17_000000_add_multiple_draft_links_and_revision telah mengubah skema utama pada insiden sebelumnya, tetapi belum tercatat di tabel migrations utama. Migration yang sama berhasil dijalankan pada salinan baru. Metadata dan backfill cocok saat dibandingkan. Catatan migration pada salinan uji baru tersedia setelah migration berhasil.

Rekomendasi bersyarat adalah mengadopsi skema utama yang sudah cocok dan mencatat migration melalui prosedur rekonsiliasi yang ditinjau. Menjalankan up() langsung akan ditolak guard skema. Tidak ada pencatatan atau perubahan utama yang dilakukan pada R1.

## Langkah setelah persetujuan pemilik

1. Pertahankan maintenance dan hentikan penulis eksternal. Siapkan backup terbaru terenkripsi serta verifikasi restore terisolasi.
2. Ulangi pembandingan kolom, tipe, collation, indeks, FK, constraint, tautan dan revision terhadap hasil uji. Periksa data terbaru dan catatan migrations. Hentikan bila ada perbedaan.
3. Tinjau satu perubahan metadata yang mencatat nama migration baru dengan batch yang disetujui. Simpan bukti sebelum dan sesudah. Jangan mengubah catatan migration lama yang file-nya hilang.
4. Setelah persetujuan terpisah, lakukan pencatatan metadata saja dan verifikasi read-only. DDL MySQL dapat melakukan implicit commit sehingga rollback otomatis tidak disarankan.
5. Koordinasikan perbaikan backend dan frontend sebelum membuka kembali autosave. Backend lama masih dapat menghapus draft lain. Pembukaan maintenance memerlukan keputusan pemilik.

Jika skema atau data berubah sejak pemeriksaan, lakukan penilaian baru sebelum memilih rekonsiliasi. Tidak ada rollback, restore, penghapusan data, atau perubahan catatan migration utama yang disetujui pada tahap ini.
