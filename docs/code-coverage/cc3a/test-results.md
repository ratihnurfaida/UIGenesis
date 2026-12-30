# Skenario dan hasil

Hasil akhir PHPUnit dan Xdebug menunjukkan **53 test, 174 assertion, seluruhnya lulus**. Tiga test manual dipertahankan. Data provider dihitung sebagai test terpisah. Nama lengkap setiap kasus tercatat di [testdox.txt](testdox.txt).

| Area | Input atau kondisi | Hasil yang diharapkan | Hasil aktual |
| --- | --- | --- | --- |
| Fingerprint | Urutan properti berbeda, isi sama | Hash sama | Lulus |
| Fingerprint | Urutan list atau isi berubah | Hash berbeda | Lulus |
| Fingerprint | Objek kosong vs list kosong, Unicode, NAN | Tipe dibedakan, Unicode konsisten, NAN memicu JsonException | Lulus |
| Referensi proyek | Kosong, eksplisit, dari state, cocok | Null atau ID yang sama | Lulus |
| Draft | Proyek null dan revision cocok | Tidak mencari proyek dan revision tetap | Lulus |
| Format draft | JSON dengan objek kosong, list dan metadata | Tipe dan metadata terjaga | Lulus |
| Format draft | JSON rusak | JsonException | Lulus |
| ID terbaca | Nama tabel tidak didukung | InvalidArgumentException sebelum akses DB | Lulus |
| Blueprint | Katalog dan sepuluh nama halaman | ID konsisten dan layout utama sesuai | Lulus |
| Blueprint | Halaman berulang, seed negatif, daftar kosong | Hasil deterministik, layout berbeda jika tersedia, hasil kosong | Lulus |
| Blueprint | Fitur Product, Cart, Checkout dan halaman lain | Fitur cocok diprioritaskan, sisanya dirotasi | Lulus |
| Blueprint | Elemen wajib hilang atau lengkap | Alasan penolakan atau penerimaan | Lulus |
| Blueprint | Struktur sama, teks dan atribut berubah | Duplikasi struktur terdeteksi; skeleton mengabaikan teks dan dibatasi 120 tag | Lulus |
| Respons Workers AI | Objek langsung, nested, JSON, chat, blok kode, prosa | Objek dengan key yang diminta | Lulus |
| Respons Workers AI | JSON rusak, kosong, key hilang, kandidat berikut valid | Null atau kandidat valid berikutnya | Lulus |
| Respons Workers AI | Hasil langsung dan key bernilai null | Prioritas hasil langsung dan keberadaan key dihormati | Lulus |
| Ekspor | HTML dengan label, input, style, script dan event | JSX dan CSS terpisah, atribut React sesuai, script dan event dihapus | Lulus |
| Ekspor | CSS inline dan custom property | Properti React dikonversi, custom property dipertahankan | Lulus |
| Payload draft | JSON, non-JSON, payload hilang, JSON rusak | Tipe JSON dipertahankan, null atau JsonException sesuai kondisi | Lulus |
| Helper desain | HTML dengan script, event, tautan dan dua gambar | Elemen aktif dibuang, tautan dinetralkan, gambar utama dipertahankan | Lulus |
| Helper desain | CSS dengan import, URL, fixed dan viewport | Referensi eksternal dibuang dan ukuran dinormalisasi | Lulus |
| Proyek lama | Tipe, mode, radius dan warna tidak valid | Nilai bawaan digunakan dan warna valid dipertahankan | Lulus |
| Proyek lama | Nama Unicode panjang dan tipe portfolio | Nama dibatasi dan tipe dipertahankan | Lulus |

Tes konversi ekspor, pembacaan payload, sanitasi, dan konversi proyek lama mengakses helper privat melalui refleksi agar tidak menjalankan controller HTTP. Tes ini terikat pada nama helper dan perlu diperbarui jika implementasinya direstrukturisasi. Tidak ada pengujian unduhan ZIP, request HTTP, autentikasi, atau koneksi layanan nyata.

## File

Ditambahkan `tests/Unit/MultipleDraftBehaviorTest.php`, `PageLayoutBlueprintTest.php`, `WorkersAiResponseTest.php`, `ExportMarkupConversionTest.php`, `DraftPayloadJsonTest.php`, dan `DesignHelperTest.php`. Test manual `MultipleDraftManagerTest.php` tetap utuh. Dokumentasi berada di folder ini dan laporan di folder coverage baru. Tidak ada perubahan pada `app/`, konfigurasi, atau dependensi.
