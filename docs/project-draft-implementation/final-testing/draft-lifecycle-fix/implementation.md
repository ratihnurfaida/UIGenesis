# Catatan implementasi

## Berkas

- `public/assets/js/dashboard.js` mengatur baseline kebutuhan, penundaan draft kosong, dialog recovery, dan nama salinan.
- `public/assets/js/draft-sync.js` memverifikasi recovery, menahan pembuatan yang belum bermakna, serta mempertahankan jurnal sumber setelah salinan berhasil.
- `tests/js/draft-sync.test.cjs` menguji perbandingan ketat dan pemeliharaan jurnal.
- `tests/browser/draft-lifecycle.cjs` dan runner browser menguji lifecycle di profil Chrome uji.
- `scripts/run-draft-browser-tests.ps1` menyediakan opsi `-Lifecycle`.

## Keamanan data

Pembandingan recovery tidak menggunakan normalisasi yang dapat menghilangkan spasi atau mengubah objek menjadi array. Data yang tidak sama tetap tersedia untuk ditinjau. Salinan memakai mekanisme pembuatan idempoten yang sudah ada. Revision dan penanganan konflik antartab tetap berlaku.

Jurnal sumber tetap disimpan secara lokal setelah salinan berhasil. Jika salinan server berubah sehingga kesetaraannya tidak dapat dibuktikan, jurnal dapat muncul kembali untuk ditinjau. Hal ini menjaga perubahan lama tetap dapat dipulihkan.

Pilihan menggunakan versi server juga mempertahankan jurnal lokal setelah konfirmasi. Pengguna dapat membukanya kembali untuk ditinjau.
