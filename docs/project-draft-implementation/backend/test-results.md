# Hasil pengujian 3C.3

## Lingkungan

Pengujian memakai instance MySQL terpisah pada loopback, dipulihkan dari backup terenkripsi R2. Akun uji hanya memiliki hak pada database uji. Harness memeriksa DATABASE(), akun, port, direktori data, nama koneksi Laravel, dan grants. Akses baca ke database utama diuji dan ditolak. Identitas koneksi diperiksa sebelum setiap query Laravel. HTTP eksternal dinonaktifkan dalam harness.

Pengujian memanggil controller dan transaksi Laravel secara langsung. Dua proses PHP terpisah dipakai untuk konflik revision dan retry penyimpanan bersamaan. Tidak ada permintaan AI berbayar. Instance uji dihentikan setelah pengujian dan datanya dipertahankan.

## Hasil

Lulus pada pengulangan terakhir.

- Banyak draft independen dalam satu akun, payload lama, dan revision awal.
- Akses lintas akun dan ID tidak valid ditolak.
- Relasi proyek lintas pemilik serta draft perubahan ganda ditolak.
- Autosave tidak mengubah snapshot resmi. Dua pembaruan dengan revision sama menghasilkan satu sukses dan satu 409.
- Retry pembuatan dan penyimpanan tidak menduplikasi draft atau versi. Dua penyimpanan bersamaan dengan UUID sama menghasilkan satu versi baru.
- Penyimpanan baru dan pembaruan proyek berhasil. Kegagalan yang disimulasikan setelah penulisan versi membatalkan transaksi dan mempertahankan draft serta versi sebelumnya.
- Pembatalan draft mempertahankan proyek dan versi. Penghapusan proyek uji tanpa riwayat generasi menghapus draft dan versi terkait. Proyek dengan riwayat generasi terlindungi.
- Proyek non-completed dapat diselesaikan memakai payload AI sintetis. Membaca draft dan menyimpan proyek tidak mengubah kuota. Payload generasi belum lengkap ditolak.

Percobaan pertama gagal karena pengujian membandingkan urutan kunci JSON secara ketat. Perbandingan diperbaiki menjadi kesetaraan semantik dan seluruh rangkaian lulus.

## Menjalankan ulang

Gunakan instance terisolasi yang sama pada direktori privat dan akun Windows yang membuat kredensial DPAPI. Jalankan dari akar proyek.

```powershell
$instance = 'PATH_ABSOLUT_INSTANCE_UJI'
./scripts/manage-multiple-draft-test-instance.ps1 -Action start -InstanceDirectory $instance
./scripts/run-multiple-draft-tests.ps1 -InstanceDirectory $instance
./scripts/manage-multiple-draft-test-instance.ps1 -Action stop -InstanceDirectory $instance
```

Skrip memerlukan instance yang sudah diprovisikan dengan nama direktori `draft-backend-test-<32 hex>`, akun terbatas, dan kredensial DPAPI. Setiap pelaksanaan menambah data sintetis pada database uji. Tidak ada fallback ke database utama.

## Batas pengujian

Belum ada pengujian browser, middleware HTTP menyeluruh, atau pemulihan offline di frontend. Persentase code coverage belum diukur karena Xdebug/PCOV tidak tersedia. Harness dapat dipakai kembali untuk regresi dan dijalankan dengan alat coverage jika tersedia.
