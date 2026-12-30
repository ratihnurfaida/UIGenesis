# Unit testing

Suite Unit berada di tests/Unit dan tidak memerlukan koneksi database utama. Pengujian yang membutuhkan konfigurasi menggunakan container lokal melalui tests/Support/IsolatedConfigTestCase.php.

| No | ID | Fungsi | Input | Output yang Diharapkan | Output Aktual | Status |
|---|---|---|---|---|---|---|
| 1 | U01 | ProjectController::legacyPayload | Jenis, mode, warna, dan struktur lama tidak valid | Nilai valid dipertahankan, nilai rusak diganti | Jenis landing, mode light, warna cadangan, struktur kosong | PASS |
| 2 | U02 | ProjectController::legacyPayload | Brand Unicode 130 karakter dan font 90 karakter | Nama maksimal 120, brand/font maksimal 80 | Panjang 120, 80, 80 | PASS |
| 3 | U03 | MultipleDraftManager::fingerprint | Urutan key berbeda dan perubahan isi | Key setara menghasilkan hash sama, isi berbeda menghasilkan hash berbeda | Assertion lulus | PASS |
| 4 | U04 | AiCostGuard::estimate | Batas token, tarif, dan ukuran konteks | Pembulatan ke atas dan penolakan batas tidak valid | Assertion lulus | PASS |
| 5 | U05 | SimulatedSubscriptions::isActive | Waktu mulai/akhir dan status | Aktif hanya dalam periode yang berlaku | Assertion lulus | PASS |

## File dan proses

- tests/Unit/ProjectLegacyPayloadTest.php memanggil normalisasi impor secara langsung dan memeriksa nilai hasil tanpa database.
- tests/Unit/MultipleDraftManagerTest.php serta MultipleDraftBehaviorTest.php memeriksa fingerprint, urutan daftar, dan tipe JSON.
- tests/Unit/AiCostGuardTest.php memeriksa batas token, ukuran konteks, tarif, dan penolakan gambar berbayar sebelum akses database.
- tests/Unit/SubscriptionValidityTest.php memeriksa batas waktu dan sumber langganan.
- Tes unit lain mencakup kebijakan paket, patch elemen/section, konversi ekspor, dan parsing respons provider.

Pengujian reservasi kuota dan transaksi database berada di suite Integration. Pengujian unit tidak membuktikan perilaku lock atau middleware.
