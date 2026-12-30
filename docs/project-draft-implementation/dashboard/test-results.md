# Hasil pengujian Tahap 3D

## Lulus

- Delapan pengujian unit `draft-sync` lulus.
- Regresi backend MySQL terisolasi lulus untuk banyak draft, revision bersamaan, kepemilikan, penyimpanan manual, versi, pembatalan, dan proyek AI non-completed.
- Regresi browser 3C.4 lulus untuk draft independen, konflik antartab, offline dan pemulihan setelah reload, kegagalan penyimpanan lokal, sesi berakhir, akses lintas akun, template, preview AI sintetis, simpan manual, pembatalan perubahan, dan ekspor ZIP HTML.
- Pengujian dashboard lulus untuk tiga status, pengelompokan kartu, maksimal empat kartu Ringkasan, pencarian, filter metode dan status, pengurutan, konfirmasi, Escape, penolakan pembatalan dengan revision lama, serta penghapusan draft independen.
- Lebar 1440, 1280, 1024, 768, 390, 375, dan 320 piksel diperiksa tanpa overflow horizontal pada halaman Proyek Saya.
- Pemeriksaan sintaks JavaScript dan PHP lulus. Kuota akun uji tetap nol dan tidak ada permintaan AI.

## Kendala dan batas

Percobaan awal gagal karena fixture memakai ulang variabel payload untuk akun berbeda. Fixture diperbaiki. Regresi berikutnya menemukan dialog pembatalan yang bergantung pada event penutupan tertunda pada tab latar. Penanganan konfirmasi kini menyelesaikan keputusan langsung saat tombol ditekan. Regresi kemudian lulus.

Pengujian memakai Chrome headless, akun sintetis, PHP dan MySQL terisolasi. Identitas koneksi serta penolakan akses database utama diperiksa oleh harness. Server uji dihentikan setelah pengujian. Tidak ada panggilan AI berbayar. Kualitas hasil dan latensi AI langsung belum diuji. Pengujian visual dilakukan melalui screenshot dan pemeriksaan overflow, tanpa audit pembaca layar menyeluruh.

Screenshot berada di `screenshots/`. Maintenance mode utama tetap aktif. Tidak dijalankan migration, rollback, commit, atau push pada tahap ini.
