# Hasil pengujian ulang migration

| Pemeriksaan | Hasil |
| --- | --- |
| HTTP GET dan autosave PUT selama maintenance | 503 untuk keduanya |
| Worker dan scheduler Laravel | Tidak ditemukan saat pemeriksaan |
| Akun uji dan penolakan akses utama | Lulus |
| Restore backup sebelum insiden | Lulus pada dua database baru |
| Migration pada salinan pertama | Lulus |
| Kolom, indeks, FK dan constraint terhadap utama | Cocok |
| Backfill dan revision terhadap utama | Hash cocok |
| Data lama seluruh 24 tabel | Hash cocok |
| Banyak draft mandiri | Lulus |
| Draft terkait ganda ditolak | Lulus |
| Relasi lintas pemilik ditolak | Lulus |
| Revision default 1 dan pembaruan bersyarat | Lulus |
| Pembatalan draft menjaga proyek dan versi | Lulus |
| Guard rollback saat ada tautan | Menolak rollback sesuai rancangan |
| Backfill editingId dan state.projectId | Lulus |
| Referensi ganda, konflik, lintas pemilik, tipe salah, dan proyek hilang | Tidak ditautkan sesuai rancangan |
| Draft independen dan referensi kosong | Lulus |
| Payload 10 fixture backfill | Hash sebelum dan sesudah cocok |
| Catatan migration utama | Tetap tidak tercatat |

## Catatan

Restore memproses 230 pernyataan SQL pada masing-masing salinan. Pengujian constraint menggunakan fixture sintetis dalam transaksi. Pengujian backfill memakai 10 kasus sintetis pada salinan kedua. Instance awal dengan akun kedaluwarsa tidak dipakai untuk migration.

Pengujian aplikasi menyeluruh, autosave offline, konflik antar-tab, dan perilaku backend belum dilakukan pada tahap ini. Perilaku tersebut memerlukan tahap implementasi tersendiri. Tidak ada perubahan skema utama selama R1.
