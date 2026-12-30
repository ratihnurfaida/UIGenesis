# Lifecycle proyek dan draft

Seluruh skenario berikut merupakan penelusuran kode. Efek database dan interaksi lintas tab belum diuji secara langsung pada database aktual.

~~~mermaid
flowchart TD
  A[Pilih Template atau AI] --> B[State browser dan autosave]
  A --> C[AI palet atau mockup dapat membuat projects flow palette]
  C --> B
  B --> D[PUT user-draft]
  D --> E[Update ID cocok atau fallback draft terbaru]
  E --> F[Hapus draft lain milik akun]
  E --> G[Lanjutkan dari payload]
  G --> B
  B --> H[Simpan manual]
  H --> I[Transaksi projects completed dan relasi]
  I --> J[Insert project_versions]
  J --> K[Hapus draft dengan ID dan pemilik]
~~~

| Skenario | Perilaku dari kode dan risiko |
| --- | --- |
| A · Template | Pemilihan template mengisi state, mengosongkan editingId dan memanggil saveDraft (dashboard.js:891–918). Draft ditulis setelah debounce. ID projects baru dibuat saat simpan manual, kecuali jalur AI palet turut membuat proyek. |
| B · AI | Brief dan state tersimpan sebagai draft; AI palet/mockup dapat membuat projects flow palette melalui ensure, lalu projectId dikembalikan. Mockup memeriksa kuota dan streaming (AiMockupController:57–115). Hasil dimasukkan ke state dan draft. Kegagalan bisa meninggalkan proyek flow non-completed. |
| C · Edit belum simpan | persistCanvasPage (dashboard.js:2184–2218) menyalin HTML ke aiMockup, customPages atau customHtml lalu autosave. Versi resmi belum ditulis oleh autosave. |
| D · Keluar editor | Navigasi dashboard mengubah view; pemanggilan autosave bergantung event sebelumnya. Tidak ditemukan flush khusus beforeunload/pagehide pada dashboard.js. Refresh sebelum request selesai bergantung salinan lokal. |
| E · Lanjutkan | resumeWorkspaceDraft (2746–2773) memulihkan state, editingId dan draft_id lalu kembali ke generator. Backend dashboard hanya mengirim draft terbaru. Belum ada generate ulang untuk pemulihan ini. |
| F · Simpan | submit saveForm (2523–2569) menunggu flush, POST atau PUT proyek, mengirim draft_id dan state. Transaksi menulis snapshot versi dan menghapus draft ID milik akun. Pengecekan kelengkapan AI di ProjectController:119–125. |
| G · Buka proyek tersimpan | loadProject (2583–2598) mengisi state dari proyek, menetapkan editingId dan segera saveDraft. Simpan manual menambah versi. Autosave memakai draft ID baru/null dan berisiko memilih draft akun lain. |
| H · Proyek baru | startNewDesign (2601–2618) mereset state dan ID draft. PUT tanpa ID memilih draft terbaru, lalu menghapus lainnya. Peringatan UI (2872–2877) tidak menjamin isolasi server. |
| I · Hapus | DELETE draft memakai ID dan akun; DELETE proyek memakai ID dan akun. FK menentukan efek terkait. Draft tidak memiliki FK proyek setelah migrasi 10 Desember, sehingga referensi di JSON dapat tertinggal. Aset publik tidak dibersihkan oleh controller proyek. |
| J · Dua tab | Antrean hanya per halaman browser. Kedua tab dapat mengirim ID yang sama, atau ID kosong yang memilih draft terakhir. Tidak ada revisi atau lock untuk draft. Urutan kedatangan dapat menimpa perubahan tab lain. |

Untuk target baru, setiap pekerjaan harus mendapat ID draft sendiri saat dibuat, selalu mengirim ID dan revisi yang sama saat autosave, serta menyimpan versi resmi hanya saat konfirmasi.
