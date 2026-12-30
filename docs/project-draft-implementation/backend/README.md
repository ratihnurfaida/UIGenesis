# Tahap 3C.3 — Backend Multiple Draft

Backend mendukung banyak draft per akun, satu draft perubahan per proyek, revision per draft, dan penyimpanan resmi transaksional. Struktur database hasil rekonsiliasi 3C.2 digunakan tanpa migration baru atau perubahan database utama.

## Dokumen

- [Kontrak API](api-contract.md)
- [Perubahan backend](backend-changes.md)
- [Hasil pengujian](test-results.md)

## Batas tahap

Maintenance mode tetap aktif. Frontend lama belum mengirim identitas, revision, dan request ID sesuai kontrak baru. Integrasi UI, antrean autosave, pemulihan offline, dan penanganan konflik di sisi klien menjadi pekerjaan 3C.4. Jangan membuka aplikasi untuk pengguna sebelum integrasi dan pengujian tahap itu selesai.

Integrasi AI, kuota, autentikasi, ekspor, tampilan, dan struktur database tidak diubah. Tidak ada commit atau push.
