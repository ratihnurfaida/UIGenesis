# Perbandingan arsitektur

| Aspek | A · user_drafts independen | B · projects sebagai draft | C · Workspace dan working copy |
| --- | --- | --- | --- |
| Struktur | Pertahankan user_drafts dengan ID, user_id, project_id opsional, payload dan revision. Proyek completed dan versi tetap terpisah. | Buat projects sejak mulai, gunakan flow_status dan payload kerja tambahan. Versi manual tetap terpisah. | Identitas workspace stabil, working copy per ruang/pengguna dan snapshot versi immutable, referensi aset terpisah. |
| Autosave dan lifecycle | Update draft berdasarkan ID dan pemilik. Simpan manual membuat/memperbarui proyek dan menulis versi lalu menutup draft. | Update working payload proyek, ubah status saat konfirmasi. Harus memisahkan state kerja dari versi resmi. | Update working copy dengan revision, commit membuat versi dan menunjuk versi aktif. |
| Dampak dan migrasi | Perbaiki controller, dashboard, state dan migrasi tambahan untuk relasi/revisi. Migrasi sebelumnya sudah melepas unique jika terpasang. | Lebih luas pada DraftProjectManager, query completed, AI dan kuota yang kini membuat proyek awal. Perlu migrasi status dan payload. | Perubahan terbesar pada model, API dan penyimpanan aset. Memerlukan tabel workspace/copy dan backfill. |
| Data lama | Pertahankan payload dan versi, tautkan hanya ID proyek yang terbukti dimiliki. Draft tanpa tautan tetap mandiri. | Backfill draft ke project; identitas draft lama dan relasi perlu pemetaan. Risiko benturan dengan proyek palette yang sudah ada. | Backfill proyek dan draft menjadi workspace dan copy; pemetaan serta validasi paling rumit. |
| Risiko dan penyimpanan | Risiko terukur dengan backup dan kontrol revisi. Snapshot penuh masih diduplikasi, dapat ditangani bertahap. | Risiko status dan perubahan belum dikonfirmasi terbaca sebagai proyek resmi. Penyimpanan bisa serupa A. | Dapat mengurangi duplikasi dengan referensi aset dan delta, tetapi kompleksitas pemulihan lebih tinggi. |
| Skalabilitas | Baik untuk banyak draft per akun dengan indeks dan pagination. | Baik jika pemisahan working payload dan versi dijaga. | Paling fleksibel untuk riwayat dan banyak editor, memerlukan koordinasi lebih kompleks. |
| AI editing dan prototype | Dapat menambah revisi dan operasi per halaman pada draft tanpa mengubah jalur generasi. | Dapat menambah operasi ke working payload, dengan disiplin pemisahan status. | Mendukung operasi elemen/section dan versioning granular secara alami. |
| Kolaborasi | Perlu pengembangan lease atau konflik optimistis. | Perlu mekanisme konflik yang sama. | Dasar lebih baik untuk beberapa editor, tetap membutuhkan protokol kolaborasi. |
| Kompleksitas | Sedang. Paling dekat dengan skema serta alur yang sudah ada. | Sedang–tinggi. Banyak jalur mengasumsikan completed dan project_id awal. | Tinggi. Memerlukan perubahan lintas penyimpanan dan editor. |

## Pilihan

Pilih A untuk tahap berikutnya. Kode sudah membawa draft_id, draftContext dan antrean per konteks, sementara project_versions sudah memisahkan snapshot manual. Perbaikan identitas dan penghapusan dapat dilakukan tanpa mengganti generator atau model AI. C lebih sesuai jika kolaborasi simultan menjadi kebutuhan terjadwal. B memerlukan perhatian khusus karena AI sudah membuat projects dengan flow_status palette sebelum pengguna menekan Simpan.
