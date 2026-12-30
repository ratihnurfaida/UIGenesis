# Audit dan penyempurnaan visual UIGenesis

## Ringkasan

Tampilan aplikasi diperbarui dengan konsep Modern Minimalist SaaS — Modern Indigo & Neutral Slate. Perubahan berfokus pada warna, border, bayangan, dan visual state. Struktur halaman dan navigasi dipertahankan. Logo asli tetap digunakan.

Sebelumnya, tampilan yang dirender menggunakan banyak permukaan burgundy, gradasi, dan bayangan berwarna. Warna tombol serta teks pada beberapa komponen juga berpotensi sulit dibedakan. Setelah perubahan, permukaan putih dan slate mendominasi, sementara indigo menandai aksi utama dan pilihan aktif.

## Design system

Token utama berada di `resources/css/app.css`.

| Token | Warna |
| --- | --- |
| Primary | #4F46E5 |
| Primary Hover | #4338CA |
| Primary Active | #3730A3 |
| Primary Soft | #EEF2FF |
| Background | #F8FAFC |
| Surface | #FFFFFF |
| Text Primary | #0F172A |
| Text Secondary / Muted | #64748B |
| Border | #E2E8F0 |
| Success | #15803D |
| Warning | #B45309 |
| Error | #DC2626 |
| Info | #2563EB |

Token tambahan memperkuat batas kontrol dan teks pada permukaan indigo muda. Gradasi dekoratif dan glow dikurangi pada tampilan aplikasi. Indigo dipakai untuk aksi utama, fokus, dan pilihan aktif. Warna semantik digunakan sesuai maknanya. Pendekatan 60-30-10 digunakan sebagai panduan visual.

## Perubahan per halaman

| Halaman | Perubahan |
| --- | --- |
| Landing | Permukaan netral, kartu dan tombol solid, ilustrasi pemasaran beraksen indigo. |
| Login dan register | Permukaan netral, tombol utama indigo, input dan fokus lebih konsisten. |
| Forgot dan reset password | Warna form dan aksi mengikuti halaman autentikasi. |
| Dashboard dan proyek | Latar slate terang, kartu putih dengan border dan bayangan ringan, menu aktif indigo muda. |
| Generator dan editor | Workspace, toolbar, panel, dan kontrol memakai warna netral dengan penanda aktif indigo. |
| Modal dan komponen pendukung | Warna permukaan, tombol, dan status diselaraskan dengan token. |

Tidak ditambahkan dark mode baru. Warna mockup, template, palet pengguna, serta kode ekspor tidak diganti menjadi indigo. Aturan tema aplikasi dipisahkan dari area hasil desain pengguna.

## Berkas yang berubah

- `resources/css/app.css` — token dan gaya visual aplikasi.
- `resources/views/home.blade.php`, `dashboard.blade.php`, `login.blade.php`, `register.blade.php`, `forgot-password.blade.php`, `reset-password.blade.php` — kelas visual dan ilustrasi pemasaran yang relevan.
- `public/assets/js/dashboard.js` — kelas visual yang dibuat JavaScript dan warna grafik dashboard.
- `public/assets/css/tailwind.css` — hasil build Tailwind CSS 4 dengan prefix `tw:`.
- `docs/ui-audit/` — laporan dan bukti render.

Perubahan lokal yang sudah ada pada `app/Http/Controllers/ProjectExportController.php` dipertahankan. Perubahan tersebut tidak dibuat dalam penyempurnaan visual ini.

## Bukti visual

Tangkapan layar memakai render Blade lokal dengan data contoh. Gambar sebelum memakai versi HEAD untuk Blade dan CSS hasil build sehingga tidak merepresentasikan seluruh perubahan lokal sebelumnya. Render dashboard menggunakan penyesuaian sementara pada fixture untuk referensi template `landing` yang tidak tersedia. Penyesuaian itu tidak masuk kode aplikasi. Font pada render dapat berbeda ketika font jaringan tidak tersedia.

