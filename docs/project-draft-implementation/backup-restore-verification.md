# Verifikasi backup dan restore

## Backup berhasil

Dump MySQL menggunakan single-transaction dan tanpa penguncian tabel. Seluruh tabel dasar diperiksa terlebih dahulu untuk memastikan tidak ada view, trigger, routine atau event. Database dan arsip aset dienkripsi memakai Windows DPAPI CurrentUser.

Backup tersimpan di storage/app/private/backups/draft-3c2-8b1757d957114440a2d18f1965caa19d/ sebagai database.dpapi dan assets.dpapi. Folder dibatasi untuk pengguna Windows saat ini dan SYSTEM. Pemulihan memerlukan profil Windows yang sama. Simpan salinan terenkripsi di lokasi backup terkelola dengan prosedur pemulihan kunci yang sesuai sebelum penggunaan produksi.

Arsip mencakup 49 berkas di public/generated-ai. public/uploads tidak ada dan storage/app/public kosong saat pemeriksaan. Ekstraksi uji menghasilkan 49 berkas dengan hash SHA-256 yang cocok dengan sumber. Dump SQL juga berhasil didekripsi dan hash cocok.

## Restore MySQL

Restore ke database uji baru uig_draft_3c2_8f8c89efa1614256 berhasil sebelum percobaan migration. Perbandingan seluruh 24 tabel dan 1.417 baris saat restore menunjukkan hash cocok. Salinan uji dipertahankan untuk investigasi. Setelah percobaan migration, metadata migrations pada salinan berubah sehingga salinan tersebut tidak lagi identik secara skema dan riwayat.

Salinan sementara SQL, arsip plaintext dan hasil ekstraksi uji telah dihapus dari folder backup privat setelah verifikasi. Backup terenkripsi tetap tersedia. Tidak dilakukan restore ke database utama.
