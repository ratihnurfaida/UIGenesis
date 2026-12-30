# Hasil pengujian Tahap 3E.1

## Lulus

| Pengujian | Hasil |
| --- | --- |
| Unit JavaScript | 12 dari 12 lulus |
| Backend MySQL terisolasi | Lulus, termasuk revision paralel, replay, akses lintas akun, dan penyimpanan proyek |
| Chrome dengan PHP dan MySQL terisolasi | Lulus |
| Buka ulang Template dan edit teks berulang | Lulus, termasuk respons PUT yang sengaja dihilangkan |
| Retry PUT | ID yang sama digunakan kembali dan revision tidak naik dua kali |
| Recovery lama setara dan berbeda | Lulus, data lokal lama tetap tersedia dan data server yang berbeda tidak ditimpa |
| Offline, sinkronisasi, konflik antartab | Lulus |
| Simpan manual, respons hilang, ekspor dan pembatalan | Lulus |
| Penyimpanan lokal gagal dan sesi kedaluwarsa | Lulus |

## Cara menjalankan

```powershell
node --test tests/js/draft-sync.test.cjs
./scripts/run-multiple-draft-tests.ps1 -InstanceDirectory <direktori-instance-uji>
./scripts/run-draft-browser-tests.ps1 -InstanceDirectory <direktori-instance-uji>
```

Pengujian backend dijalankan saat instance MySQL uji aktif. Skrip browser
memulai dan menghentikan instance uji. Pengaman memverifikasi koneksi dan
penolakan akses ke database utama sebelum query uji. Pengujian memakai akun
sintetis dan tidak memanggil API AI berbayar.

Tidak dijalankan migration, commit, atau push. Pengujian tidak menggunakan
database utama atau recovery browser pengguna.
