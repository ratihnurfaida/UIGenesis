# Hasil pengujian

## Lulus

- 14 pengujian unit JavaScript, termasuk revision, konflik antartab, retry respons hilang, offline, dan pemeliharaan jurnal.
- Browser lifecycle dengan MySQL terisolasi melalui opsi `-Lifecycle`. Pemilihan template dan nama yang segera dikosongkan tidak membuat draft server. Nama yang diisi membuat satu draft.
- Recovery identik tidak menambah kartu konflik. Recovery berbeda tetap tersedia untuk ditinjau, termasuk setelah memilih versi server. Salinan memiliki nama baru, jurnal sumber tetap tersimpan, dan refresh tidak menampilkan kartu recovery duplikat untuk salinan yang terverifikasi.
- Regresi browser tahap akhir mencakup dashboard, login/logout, CSRF, empat format ekspor, tujuh ukuran layar, dan pemulihan setelah Chrome ditutup.
- Tidak ada panggilan AI berbayar dalam pengujian.

Regresi browser awal gagal karena ekspektasi lama memeriksa semua konflik lokal sekaligus. Pemeriksaan dibatasi ke draft yang diuji dan jenis pesan recovery diperbarui. Pengulangan regresi lulus.

## Cara menjalankan

Jalankan `node --test tests/js/draft-sync.test.cjs` dan gunakan `scripts/run-draft-browser-tests.ps1 -InstanceDirectory <direktori-uji-terisolasi> -Lifecycle` untuk pengujian browser khusus. Runner menolak koneksi yang tidak sesuai dengan identitas database uji.
