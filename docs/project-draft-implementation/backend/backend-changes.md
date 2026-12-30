# Perubahan backend

## File aplikasi

- `app/Support/MultipleDraftManager.php` mengelola kepemilikan, penguncian akun dan draft, revision, tautan proyek, serta tanda terima retry melalui activity log yang sudah tersedia.
- `app/Http/Controllers/UserDraftController.php` memisahkan pembuatan, pembacaan, pembaruan, dan pembatalan berdasarkan ID. Fallback ke draft terbaru serta penghapusan draft lain dihapus.
- `app/Http/Controllers/ProjectController.php` menyimpan proyek dan versi dalam satu transaksi, memeriksa revision dan hubungan draft, serta menghapus draft terkait setelah penyimpanan berhasil. Retry mengembalikan snapshot versi sebelumnya.
- `app/Http/Controllers/DashboardController.php` mengirim seluruh draft beserta ID, tautan proyek, dan revision ke view yang ada. Blade dan JavaScript tidak diubah.
- `routes/web.php` menambahkan endpoint draft dengan ID eksplisit. Endpoint lama tetap tersedia dengan revision dan ID wajib untuk pembaruan.

`DraftProjectManager.php` diperiksa dan dipakai dalam pengujian proyek non-completed. Kode generasi AI tetap tidak berubah.

## Konsistensi dan penghapusan

Operasi tulis draft dan penyimpanan proyek mengunci baris akun terlebih dahulu. Pembaruan draft juga memakai syarat revision pada perintah UPDATE. Penyimpanan manual mengunci proyek sebelum menghitung nomor versi. Kesalahan transaksi membatalkan perubahan proyek, versi, dan draft.

Foreign key proyek menghapus versi dan draft terkait ketika proyek dihapus. Riwayat ekspor memakai RESTRICT. Riwayat generasi memakai CASCADE, sehingga penghapusan proyek dengan riwayat generasi ditolak untuk melindungi catatan penggunaan. Activity log mempertahankan baris dengan project_id menjadi null. Penghapusan draft saja tidak menghapus proyek.

Tanda terima retry disimpan di `activity_logs` dengan action `draft_created`, `project_created`, atau `project_updated`. Tanda terima dibatasi per akun dan jenis operasi. Tidak ada kolom atau tabel baru.

## Integrasi 3C.4

Klien perlu membuat UUID stabil untuk retry, menyimpan ID dan revision per draft, mengurutkan autosave untuk draft yang sama, dan menangani 409 tanpa menimpa perubahan lokal. Buat draft setelah perubahan pertama, bukan saat membuka proyek. Simpan perubahan offline secara lokal dan rekonsiliasi saat tersambung. Saat menyimpan manual, kirim revision terakhir dan identitas draft terkait. Jangan memanggil AI saat membuka atau melanjutkan draft.
