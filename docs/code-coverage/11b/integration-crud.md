# Integration testing CRUD

Pengujian baru berada di tests/Integration/ProjectDraftCrudTest.php. Setiap tes memakai fixture akun sintetis pada MySQL sementara dan transaksi yang dibatalkan setelah tes. Controller dipanggil langsung dengan request JSON dan sesi uji.

| No | ID | Fungsi | Input | Output yang Diharapkan | Output Aktual | Status |
|---|---|---|---|---|---|---|
| 1 | I01 | Membuat proyek | Data template valid | 201 dan versi awal | Proyek milik akun dan satu versi | PASS |
| 2 | I02 | Daftar proyek | Dua akun dengan proyek masing-masing | Hanya proyek pemilik | Dashboard memuat ID pemilik saja | PASS |
| 3 | I03 | Memperbarui proyek | Draft perubahan revision 1 | Versi baru dan draft ditutup | Nama berubah, dua versi, draft dihapus | PASS |
| 4 | I04 | Menghapus proyek | Proyek tanpa riwayat ekspor/generasi | Proyek terhapus | Proyek dan versi hilang, log dipertahankan | PASS |
| 5 | I05 | Membuat draft | Payload nama dan UUID | Revision awal 1 | Satu draft tanpa proyek, revision 1 | PASS |
| 6 | I06 | Membaca draft | ID draft milik akun | Payload tersimpan | Nama Draft Uji | PASS |
| 7 | I07 | Memperbarui draft | Payload baru, revision 1 | Revision 2 | Nama dan revision sesuai | PASS |
| 8 | I08 | Menghapus draft perubahan | ID draft terkait dan revision 1 | Proyek serta versi resmi tetap ada | Draft hilang, proyek dan versi tetap ada | PASS |
| 9 | I09 | Mencegah duplikasi | UUID sama lalu UUID baru untuk proyek sama | Retry aman, draft kedua ditolak | ID sama saat retry, 409 untuk duplikasi | PASS |
| 10 | I10 | Konflik revision | Pembaruan dengan revision lama | 409, data terbaru tetap | Revision 2 dan payload terbaru tetap | PASS |
| 11 | I11 | Akses lintas akun | Akun B membaca/mengubah draft A | 404 | 404, draft tidak berubah | PASS |
| 12 | I12 | Update tanpa revision | Payload tanpa revision | Validasi menolak | Error field revision, data tidak berubah | PASS |

## Pemetaan dan proses

| ID | File dan method | Tujuan dan proses |
|---|---|---|
| I01, I03 | app/Http/Controllers/ProjectController.php, store dan update | Simpan data valid, periksa proyek, versi, dan penutupan draft. |
| I02 | app/Http/Controllers/DashboardController.php, index | Ambil daftar berdasarkan pemilik dan periksa ID hasil. |
| I04 | app/Http/Controllers/ProjectController.php, destroy | Hapus proyek yang boleh dihapus dan periksa aturan relasi pada skema uji. |
| I05–I08 | app/Http/Controllers/UserDraftController.php, store, show, update, destroy | Jalankan operasi draft dan periksa payload, revision, serta keutuhan proyek resmi. |
| I09–I11 | app/Support/MultipleDraftManager.php, create, update, draft | Uji retry, konflik revision, dan pemisahan akun melalui controller. |
| I12 | app/Http/Controllers/UserDraftController.php, update | Hilangkan revision dan periksa hasil validasi serta data tersimpan. |

Tes tambahan memeriksa hak ekspor Gratis/Pro, isi ZIP empat format, penolakan ekspor lintas akun, impor lama, retry penyimpanan proyek, penghapusan berdasarkan akun, hasil AI belum lengkap, dan sumber target edit AI. Tes lama BusinessDatabaseTest juga mencakup kuota, reservasi biaya, penggunaan AI tiruan, serta langganan.

Skema relasi proyek pada tests/Support/IntegrationSchema.php diselaraskan dengan aturan cascade, restrict, dan set null pada migration aplikasi. Pengujian ini tidak menjalankan migration pada database utama.
