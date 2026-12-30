# Penyempurnaan dashboard UIGenesis

## 1. Ringkasan perubahan

Dashboard kini berfokus pada pekerjaan desain. Sidebar menyediakan **Buat Desain** dengan pilihan Template dan AI. Ringkasan menampilkan sapaan pengguna, dua pilihan pembuatan desain, maksimal empat proyek terbaru, dan inspirasi palet. Kartu statistik dan grafik kategori tidak ditampilkan. Pencatatan statistik tetap berjalan.

Proyek Saya menyatukan tampilan draft dan proyek tersimpan. Pencarian, status, metode, dan pengurutan dapat dipakai bersamaan. Kartu menyediakan pratinjau, status, metode, waktu perubahan, dan menu tindakan.

## 2. Sebelum dan sesudah

Sebelum perubahan terlihat pada [Ringkasan](overview-before-1440.png) dan [Proyek Saya](projects-before-1440.png). Keduanya berasal dari dokumentasi tahap kedua dengan akun uji.

Sesudah perubahan menggunakan fixture SQLite dengan akun uji. Nama dan jumlah proyek berbeda dari screenshot sebelumnya. Tidak ada screenshot data pengguna asli.

| Tampilan | Screenshot |
| --- | --- |
| Ringkasan desktop | [1440](overview-1440.png) |
| Ringkasan tablet dan mobile | [768](overview-768.png), [390](overview-390.png) |
| Proyek Saya | [1440](projects-1440.png), [768](projects-768.png), [390](projects-390.png) |
| Pengguna baru | [Empty state](overview-empty-1440.png) |
| Filter metode dan status | [AI dan Tersimpan](projects-filter-ai-saved.png) |

## 3. File implementasi

| File | Alasan |
| --- | --- |
| `resources/views/dashboard.blade.php` | Sidebar dan penyertaan bagian dashboard. |
| `resources/views/partials/workspace-overview.blade.php` | Struktur Ringkasan. |
| `resources/views/partials/workspace-projects.blade.php` | Struktur pencarian, filter, dan daftar proyek. |
| `resources/views/partials/workspace-method-dialog.blade.php` | Dialog pilihan metode. |
| `public/assets/js/dashboard.js` | Penggabungan tampilan, tindakan kartu, filter, pengurutan, dan navigasi metode. |
| `app/Http/Controllers/DashboardController.php` | Membaca waktu pembuatan draft yang sudah tersedia untuk pengurutan. |
| `resources/css/app.css` dan `public/assets/css/tailwind.css` | Gaya terbatas pada komponen workspace dan hasil build. |
| `docs/dashboard-refinement/` | Laporan, screenshot, hasil uji, dan fixture pengujian. |

## 4. Integrasi draft

Draft dihubungkan dengan proyek tersimpan melalui `editingId` atau `state.projectId` yang cocok dengan ID proyek milik pengguna. Pekerjaan terkait tampil sebagai satu kartu berstatus Draft. Proyek tersimpan tetap tersimpan dengan riwayat versinya. Menghapus draft memakai endpoint draft yang sudah ada.

Controller autosave saat ini mempertahankan satu draft aktif per akun dan dapat mengganti draft ketika pekerjaan baru dimulai. Dashboard memberi peringatan sebelum membuka pekerjaan lain yang dapat mengganti draft. Membuka Ringkasan atau Proyek Saya tidak membuat draft. Penyimpanan, autosave, dan struktur database tetap dipertahankan.

Pemulihan lokal tanpa ID proyek yang cocok tidak digabung berdasarkan nama. Perubahan arsitektur untuk mendukung banyak draft aktif memerlukan persetujuan tersendiri.

## 5. Identifikasi metode

Metode dibaca dari `application.generationMode` pada snapshot proyek atau draft, kemudian `appBrief.generationMode`. Penanda `templateReady` dan data `aiMockup` yang sudah tersimpan dipakai sebagai bukti tambahan ketika metode eksplisit tidak tersedia. Jika bukti tidak tersedia, kartu menampilkan **Metode tidak diketahui**. Nama, kategori, dan warna tidak digunakan untuk menebak metode.

## 6. Pengujian aktual

Pengujian menggunakan Edge headless, server PHP lokal, akun fixture, dan SQLite sementara. Permintaan jaringan eksternal dan endpoint AI diblokir. Hasil terperinci tersedia di [test-results.json](test-results.json).

| Pemeriksaan | Cakupan |
| --- | --- |
| Navigasi | Sidebar, dialog metode, akses Template dan AI melalui generator yang ada. |
| Proyek | Draft terkait, proyek tersimpan, metode lama, pencarian, filter gabungan, pengurutan nama, buka dan hapus proyek uji. |
| Regresi terbatas | Membuka draft pada tahap editor, menyimpan perubahan ke proyek terkait, membuka proyek, serta menghasilkan ZIP HTML dari kartu. |
| Responsivitas | Ringkasan dan Proyek Saya pada 1440, 1280, 1024, 768, 390, 375, dan 320 piksel. Pemeriksaan lebar dokumen dan drawer pada ukuran kecil. |
| Build | `npm run build:tailwind`, `node --check public/assets/js/dashboard.js`, dan pemeriksaan sintaks PHP berhasil. |

Skrip pengujian berada di `testing/`. Jalankan hanya dengan direktori sementara baru melalui variabel `UIGENESIS_FIXTURE_DIR`. Buat fixture dengan `php docs/dashboard-refinement/testing/seed.php <direktori-baru>`, lalu jalankan `node docs/dashboard-refinement/testing/check.mjs`. Browser bawaan memakai lokasi Edge Windows. Lokasi lain dapat diberikan melalui `EDGE_PATH`.

## 7. Kendala dan batas pengujian

Pratinjau memakai snapshot atau aset template lokal. Jika pratinjau yang aman tidak tersedia, kartu menampilkan placeholder. HTML pengguna ditempatkan dalam iframe tersandbox. Hanya aset template bawaan yang memperoleh izin skrip untuk menampilkan bundel lokal.

Pemeriksaan aksesibilitas mencakup label kontrol, fokus terlihat, dialog native, serta token warna yang sudah digunakan. Audit pembaca layar dan sertifikasi WCAG 2.2 AA menyeluruh belum dilakukan. Pengujian editor mencakup pembukaan tahap editor, sementara drag-and-drop belum diuji menyeluruh. Ekspor yang diuji adalah HTML ZIP.

## 8. Pekerjaan yang memerlukan persetujuan

Dukungan beberapa draft aktif per akun memerlukan perubahan mekanisme penyimpanan. Penambahan metadata metode untuk proyek lama yang tidak memiliki bukti juga memerlukan keputusan tersendiri. Keduanya belum dilakukan.

## 9. Verifikasi lingkup

Perubahan lokal sebelumnya dipertahankan. Perubahan tahap ini terbatas pada sidebar, Ringkasan, Proyek Saya, pembacaan waktu draft, komponen terkait, dan dokumentasi pengujian. Design system global, autentikasi, generator, editor, penyimpanan, ekspor, kuota, serta integrasi AI tidak diubah pada tahap ini. Tidak ada migrasi, panggilan API AI berbayar, commit, atau push.
