# Perubahan dashboard

## Status dan identitas

Proyek berstatus completed berasal dari daftar proyek resmi yang diberikan dashboard. Draft tanpa proyek resmi ditampilkan sebagai Draft. Proyek resmi dengan draft terkait ditampilkan satu kali sebagai Draft perubahan. Proyek resmi tanpa draft berstatus Tersimpan. Hubungan memakai `project_id` atau referensi lama `editingId` dan `state.projectId`. Nama tidak dipakai sebagai identitas. Proyek non-completed tidak ditampilkan sebagai kartu resmi tambahan.

Referensi draft lama yang berulang tetap dapat muncul sebagai draft terpisah untuk ditinjau. Metode mengikuti asal pada snapshot proyek atau payload draft. Jika asal tidak dapat ditentukan, kartu menampilkan metode tidak diketahui.

## Antarmuka dan tindakan

Proyek Saya memiliki tab Semua, Draft, dan Tersimpan. Tab Draft mencakup kedua jenis draft. Pencarian, pengurutan, dan filter metode bekerja pada daftar yang sudah dikelompokkan. Ringkasan menampilkan paling banyak empat desain terbaru dan mempertahankan pilihan Template, AI, serta inspirasi palet.

Pembatalan perubahan memakai dialog konfirmasi dan menghapus draft melalui revision yang tersedia. Konflik menghentikan penghapusan dan meminta pengguna memuat ulang. Recovery lokal yang belum tersinkron disebutkan pada konfirmasi. Antrean draft dijeda selama penghapusan dan dilanjutkan jika penghapusan gagal. Proyek resmi serta riwayat versinya tetap dipertahankan saat draft dibatalkan.

Kartu diperbarui melalui callback autosave dan penyimpanan manual yang sudah ada. Membuka proyek tidak membuat draft. Pratinjau AI menggunakan halaman yang sudah tersimpan sehingga tidak memanggil layanan AI. Warna dan tata letak tetap mengikuti Modern Indigo & Neutral Slate.

## Berkas

Perubahan utama berada pada `public/assets/js/dashboard.js`, `public/assets/js/draft-sync.js`, `public/assets/css/tailwind.css`, `resources/views/dashboard.blade.php`, serta partial dashboard. Dialog pembatalan ditambahkan di `resources/views/partials/workspace-cancel-dialog.blade.php`. Harness browser dan fixture sintetis diperbarui untuk pengujian.

Tidak ada perubahan skema, kontrak API, integrasi AI, kuota, autentikasi, maupun ekspor pada tahap ini.