| Tampilan | Sebelum | Sesudah |
| --- | --- | --- |
| Landing desktop | [Sebelum](landing-before-desktop.png) | [Sesudah](landing-after-desktop.png) |
| Dashboard desktop | [Sebelum](dashboard-before-desktop.png) | [Sesudah](dashboard-after-desktop.png) |

Render tambahan tersedia untuk [landing tablet](landing-after-tablet.png), [landing mobile](landing-after-mobile.png), [dashboard tablet](dashboard-after-tablet.png), [dashboard mobile](dashboard-after-mobile.png), [login desktop](login-after-desktop.png), [login mobile](login-after-mobile.png), [register](register-after-desktop.png), [forgot password](forgot-after-desktop.png), [reset password](reset-after-desktop.png), [proyek](projects-after-desktop.png), [pengaturan](settings-after-desktop.png), dan [generator](generator-after-desktop.png).

## Pemeriksaan kontras

Rasio dihitung dari luminans relatif sRGB sesuai rumus WCAG. Hasil berikut berlaku untuk pasangan warna yang tercantum.

| Pasangan | Rasio |
| --- | ---: |
| Text Primary / Surface | 17,85:1 |
| Text Secondary / Surface | 4,76:1 |
| Text Secondary / Background | 4,55:1 |
| Primary / Surface | 6,29:1 |
| Primary / Primary Soft | 5,62:1 |
| Surface / Primary Hover | 7,90:1 |
| Success / Surface | 5,02:1 |
| Warning / Surface | 5,02:1 |
| Error / Surface | 4,83:1 |
| Info / Surface | 5,17:1 |
| Border kontrol yang diperkuat / Surface | 3,66:1 |

Teks sekunder pada Primary Soft memiliki rasio sekitar 4,26:1. Untuk bagian yang memakai permukaan tersebut, digunakan shade teks lebih gelap. Border dekoratif tetap lebih lembut. Pemeriksaan ini belum merupakan sertifikasi WCAG menyeluruh. Kontras seluruh kombinasi dinamis, fokus keyboard, dan pembaca layar masih memerlukan pengujian lanjutan.

## Hasil pengujian

- Build `npm run build:tailwind` berhasil.
- Pemeriksaan sintaks JavaScript dashboard dan mockup berhasil.
- Pemeriksaan sintaks PHP controller ekspor dan daftar route berhasil.
- Render HTTP lokal untuk landing, login, register, dan forgot password menghasilkan status 200 melalui kernel Laravel.
- Render browser desktop, tablet, dan mobile diperiksa menggunakan data contoh. Navigasi fixture ke proyek, pengaturan, dan pilihan generator diperiksa.
- Pemeriksaan JavaScript pada palet khusus memastikan nilai warna pengguna tetap muncul dalam HTML mockup dan stylesheet aplikasi tidak disisipkan ke hasil tersebut.
- Pemeriksaan pembentukan komponen ekspor dengan contoh mockup menghasilkan JSX tanpa iframe. Unduhan ZIP dan menjalankan proyek hasil ekspor belum diuji secara menyeluruh.
- `git diff --check` berhasil.

## Kendala dan tindak lanjut

Referensi tipe default `landing` pada JavaScript dashboard tidak ditemukan dalam daftar template yang diperiksa. Kondisi ini sudah ada sebelum perubahan visual dan dapat menghambat inisialisasi dashboard. Perbaikannya memerlukan perubahan logika sehingga tidak dilakukan dalam pekerjaan ini.

Pada lebar mobile, kondisi visibilitas tombol menu dashboard yang ada juga perlu ditinjau karena dapat membatasi akses sidebar di luar generator. Pengujian autentikasi, penyimpanan proyek, API AI, dan alur ekspor langsung dengan database belum selesai. Render dan pemeriksaan kode di atas tidak menggantikan pengujian end-to-end pada instalasi aplikasi yang terhubung.
