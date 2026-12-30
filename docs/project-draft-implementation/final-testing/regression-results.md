# Regresi

## Backend dan JavaScript

- `scripts/run-multiple-draft-tests.ps1` lulus pada instance terisolasi.
- `node --experimental-test-coverage --test "--test-coverage-include=**/draft-sync.js" tests/js/draft-sync.test.cjs` menghasilkan 8/8 lulus.
- Sintaks controller Multiple Draft, Project, Dashboard, Export, dan JavaScript dashboard/sync valid.

## Browser

Regresi penuh melalui `scripts/run-draft-browser-tests.ps1` lulus. Uji `-Final` juga lulus untuk dashboard, autentikasi, CSRF, ekspor, dan pemulihan setelah proses Chrome ditutup.

Ekspor HTML memuat index.html. React memuat komponen JSX dan CSS, Next.js memuat page/layout dan CSS, Laravel memuat route dan Blade. Isi komponen React dan Next.js pada fixture diperiksa tanpa iframe. Build npm dan eksekusi aplikasi hasil ekspor belum diuji.

Fokus awal dan Tab pada dialog pembatalan, Escape, serta pengembalian fokus setelah drawer mobile ditutup telah diuji. Tidak ada overflow horizontal pada tujuh ukuran layar dashboard yang diuji. Pengujian visual meliputi screenshot desktop dan mobile. Pemeriksaan pembaca layar serta seluruh urutan Tab/fokus belum dilakukan secara menyeluruh.

Seluruh pengujian menggunakan database terisolasi. Harness memverifikasi identitas koneksi dan menolak akses ke database utama. Server uji dihentikan setelah pengujian.
