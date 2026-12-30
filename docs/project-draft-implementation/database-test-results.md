# Hasil pengujian database

## Status gagal dan dihentikan

Syntax PHP migration valid. Restore dan pembandingan backup berhasil. Pengujian constraint dan lifecycle belum selesai dan tidak boleh dianggap lulus.

Harness menetapkan koneksi salinan dengan menyalin konfigurasi koneksi utama. Nama internal koneksi ikut tersalin. Saat migrator memakai nama internal tersebut, metode migration berjalan terhadap koneksi utama, sementara repository migration mencatat hasil pada salinan. Pemeriksaan read-only mengonfirmasi nama internal salinan sama dengan sumber dan berbeda dari alias yang diminta.

Percobaan uji kemudian gagal dengan SQLSTATE 42S22 karena kolom baru tidak ada pada salinan. Tidak ada pengujian tulis lanjutan setelah kegagalan terdeteksi. Fixture sintetis yang dibuat pada salinan dibersihkan berdasarkan penanda dan ID milik pengujian.

| Pemeriksaan | Hasil |
| --- | --- |
| Backup terenkripsi dan restore | Lulus |
| Hash data lama pada 24 tabel | Cocok setelah mengecualikan catatan migration baru dan kolom tambahan |
| Draft, proyek dan versi asli | 9, 36, 22 |
| Referensi lintas pemilik setelah backfill | 0 |
| Target migration | Gagal, skema utama berubah |
| Banyak draft mandiri | Belum diuji |
| Penolakan draft terkait ganda | Belum diuji |
| Penolakan lintas pemilik | Belum diuji |
| Pembatalan draft dan perlindungan versi | Belum diuji |
| Penanganan referensi ganda dan tidak valid | Belum terverifikasi |
| Guard rollback | Belum diuji |

## Tindak lanjut

Tunggu keputusan pemilik sebelum rekonsiliasi skema utama. Jangan menjalankan migrate atau rollback. Pastikan pengujian berikut menggunakan akun database terisolasi tanpa hak tulis pada sumber dan memeriksa SELECT DATABASE() serta nama koneksi Laravel. Ulangi semua pemeriksaan pada salinan baru.
