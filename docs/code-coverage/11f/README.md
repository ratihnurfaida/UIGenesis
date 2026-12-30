# Tahap 11F — Coverage Support

## Hasil

Suite kumulatif PHPUnit 11.5.58 dengan PHP 8.4.16 dan Xdebug 3.5.3 menghasilkan **313 tes, 1.096 assertion, 0 failures, 0 errors, 0 skipped**. Baseline 11E memiliki 292 tes dan 993 assertion.

| Coverage seluruh app | 11E | 11F |
|---|---:|---:|
| Lines | 68,29% (2.864/4.194) | 78,95% (3.311/4.194) |
| Methods | 46,92% (122/260) | 58,85% (153/260) |
| Classes | 26,79% (15/56) | 28,57% (16/56) |

| Folder | Lines 11E | Lines 11F | Methods 11F | Classes 11F |
|---|---:|---:|---:|---:|
| Console | 100% | 100% | 100% | 100% |
| Http | 61,36% | 61,36% | 29,13% | 4,17% |
| Providers | 100% | 100% | 100% | 100% |
| Services | 97,96% | 97,96% | 82,14% | 33,33% |
| Support | 68,79% | **94,62%** | 76,80% | 42,31% |

Support naik dari 1.190 menjadi 1.637 dari 1.730 baris. Method naik dari 65/125 menjadi 96/125 dan class dari 10/26 menjadi 11/26. Target 90% tercapai. Angka berasal dari laporan HTML dan XML Clover kedua tahap.

## Skenario dan metode

| Kelompok | Input dan proses | Hasil yang diperiksa |
|---|---|---|
| Midtrans QRIS, bank, dompet | Respons HTTP tiruan untuk pending, settlement, deny, expire, cancel, nominal salah dan akses akun lain | Status sesuai, aktivasi sekali, transaksi tidak valid ditolak |
| Midtrans Core | Kegagalan 503, notifikasi dan status biasa, referensi tidak valid | Batas retry, pesan aman dan penolakan sebelum HTTP |
| AI provider | OpenAI dan Cloudflare tiruan untuk elemen dan section | Konteks ringkas, pemetaan target, satu catatan penggunaan |
| Sumber desain AI | Draft dan versi proyek, revision salah, akun lain, template | Hanya desain AI milik akun dengan revision sesuai diterima |
| Langganan dan riwayat | Pro aktif dan kedaluwarsa, pembayaran akun berbeda | Hak kembali ke Gratis, riwayat terpisah per akun |
| Kuota | Reservasi kedaluwarsa dan percobaan konsumsi ulang | Reservasi dilepas dan konsumsi ditolak |
| Palet | CSS dengan dan tanpa variabel wajib | Hasil pemeriksaan sesuai |

Tes integrasi memakai server MySQL sementara dan akun terbatas yang identitasnya diverifikasi oleh harness. HTTP memakai respons tiruan. Tidak ada API atau transaksi pembayaran nyata. Pengukuran tetap mencakup seluruh `app/`.

## Coverage per class Support

Angka menunjukkan baris tercakup dibandingkan jumlah baris terukur. Tanda pisah berarti class exception tidak memiliki baris yang dapat diukur.

