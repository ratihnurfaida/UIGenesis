# Tahap 3D — Integrasi Dashboard Multiple Draft

Dashboard menampilkan proyek resmi dan draft berdasarkan identitas proyek. Navigasi tetap Ringkasan, Proyek Saya, Pengaturan, dan Buat Desain.

- [Perubahan dashboard](dashboard-changes.md)
- [Hasil pengujian](test-results.md)
- [Tangkapan layar akun sintetis](screenshots/)

Pengujian dashboard dijalankan melalui `scripts/run-draft-browser-tests.ps1 -InstanceDirectory <direktori-instance-uji> -Dashboard`. Tanpa `-Dashboard`, skrip menjalankan regresi browser 3C.4. Gunakan instance MySQL terisolasi yang telah disiapkan pada tahap sebelumnya.

Maintenance mode aplikasi utama tetap aktif. Tahap 3E menunggu persetujuan pemilik.
