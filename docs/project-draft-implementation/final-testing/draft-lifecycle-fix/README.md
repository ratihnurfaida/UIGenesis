# Tahap 3E.2 — Penyempurnaan Lifecycle Draft

## Perubahan

- Pemilihan metode dan template menetapkan baseline kebutuhan tanpa membuat draft. Autosave dimulai setelah nama, kebutuhan, atau desain berubah secara bermakna.
- Nama yang dikosongkan sebelum permintaan pembuatan dikirim menahan pembuatan draft. Permintaan yang sudah dikirim tetap diselesaikan melalui mekanisme idempoten.
- Salinan lokal diberi akhiran `(Salinan)`. Referensi proyek asli dilepas dari salinan dan jurnal sumber dipertahankan.
- Recovery dibandingkan dengan versi server melalui pembacaan terbaru. Kesetaraan memerlukan isi JSON dan referensi proyek yang sama, termasuk tipe serta spasi. Perbedaan atau kegagalan verifikasi memerlukan peninjauan.
- Jurnal yang setara atau sudah memiliki salinan terverifikasi disembunyikan dari daftar tanpa menghapus jurnal. Jika salinan tidak dapat diverifikasi atau berubah, recovery kembali tersedia untuk ditinjau.
- Pesan konflik menjelaskan perbedaan versi tanpa mengasumsikan penyebabnya berasal dari tab lain.

## Batasan

Tidak ada perubahan skema, controller, alur editor, integrasi AI, atau data database utama. Pengujian menggunakan akun sintetis dan MySQL terisolasi. Tidak ada migration, commit, atau push.
