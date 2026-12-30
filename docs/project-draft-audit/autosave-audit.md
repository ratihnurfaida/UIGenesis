# Autosave, state dan snapshot

## Pemicu dan pengiriman

dashboard.js:141–180 membentuk activeDraft berisi state, editingId, flowStep dan appBrief (nama, kategori, gaya, struktur, metode, template, halaman, fitur). Autosave dilewati bila tidak ada konten atau tahap export. Event input nama dan perubahan gaya ada di 805–806, pilihan metode 807–815, perubahan palet dan editor memanggil saveDraft di berbagai titik. Debounce 450 ms membatalkan timer sebelumnya.

Sebelum fetch, JSON disalin dan disimpan lewat Store ke localStorage dengan kunci uig_draft_<user_id>. Store menangkap kegagalan storage (app.js:66–78). PUT /user-draft membawa draft_id dan payload dengan CSRF. Antrean Promise dan Map per context (100–139) mengurutkan request dalam satu tab, lalu menyimpan ID respons. Saat gagal, data lokal ditandai local_recovery dan status tampil belum tersinkron. Tidak ditemukan retry otomatis saat online, sinkronisasi lintas tab, atau flush saat pagehide/beforeunload. Kegagalan localStorage dapat tersembunyi karena Store menelan exception.

## Identitas dan risiko

draftContext bertambah saat mulai, buka, atau lanjutkan pekerjaan. ID per context hanya hidup di memori tab. Timer tunggal dan kunci recovery tunggal tidak mengisolasi pekerjaan. Respons sukses untuk context aktif menghapus kunci recovery tanpa membandingkan revisi lokal terbaru. Queue menjaga urutan request yang sudah masuk antrean, tetapi timer, pergantian context dan request lintas tab masih dapat bertabrakan. Backend fallback ke draft terakhir dan delete lainnya memperbesar dampak.

flushDraftSave (183–190) digunakan saat simpan manual. Fungsi menangkap kegagalan di antrean dan tetap dapat melanjutkan, sehingga keberhasilan sinkronisasi tidak dijamin. Periksa juga request yang sudah berjalan saat draft dihapus atau proyek disimpan.

## Snapshot

Draft menyimpan keadaan kerja penuh sebagai JSON. Snapshot resmi di ProjectController:166–194 berisi nama, merek, logo, tipe, font, radius, mode, harmoni, warna, application, halaman aktif, HTML kustom, customPages, paletteId dan waktu. Application dapat berisi aiMockup beserta halaman HTML/CSS dan metadata. Perubahan canvas disalin oleh persistCanvasPage:2184–2218. Template dapat menyimpan markup bundle yang diedit. Aset unggahan berupa URL publik dari UserAssetController, bukan seluruh berkas dalam snapshot. Logo dapat berupa string besar.

Versi adalah baris project_versions baru setiap simpan manual, bukan setiap autosave. Query MAX(version_number)+1 dan unique pasangan ID/nomor belum menjamin dua penyimpanan serentak sama-sama berhasil. Proyek memegang metadata dan relasi terkini. Ekspor menghasilkan berkas dari snapshot terbaru atau HTML kiriman saat ini, dengan catatan ekspor terpisah bila activity endpoint dipanggil. Ekspor bukan versi tambahan.

Ukuran payload tidak diukur dari data pengguna. Batas array 40 hanya menghitung kunci tingkat atas, bukan byte. HTML, gambar inline, AI pages dan customPages dapat terduplikasi dalam draft, versi, generation_runs dan localStorage. Ukur byte pada fixture representatif sebelum menentukan batas. Autosave sendiri hanya memanggil endpoint draft, tanpa panggilan AI atau increment kuota. Generasi dan endpoint mockup-usage memiliki jalur terpisah.

## Rekomendasi

Gunakan ID draft eksplisit dan revision/ETag dengan compare-and-swap. Simpan recovery lokal per akun dan draft, termasuk revisi dan waktu. Kirim satu request per draft pada satu waktu, retry dengan backoff, tampilkan konflik tanpa menimpa, dan flush saat navigasi yang dapat dikendalikan. Jangan mengandalkan event penutupan browser sebagai jaminan. Batasi ukuran byte dan ukur pertumbuhan sebelum menerapkan deduplikasi aset atau snapshot.
