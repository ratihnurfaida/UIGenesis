# Kesiapan code coverage

Node.js 22.19.0 menyediakan coverage bawaan melalui test runner. Pengukuran unit untuk `public/assets/js/draft-sync.js` menghasilkan 82,55% baris, 77,78% cabang, dan 67,86% fungsi. Angka ini hanya mencakup file tersebut pada delapan pengujian unit, tanpa menggabungkan coverage browser.

PHP CLI 8.4.16 tidak memuat Xdebug atau PCOV. Coverage PHP belum dapat diukur. Pengujian backend yang tersedia berupa skrip integrasi MySQL terisolasi, bukan suite PHPUnit yang terpasang. Tidak ada persentase coverage PHP yang dilaporkan.

## Inventaris dan prosedur

- `tests/multiple-draft-backend.php` menguji integrasi backend.
- `tests/js/draft-sync.test.cjs` menyediakan unit JavaScript.
- `tests/browser/draft-browser.cjs` menyediakan regresi Chrome dan dashboard.
- Untuk coverage PHP, siapkan Xdebug dengan mode coverage atau PCOV pada PHP uji, kemudian integrasikan runner yang mendukung coverage dengan database terisolasi. Ukur modul terkait dan laporkan file yang termasuk dalam pengukuran.
- Coverage JavaScript dapat diulang dengan perintah pada regression-results.md. Coverage browser memerlukan pengukuran CDP/V8 terpisah jika ingin mencakup dashboard.js.
