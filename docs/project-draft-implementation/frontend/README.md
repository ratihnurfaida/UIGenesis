# Tahap 3C.4 — Frontend Multiple Draft

Frontend menggunakan kontrak API pada `../backend/api-contract.md`. Setiap draft memiliki antrean, revision, identitas lokal, dan recovery sendiri. Penyimpanan proyek resmi tetap memerlukan tindakan pengguna.

- `frontend-changes.md` menjelaskan perubahan antarmuka dan berkas.
- `autosave-lifecycle.md` menjelaskan sinkronisasi, pemulihan, konflik, dan simpan manual.
- `test-results.md` mencatat pengujian dan batasannya.
- `screenshots/` berisi tangkapan browser dengan akun sintetis.

Pengujian unit dapat dijalankan dengan `node --test tests/js/draft-sync.test.cjs`. Pengujian browser memakai `scripts/run-draft-browser-tests.ps1` dengan parameter `-InstanceDirectory` yang menunjuk instance uji terisolasi dari tahap sebelumnya. Skrip memerlukan kredensial DPAPI milik pengguna yang membuat instance, PHP, Node.js, Chrome, dan MySQL uji. Skrip menolak direktori di luar lokasi instance uji yang diizinkan dan menghentikan server uji setelah selesai.

Tahap 3D tetap mencakup penyempurnaan kartu, status, dan filter dashboard secara menyeluruh. Maintenance mode aplikasi utama dipertahankan.
