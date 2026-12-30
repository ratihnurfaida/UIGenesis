# Kesiapan aplikasi utama

## Pemeriksaan read-only

Skema utama dibandingkan dengan referensi R2 yang dibuka dalam mode super-read-only. Hasil berikut cocok.

| Pemeriksaan | Hasil |
|---|---|
| Tabel, kolom, indeks, constraint, FK | 24 tabel, 169 kolom, 71 entri indeks, 66 constraint, 29 entri FK |
| Hash data lama | Cocok pada 24 tabel |
| Tautan dan revision | Cocok dengan referensi; 2 draft tertaut |
| Data | 9 draft, 36 proyek, 22 versi |
| Migration | 32 catatan, batch tertinggi 13, target satu kali, catatan lama tetap satu kali |
| Integritas | 0 revision invalid, 0 tautan lintas pemilik, 0 tautan ganda, 0 versi yatim |
| Sesi dan transaksi lain | 0 sesi klien lain dan 0 transaksi InnoDB lain saat pemeriksaan, visibilitas PROCESS tersedia |
| Event skema | 0 saat pemeriksaan |

Fingerprint data membandingkan data lama dengan referensi R2. Kolom tautan dan revision diperiksa terpisah. Catatan migration target yang ditambahkan pada R3 diperiksa secara terpisah. Pemeriksaan sesi merupakan pengamatan sesaat.

## Backup dan pemulihan

Backup terenkripsi R2 berhasil didekripsi dalam memori dan SHA-256 serta ukuran cocok dengan manifest. Restore terisolasi telah diverifikasi pada R2. Tahap ini tidak melakukan restore baru ke database utama dan tidak membuat backup baru. Backup lama dan instance uji dipertahankan. Prosedur pemulihan tetap mengacu pada dokumentasi recovery R2.

## Rekomendasi

Secara teknis hasil Multiple Draft dan pemeriksaan integritas mendukung persiapan pembukaan kembali. Maintenance tetap aktif tanpa bypass. Sebelum membuka, pemilik perlu menyetujui pembukaan, memastikan tidak ada penulis eksternal yang kembali aktif, dan meninjau kebutuhan backup terbaru serta pengujian aksesibilitas dan build ekspor yang belum dilakukan. Jangan membuka otomatis berdasarkan pemeriksaan sesi sesaat.

Tidak ada perubahan skema, migration, rollback, operasi tulis pada database utama, panggilan AI berbayar, commit, atau push.
