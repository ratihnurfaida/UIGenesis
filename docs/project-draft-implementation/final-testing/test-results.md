# Hasil pengujian akhir

## Hasil

- Backend MySQL terisolasi lulus untuk draft independen, revision, kepemilikan, ID invalid, retry, penyimpanan proyek, rollback transaksi uji, riwayat versi, pembatalan, dan proyek AI non-completed.
- Delapan unit JavaScript lulus. Kasus mencakup respons tertunda atau hilang, konflik antartab, pemulihan offline, kegagalan penyimpanan lokal, dan draft server yang hilang.
- Regresi browser lengkap lulus untuk pembuatan dan kelanjutan draft, editor Template, fixture AI, pemilihan palet, ringkasan, penyimpanan manual, retry, pembatalan, akses lintas akun, sesi berakhir, dan kegagalan penyimpanan lokal.
- Browser final lulus untuk autentikasi nyata pada akun uji, logout, penolakan CSRF, empat format ZIP, status dan deduplikasi kartu, filter, pembatalan dengan revision lama, penghapusan draft independen, serta tujuh lebar layar.
- Chrome ditutup dan dijalankan ulang menggunakan profil uji yang sama. Draft dengan perubahan offline berhasil dipulihkan. Tidak ada permintaan AI selama pengujian.
- Pemeriksaan sintaks PHP dan JavaScript serta git diff --check lulus.

## Perbaikan dan kendala

Perbaikan meliputi fallback thumbnail, indikator pemuatan, penyelarasan tindakan kartu, subtitle, dan penghapusan panah sidebar yang redundan. CSS sumber dan aset yang dilayani diperbarui bersama.

Percobaan login pertama gagal dengan 419 karena middleware proteksi membatalkan sesi lama setelah akses tanpa login. Harness mengambil sesi login baru dan pengujian berikutnya lulus. Pemeriksaan koneksi utama pertama dari sandbox gagal dengan kode 2002 karena akses soket dibatasi. Pemeriksaan read-only melalui akses lokal kemudian berhasil.

Screenshot berada di folder screenshots dan memakai data sintetis. Hasil ekspor diperiksa sebagai ZIP dan struktur berkas, tanpa menjalankan build framework. Pengujian AI langsung dan audit aksesibilitas menyeluruh belum dilakukan.