| Class | 11E | 11F | Methods 11F |
|---|---:|---:|---:|
| MidtransQrisPayments | 0/101 (0,00%) | 92/101 (91,09%) | 6/9 (66,67%) |
| MidtransBankPayments | 0/98 (0,00%) | 85/98 (86,73%) | 6/8 (75,00%) |
| MidtransWalletPayments | 0/84 (0,00%) | 76/84 (90,48%) | 7/8 (87,50%) |
| AiElementProvider | 0/83 (0,00%) | 82/83 (98,80%) | 2/3 (66,67%) |
| MidtransCoreApi | 32/95 (33,68%) | 88/95 (92,63%) | 7/10 (70,00%) |
| SimulatedSubscriptions | 70/103 (67,96%) | 90/103 (87,38%) | 8/11 (72,73%) |
| SubscriptionHistory | 29/62 (46,77%) | 54/62 (87,10%) | 7/9 (77,78%) |
| AiSectionPatch | 109/120 (90,83%) | 110/120 (91,67%) | 2/5 (40,00%) |
| MockupQuota | 54/63 (85,71%) | 59/63 (93,65%) | 5/6 (83,33%) |
| AiElementPatch | 65/71 (91,55%) | 65/71 (91,55%) | 2/4 (50,00%) |
| AiElementSource | 17/22 (77,27%) | 22/22 (100,00%) | 1/1 (100,00%) |
| SimulatedPayments | 49/53 (92,45%) | 49/53 (92,45%) | 3/5 (60,00%) |
| AiCostGuard | 70/73 (95,89%) | 70/73 (95,89%) | 4/5 (80,00%) |
| PageLayoutBlueprint | 377/380 (99,21%) | 377/380 (99,21%) | 4/7 (57,14%) |
| DraftProjectManager | 36/38 (94,74%) | 36/38 (94,74%) | 1/2 (50,00%) |
| MultipleDraftManager | 119/121 (98,35%) | 119/121 (98,35%) | 12/13 (92,31%) |
| AiBenchmarkBudget | 25/25 (100,00%) | 25/25 (100,00%) | 3/3 (100,00%) |
| AiBenchmarkCost | 16/16 (100,00%) | 16/16 (100,00%) | 1/1 (100,00%) |
| AiBudgetException | — | — | — |
| AiFeatureLimits | 9/9 (100,00%) | 9/9 (100,00%) | 2/2 (100,00%) |
| AiPalettePrompt | 7/7 (100,00%) | 7/7 (100,00%) | 1/1 (100,00%) |
| AiUsage | 54/54 (100,00%) | 54/54 (100,00%) | 3/3 (100,00%) |
| MidtransChargeRejected | — | — | — |
| MidtransSandboxConfig | 4/4 (100,00%) | 4/4 (100,00%) | 1/1 (100,00%) |
| MockupPaletteUsage | 3/3 (100,00%) | 3/3 (100,00%) | 1/1 (100,00%) |
| PlanPolicy | 7/7 (100,00%) | 7/7 (100,00%) | 5/5 (100,00%) |
| ReadableCode | 11/11 (100,00%) | 11/11 (100,00%) | 1/1 (100,00%) |
| WorkersAiResponse | 27/27 (100,00%) | 27/27 (100,00%) | 1/1 (100,00%) |

## Jalur yang belum tercakup

Masih ada 93 baris Support yang belum tercakup. Rincian utama berikut merujuk pada baris nol di XML Clover 11F.

| Class | Bagian tersisa dan alasan |
|---|---|
| MidtransCoreApi | Kegagalan konfigurasi sertifikat, respons tidak valid, dan variasi panggilan dompet belum seluruhnya dipicu. |
| MidtransBankPayments, MidtransQrisPayments, MidtransWalletPayments | Konflik checkout lintas metode, konfigurasi nonaktif, dan beberapa variasi validasi respons memerlukan fixture tambahan. |
| SimulatedSubscriptions | Penolakan aktivasi tertentu dan pemetaan URL pembayaran belum seluruhnya diuji. |
| SubscriptionHistory | URL dan beberapa kondisi kelanjutan pembayaran belum diuji. |
| AiElementProvider | Respons JSON bukan array belum diuji. |
| AiCostGuard, MockupQuota | Beberapa penolakan konfigurasi anggaran dan jalur sebelum migration belum diuji. |
| AiElementPatch, AiSectionPatch | Beberapa batas nilai gaya dan jalur target tidak valid belum tercakup. |
| MultipleDraftManager | Konflik saat pembaruan bersamaan dan kegagalan pembaruan bersyarat belum dipicu. |
| SimulatedPayments | Konflik checkout dan pesanan yang gagal ditemukan belum seluruhnya diuji. |
| DraftProjectManager, PageLayoutBlueprint | Beberapa cabang lookup dan pemilihan layout belum tercakup. |

Coverage tidak membuktikan seluruh kombinasi kondisi atau perilaku layanan nyata. Prioritas berikutnya adalah pengujian penolakan pembayaran, konflik checkout, dan batas validasi patch dengan fixture terisolasi.

## Temuan dan perubahan

Tidak ditemukan bug produksi dari skenario baru. Pada percobaan awal, tes batas harian gagal karena langganan dibuat sebelum waktu uji dibekukan. Akibatnya waktu mulai langganan dapat berada setelah waktu simulasi. Fixture pada `tests/Integration/BusinessDatabaseTest.php` diperbaiki agar waktu dibekukan sebelum pembuatan langganan. Suite akhir lulus.

File baru yang diuji meliputi `tests/Integration/AiProviderSupportTest.php`, `tests/Integration/MidtransWorkflowTest.php`, `tests/Integration/SupportLifecycleTest.php`, dan `tests/Unit/MidtransCoreWorkflowTest.php`. Skema sintetis pada `tests/Support/IntegrationSchema.php` dilengkapi dengan kolom pesanan pembayaran. Kode produksi dan konfigurasi coverage dipertahankan.

## Mengulang pengukuran

```powershell
$env:XDEBUG_MODE = "coverage"
php vendor/bin/phpunit --coverage-text --coverage-html coverage/11f --coverage-clover coverage/11f/clover.xml
Remove-Item Env:XDEBUG_MODE
```

Buka `coverage/11f/index.html` untuk melihat laporan HTML. Harness memerlukan MySQL lokal untuk membuat server uji sementara.
