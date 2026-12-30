# Arsitektur saat ini

## Sumber data

DashboardController:12–67 memuat proyek completed milik akun, mengambil snapshot versi bernomor terbesar, dan memuat maksimal satu user_drafts. Proyek berstatus flow lain dapat tercipta melalui DraftProjectManager:20–55 ketika alur AI memerlukan ID. Struktur relasional memuat pilihan halaman, fitur, dan palet. Isi desain lengkap ada di JSON project_versions.snapshot serta user_drafts.payload selama bekerja.

Identitas akun berasal dari sesi uig_user_id. EnsureSessionUser:12–22 memeriksa keberadaan dan verifikasi email. Route web memakai grup auth.session di routes/web.php:38–52 dan middleware web Laravel untuk CSRF. ID proyek berbentuk PRJ-… dari ReadableCode:17–31 yang mengunci baris id_sequences dalam transaksi. ID draft tetap integer.

## Jalur backend

Semua endpoint di bawah berada dalam grup sesi. Validasi yang disebut merupakan validasi aplikasi, dan constraint aktual belum dikonfirmasi.

| Endpoint dan bukti | Input, proses, query dan hasil |
| --- | --- |
| PUT /user-draft · UserDraftController:21–53 | draft_id integer opsional, payload array maksimal 40 elemen tingkat atas. Cari berdasarkan akun dan ID, fallback ke terbaru akun, update payload atau insert. Hapus draft akun lainnya. JSON ok dan draft_id. Tidak ada transaksi atau revisi. |
| DELETE /user-draft/{draft} · controller:11–19 | ID numerik dari route, delete dengan user_id sesi. JSON ok boolean. Tidak menghapus proyek. |
| POST /projects · ProjectController:20–28 | Payload desain tervalidasi di 69–109, draft_id dan project_id opsional. persist membuat proyek atau memperbarui ID milik akun. JSON project, 201. |
| PUT /projects/{project} · controller:30–36 | Validasi yang sama, ID PRJ dari route, persist dengan pemeriksaan pemilik di 154–158. JSON project. |
| DELETE /projects/{project} dan DELETE /projects · controller:38–49 | Delete berdasarkan user_id dan, untuk satu proyek, ID. Satu proyek yang tidak ditemukan menghasilkan 404. Efek FK bergantung skema aktual. |
| POST /projects/import-legacy · controller:51–67, 311–330 | Array maksimal 100, skip nama yang sama untuk akun, normalisasi lalu persist per proyek. Kegagalan dicatat dan proses berlanjut. JSON daftar berhasil. |
| GET /dashboard · DashboardController:12–76 | Join versi terbaru dan kategori, filter completed dan user_id, draft terbaru saja. Menghasilkan view dengan JSON proyek, draft, statistik dan kuota. |
| POST /ai/palette dan /ai/mockup · AiPaletteController:21–51,111–168; AiMockupController:29–54,57–109 | Validasi brief, sesi dan kuota sesuai jalur. DraftProjectManager::ensure membuat/memperbarui project berstatus palette jika belum completed. Catatan generation_runs memuat permintaan dan hasil. Mockup mengalirkan respons. Tidak dipanggil saat audit. |
| POST /mockup-usage · MockupUsageController:13–42 | Increment kuota bersyarat pada users; terpisah dari autosave. JSON pemakaian atau 429. |
| GET/POST /projects/{project}/export/{framework} · ProjectExportController:12–35 | Periksa pemilik dan completed, baca versi terbaru. POST menerima exportHtml maksimal 6 juta karakter. Menghasilkan unduhan sesuai format. |
| POST /activity · ActivityController:12–46 | Validasi jenis, verifikasi kepemilikan ID proyek atau jadikan null, insert activity_logs; dapat mencatat exports untuk html/json. |
| POST /user-assets/images · UserAssetController:11–28 | Validasi file JPG/PNG/WebP maksimal 4096 KB, pindahkan ke direktori publik per akun dengan UUID. JSON URL. |

ProjectController:111–209 memeriksa kelengkapan AI, mengelola lookup, transaksi proyek, sinkronisasi relasi, snapshot versi, log, lalu menghapus draft yang ID dan pemiliknya cocok. Lookup font/kategori sebelum transaksi utama dapat menulis data referensi walau transaksi berikutnya gagal. Tidak ada endpoint pemulihan versi khusus pada routes/web.php. Membuka proyek dari snapshot terbaru melalui frontend.

## Ketergantungan

DraftProjectManager mengunci proyek ketika ID diberikan, memeriksa pemilik dan mengembalikan ID tanpa perubahan jika completed. Saat ID kosong ia membuat proyek baru dalam transaksi. ProjectController mengelola versi dan relasi, bukan controller draft. ReadableCode memakai sequence terpusat untuk ID string. Semua jalur perlu mempertahankan pemisahan draft dan versi agar pekerjaan belum dikonfirmasi tidak menjadi versi resmi.

## Integrasi dashboard

dashboard.js:2632–2671 memilih metode dari metadata proyek, state draft atau appBrief, lalu penanda templateReady/aiMockup, dan akhirnya unknown. Draft digabung melalui editingId atau state.projectId. Map menyimpan hanya satu draft per proyek, sehingga beberapa draft terkait dapat tersembunyi. Draft tanpa ID yang cocok muncul mandiri. Status mengikuti keberadaan draft. Daftar disortir berdasarkan waktu perubahan.

Ringkasan membatasi empat kartu (2735–2738). Proyek Saya menerapkan pencarian, filter status/metode dan pengurutan di 2838–2869. Buka memakai loadProject (2583–2598), Lanjutkan memakai resumeWorkspaceDraft (2746–2773), dan keduanya memicu autosave. Peringatan canReplaceWorkspaceDraft (2872–2877) didasarkan pada draft yang dimuat di memori dan tidak melindungi data di server. Jumlah kartu gabungan berbeda dari jumlah seluruh baris projects karena proyek non-completed tidak dimuat sebagai proyek tersimpan.

Store menggunakan localStorage (app.js:66–78). Projects menyimpan daftar di memori dari JSON Blade dan memperbaruinya setelah respons server (app.js:81–94). Tidak ditemukan penggunaan sessionStorage untuk draft di jalur ini. Untuk implementasi berikutnya, dashboard perlu memuat semua draft, mempertahankan ID masing-masing dan menghindari penggabungan yang menyembunyikan working copy.
