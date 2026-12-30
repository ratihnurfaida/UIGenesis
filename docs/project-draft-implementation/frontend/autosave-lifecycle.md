# Siklus autosave

## Perubahan dan identitas

Perubahan pertama membuat identitas lokal unik. Setelah debounce, POST mengirim UUID permintaan dan payload yang dicatat dalam recovery. Retry memakai UUID dan payload yang sama. Respons memberikan `draft_id` dan `revision`. Perubahan berikutnya memakai PUT dengan revision terakhir. Setiap draft memiliki antrean sendiri dan respons hanya memperbarui catatan antrean terkait.

Membuka proyek atau draft membaca state yang ada, termasuk pilihan palet dan ringkasan. Jika proyek memiliki draft perubahan, draft tersebut digunakan. Pemulihan tidak menjalankan generate AI. Respons resume dari navigasi lama diabaikan. Proyek resmi tetap pada versi terakhir yang disimpan manual.

## Offline dan retry

Recovery disimpan dengan kunci yang mencakup akun dan identitas lokal. Web Locks menghindari dua tab mengendalikan recovery yang sama. Saat koneksi kembali, antrean mencoba sinkronisasi. Recovery yang masih kotor atau memiliki operasi manual tertunda dipertahankan. Jika penyimpanan perangkat gagal, indikator memberi peringatan dan browser diberi peringatan sebelum menutup halaman.

Setelah respons PUT hilang, klien membaca draft server. Isi yang sama dianggap berhasil. Jika revision berubah dengan isi berbeda, konflik memerlukan pilihan pengguna. Kegagalan jaringan saat pemeriksaan mempertahankan recovery untuk retry.

## Konflik dan simpan manual

Konflik revision, draft proyek yang sudah ada, dan UUID permintaan yang digunakan ulang ditampilkan untuk ditinjau. Pengguna dapat memakai versi server atau menyimpan perubahan lokal sebagai draft terpisah. Draft server yang hilang juga mempertahankan salinan lokal.

Simpan manual menunggu autosave, lalu mengirim `draft_id`, `revision`, dan UUID operasi. Jika respons hilang, jurnal lokal mempertahankan permintaan yang sama untuk dikirim ulang. Keberhasilan terkonfirmasi menghapus recovery hanya jika tidak ada perubahan yang lebih baru. Pembatalan draft memakai DELETE dengan revision dan mempertahankan proyek resmi beserta riwayatnya.
