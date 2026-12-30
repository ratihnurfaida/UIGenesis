# Kontrak API Multiple Draft

Semua endpoint memakai sesi dan middleware `auth.session`. Kirim `Accept: application/json`, `Content-Type: application/json`, serta token CSRF untuk operasi tulis pada web Laravel. Sesi yang tidak sah diarahkan ke login oleh middleware saat ini.

## Membuat draft

`POST /user-drafts` menerima contoh berikut.

```json
{
  "request_id": "c9f59244-c345-43ef-b747-b6b85f042ee4",
  "project_id": null,
  "payload": {"flowStep": "palette", "state": {"brand": "Contoh"}}
}
```

Gunakan UUID baru untuk setiap pembuatan logis. Jika respons hilang, kirim ulang UUID dan isi yang sama. Respons pertama 201, pengulangan 200 dengan `replayed: true`. Pemakaian UUID yang sama untuk isi berbeda menghasilkan 409. UUID yang draft-nya sudah ditutup menghasilkan 409.

Untuk draft perubahan, kirim `project_id` milik akun. Referensi lama `payload.editingId` dan `payload.state.projectId` juga dikenali jika valid dan konsisten. Satu proyek hanya dapat memiliki satu draft perubahan. Konflik mengembalikan identitas draft yang sudah ada jika tersedia. Jika draft lama masih memiliki referensi di payload tanpa tautan kolom, lakukan pembaruan draft untuk memvalidasi dan menghubungkannya sebelum menyimpan proyek.

Respons berhasil berisi `ok`, `draft_id`, `project_id`, `revision`, `replayed`, dan `draft`. Objek `draft` berisi identitas, revision, payload lengkap, serta timestamp. Revision awal 1. Payload JSON dipertahankan secara semantik. Urutan kunci objek dapat berubah di MySQL.

## Membaca dan autosave

- `GET /user-drafts/{draft}` mengembalikan `{"draft": ...}` tanpa membuat atau memperbarui data.
- `PUT /user-drafts/{draft}` menerima `revision`, `payload`, dan `project_id` opsional. Respons berhasil 200 dengan revision baru.
- `PUT /user-draft` tetap tersedia dengan `draft_id` eksplisit dan field yang sama. Tanpa ID, respons 422.

Kirim revision terakhir yang diterima. Server mengunci draft dan menaikkan revision secara atomik. Jika revision sudah berubah, respons 409 menyertakan `draft_id` dan revision terbaru. Setelah timeout, baca draft kembali. Jika isi sudah sama, terima revision server. Jika berbeda, pertahankan perubahan lokal dan minta penyelesaian konflik sebelum mengirim ulang. Autosave tidak menulis versi resmi proyek.

## Membatalkan draft

`DELETE /user-drafts/{draft}` menerima `{"revision": 2}` dan mengembalikan `{"ok": true}`. Alias lama `DELETE /user-draft/{draft}` tersedia dengan kontrak sama. Hanya draft yang dihapus. Proyek dan riwayat versinya tetap ada.

## Menyimpan proyek secara manual

`POST /projects` membuat proyek atau menyimpan proyek non-completed yang dimiliki akun. `PUT /projects/{project}` memperbarui proyek terkait. Kirim field proyek yang sudah berlaku sebelumnya beserta `request_id` UUID. Saat menyimpan dari draft, sertakan `draft_id` dan `revision`. Untuk proyek completed, draft perubahan yang terhubung wajib tersedia.

```json
{
  "request_id": "589135c5-53a9-4f97-a1df-43c92c4c09ce",
  "draft_id": 42,
  "revision": 3,
  "name": "Portofolio",
  "brand": "Contoh",
  "type": "portfolio",
  "font": "Inter",
  "radius": "rounded",
  "mode": "light",
  "colors": {
    "primary": "#456B78",
    "secondary": "#A8C0BF",
    "accent": "#D28D6E",
    "background": "#F6F7F5",
    "text": "#29373A"
  }
}
```

Respons berisi `project` dan `replayed`. Pembuatan baru mengembalikan 201, pembaruan dan pengulangan 200. Gunakan UUID yang sama untuk retry dengan isi yang sama. Server mengembalikan snapshot versi yang sama tanpa menambah versi. Setelah transaksi berhasil, hanya draft yang dikirim dihapus. Hasil generasi AI yang belum lengkap ditolak untuk penyimpanan resmi.

## Kesalahan

- 404 untuk draft atau proyek yang tidak ditemukan atau bukan milik akun.
- 409 untuk revision usang, tautan draft ganda, atau UUID yang dipakai ulang dengan isi berbeda. Bentuk respons konflik memakai `ok: false`, `code: draft_conflict`, dan `message`.
- 422 untuk validasi input, referensi yang tidak konsisten, atau generasi belum lengkap.

Membuka draft hanya membaca data. Klien tidak perlu memanggil endpoint AI atau mengurangi kuota ketika melanjutkan draft.
