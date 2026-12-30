# Finalisasi rilis UIGenesis

## Logo

Unggahan disimpan sebagai URL aset pengguna. Renderer template sebelumnya hanya menerima data base64, sedangkan renderer AI memakai identitas merek dari HTML hasil generate. Kini logo unggahan diterapkan secara lokal pada identitas merek yang dikenali. Jika logo kosong, tampilan bawaan tetap digunakan. Tidak ada panggilan AI tambahan.

Logo tetap disimpan dalam state draft dan snapshot proyek yang sudah ada. Proyek lama yang masih memiliki URL dan berkas logo dapat ditampilkan kembali tanpa generate ulang. Aset milik pengguna disalin ke ZIP. Template berbasis bundle juga menerima logo pada halaman bundle hasil ekspor.

Logo memakai batas ukuran dan object-fit contain agar rasio serta transparansi tetap terjaga. Pada HTML AI dengan identitas merek yang tidak dikenali, logo ditempatkan pada header atau awal konten. Periksa posisi pada desain lama yang memiliki struktur khusus.

## Laravel

Kompiler Blade mempertahankan aturan CSS @container dalam pengujian. Peringatan pada CSS inline dapat berasal dari parser editor. Ekspor memindahkan blok CSS yang aman ke public/assets/uigenesis-preview.css dan memasangnya melalui asset() pada Blade. Aturan dengan URL relatif, import, atau ekspresi Blade tetap inline agar konteksnya tidak berubah.

Paket tetap merupakan integrasi untuk proyek Laravel yang sudah ada. Salin view dan aset public/assets, gabungkan route, lalu buka /uigenesis. Petunjuk juga tersedia di README.txt dalam ZIP.

## Pengujian

| Pemeriksaan | Hasil |
|---|---|
| Regresi fixture Chrome | 28/28 PASS |
| Logo AI satu dan beberapa halaman | PASS, gambar didekode dan navigasi dipertahankan |
| Logo template dan fallback | PASS pada fixture renderer |
| Salinan proyek pengguna | PASS, logo terdekode pada tiga halaman setelah muat ulang |
| Penyimpanan salinan | PASS, snapshot proyek dan draft dibaca kembali pada MySQL terisolasi |
| ZIP empat format | PASS, isi aset logo identik dengan berkas sumber |
| Runtime HTML dan Laravel | PASS di Chrome untuk navigasi dan logo; Blade dikompilasi dan CSS container dipisahkan |
| Build dan runtime React | PASS, Chrome desktop dan mobile, navigasi serta logo |
| Build dan runtime Next.js | PASS, Chrome desktop dan mobile, navigasi serta logo; terdapat peringatan CSS dan root workspace |
| API dan pembayaran nyata | NOT TESTED sesuai batasan |

Screenshot menggunakan logo sintetis, tanpa data proyek pengguna. Pemeriksaan salinan proyek memakai data sementara yang dibersihkan setelah pengujian.

![Logo multipage](screenshots/logo-multi.png)

![Logo single page](screenshots/logo-single.png)

## Batasan

Database utama dan .env tidak diubah. Tidak ada commit, push, atau panggilan AI berbayar. Pengujian framework menggunakan hasil ekspor di direktori sementara.

## Verifikasi lanjutan

- Suite PHPUnit dengan Xdebug selesai dengan 330 tests, 1.165 assertions, tanpa failure, error, atau skipped. Line coverage 78,94% (3.399/4.306), method 59,25% (157/265), class 28,57% (16/56). Laporan tersedia di `coverage/final-release/index.html`.
- Baseline 327 tests dan 1.136 assertions memiliki line 79,01%, method 58,33%, dan class 28,57%. Line turun 0,07 poin persentase karena jumlah baris terukur bertambah dari 4.268 menjadi 4.306. Target 80% belum tercapai.
- Regresi editor Laravel pada browser dan MySQL terisolasi lulus untuk hero, produk, harga, pratinjau beberapa elemen, batal, terapkan, undo/redo, autosave, dan buka ulang. Kegagalan serta interupsi regenerasi mempertahankan desain sebelumnya. Penyebab pasti timeout awal belum terbukti. Pengujian ulang dijalankan terpisah dari coverage.
- Regresi prototype Chrome dan MySQL terisolasi lulus untuk Template dan AI, navigasi, modal, menu, FAQ, tab, formulir simulasi, perangkat, penyimpanan, pembukaan ulang, dan pembatasan ekspor.
- Seluruh pengujian JavaScript di `tests/js` lulus, 29 tests tanpa kegagalan atau skipped.
- Salinan proyek dengan logo unggahan diuji tanpa generate ulang. Logo terdekode setelah muat ulang, tersimpan dan terbaca kembali melalui controller proyek serta draft, dan berkasnya identik dalam keempat ZIP. HTML dan Laravel diuji di Chrome. Untuk browser salinan Laravel, URL `asset()` diganti dengan rute peladen uji setelah kompilasi Blade diperiksa.
- Dependensi React dan Next.js berhasil dipasang pada ekstrak sementara. Build produksi keduanya berhasil. Chrome menguji navigasi dan dekode logo pada lebar 1.440 dan 390 piksel. Next.js memberi peringatan kompatibilitas nilai CSS `start`/`end` dari Autoprefixer dan deteksi root workspace karena ekstrak berada di dalam repo. Build tetap berhasil.
