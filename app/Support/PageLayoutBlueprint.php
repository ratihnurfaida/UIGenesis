<?php
// Menyiapkan panduan layout halaman desain.

namespace App\Support;

final class PageLayoutBlueprint
{
    /**
     * Definisi arsitektur layout berbeda agar setiap halaman pada satu mockup
     * memiliki struktur DOM, CSS grid, komponen, dan penempatan visual yang unik.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function catalog(): array
    {
        return [
            'split-hero-showcase' => [
                'id' => 'split-hero-showcase',
                'title' => 'Hero Asimetris + Strip Fitur + Social Proof',
                'navigation_style' => 'Top navbar horizontal (brand kiri, link tengah, tombol CTA kanan)',
                'grid_structure' => 'Bagian atas 2 kolom asimetris (1.1fr copy+CTA kiri, 0.9fr visual kanan), diikuti grid 3 kolom nilai utama, strip testimoni/statistik, dan banner CTA bawah.',
                'required_components' => [
                    'Header navbar horizontal dengan link antarhalaman',
                    'Hero split 2 kolom dengan badge, H1, deskripsi, dan 2 tombol aksi',
                    'Grid 3 kartu fitur/keunggulan tanpa meniru tampilan halaman lain',
                    'Section CTA penutup dan footer ringkas',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> di kolom kanan hero dengan container berbingkai, rasio 4:3, tinggi ~320px.',
                'image_prompt_style' => 'Clean modern editorial hero product scene matching the app category, soft natural lighting, uncluttered composition',
                'signals' => ['multi_articles'],
            ],
            'filter-catalog-grid' => [
                'id' => 'filter-catalog-grid',
                'title' => 'Toolbar Pencarian + Filter Samping + Grid Katalog',
                'navigation_style' => 'Header ringkas + bar pencarian & urutan di atas konten',
                'grid_structure' => 'TIDAK pakai hero besar. Pakai toolbar filter/search di atas, lalu layout 2 kolom: panel filter kategori/harga di kiri (220px) dan grid 3 kolom kartu item/produk di kanan.',
                'required_components' => [
                    'Toolbar atas berisi <input type="search"> dan kontrol filter/sort <select> atau chip kategori',
                    'Panel <aside> filter kiri dengan daftar kategori/checkbox/rentang',
                    'Minimal 4 kartu item (<article>) dalam grid 2-3 kolom berisi judul, label harga/meta, dan tombol aksi',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai foto thumbnail di dalam kartu item pertama/unggulan (tinggi 160px-190px, width 100%), kartu lainnya memakai blok warna/inisial CSS.',
                'image_prompt_style' => 'Studio product or catalog item flatlay photograph, clean neutral background, centered subject, commercial photography',
                'signals' => ['aside', 'multi_articles', 'form_controls'],
            ],
            'split-product-detail' => [
                'id' => 'split-product-detail',
                'title' => 'Breadcrumb + Galeri Showcase Kiri & Panel Spesifikasi Kanan + Tab/Ulasan',
                'navigation_style' => 'Top navbar ringkas + breadcrumb navigasi (Beranda / Katalog / Detail)',
                'grid_structure' => 'TIDAK pakai hero banner. Pakai breadcrumb di atas, lalu 2 kolom detail (kolom kiri galeri visual besar + thumbnail mini CSS; kolom kanan panel judul, harga/status, pemilih varian/opsi, tombol aksi utama), lalu section spesifikasi/ulasan 2 kolom di bawah.',
                'required_components' => [
                    'Breadcrumb navigasi di bagian atas <main>',
                    'Kolom kiri galeri utama berisi visual produk/item',
                    'Kolom kanan panel rincian: judul, rating/badge, harga atau meta utama, pilihan varian (chip/radio), dan tombol aksi',
                    'Section bawah berisi daftar spesifikasi (dl/table) atau kartu ulasan pengguna',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai gambar utama di kolom galeri kiri (aspect-ratio 4/3, rounded container).',
                'image_prompt_style' => 'Detailed close-up showcase of the featured item or course preview, crisp studio lighting, clean framing',
                'signals' => ['multi_sections'],
            ],
            'asymmetric-cart-summary' => [
                'id' => 'asymmetric-cart-summary',
                'title' => 'Daftar Item Keranjang Kiri + Panel Ringkasan Order Sticky Kanan',
                'navigation_style' => 'Header ringkas dengan indikator jumlah item dan tombol kembali ke katalog',
                'grid_structure' => 'TIDAK pakai hero atau grid kartu 3 kolom. Pakai layout 2 kolom asimetris (1.6fr daftar baris item di kiri + 1fr panel ringkasan biaya di kanan).',
                'required_components' => [
                    'Daftar 3 baris item horizontal (thumbnail kiri, judul & varian tengah, kontrol jumlah -/+ dan harga kanan)',
                    'Panel ringkasan pesanan di <aside> kanan berisi input kode promo, rincian subtotal/diskon/total, dan tombol lanjut checkout',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai thumbnail kecil (84px x 84px, object-fit cover) di baris item pertama.',
                'image_prompt_style' => 'Compact square thumbnail photo of a single featured product on soft surface, minimal styling',
                'signals' => ['aside', 'form_controls'],
            ],
            'stepper-checkout-form' => [
                'id' => 'stepper-checkout-form',
                'title' => 'Progress Stepper + Formulir Multi-Bagian Kiri + Ringkasan Kanan',
                'navigation_style' => 'Header fokus transaksi dengan progress stepper 3 tahap (1. Data -> 2. Pengiriman -> 3. Pembayaran)',
                'grid_structure' => 'TIDAK pakai hero atau kartu promosi. Pakai bar langkah (stepper) di atas, diikuti 2 kolom: formulir lengkap (<form>) di kiri (1.4fr) dan ringkasan ringkas di kanan (1fr).',
                'required_components' => [
                    'Indikator langkah 1-2-3 di bagian atas',
                    '<form> berisi <input>, <select>, dan pilihan metode pembayaran/pengiriman',
                    'Panel <aside> ringkasan item, total bayar, dan tombol konfirmasi pembayaran',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai thumbnail pratinjau kecil (tinggi ~120px) di dalam panel ringkasan kanan.',
                'image_prompt_style' => 'Minimalist clean package or service verification visual, soft muted tones, no text',
                'signals' => ['form_controls', 'aside'],
            ],
            'sidebar-kpi-dashboard' => [
                'id' => 'sidebar-kpi-dashboard',
                'title' => 'Sidebar Navigasi Tetap + Baris KPI + Grafik Batang + Tabel Data',
                'navigation_style' => 'Layout aplikasi dengan sidebar vertikal kiri (<aside>, lebar 220px) dan area kerja utama di kanan',
                'grid_structure' => 'TIDAK pakai navbar landing page atau hero banner. Bungkus halaman dengan grid 2 kolom (sidebar kiri 220px + area utama kanan) berisi: header utilitas, baris 4 kartu KPI angka, area grafik/progress bar CSS, dan <table> data terbaru.',
                'required_components' => [
                    '<aside> sidebar vertikal kiri dengan menu navigasi aplikasi',
                    'Baris 3-4 kartu metrik KPI (angka besar + persentase tren)',
                    'Visualisasi grafik batang/progress bar murni CSS',
                    '<table> data aktivitas/transaksi lengkap dengan <thead> dan <tbody>',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai banner ringkas atau foto workspace di salah satu kartu ringkasan kanan (tinggi max 150px), BUKAN hero full-width.',
                'image_prompt_style' => 'Clean modern workspace desk or analytics banner illustration without text, soft architectural lighting',
                'signals' => ['aside', 'table'],
            ],
            'kanban-workspace-board' => [
                'id' => 'kanban-workspace-board',
                'title' => 'Header Workspace + Papan Kolom Status (Kanban / Modul)',
                'navigation_style' => 'Top toolbar workspace dengan switcher tampilan, anggota tim, dan tombol tambah item',
                'grid_structure' => 'TIDAK pakai hero section. Pakai bar kontrol proyek di atas, lalu grid 3 kolom sejajar (misal: Daftar Tugas/Modul, Sedang Berjalan, Selesai) berisi tumpukan kartu tugas kompak dengan badge prioritas & progres.',
                'required_components' => [
                    'Toolbar workspace dengan judul proyek, tab filter, dan tombol aksi',
                    'Grid 3 kolom papan status (masing-masing kolom punya judul kolom + 2-3 kartu tugas/modul dengan tag status)',
                    'Indikator progres atau daftar checklist',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai lampiran visual kecil (tinggi 110px) di dalam salah satu kartu papan atau panel pratinjau samping.',
                'image_prompt_style' => 'Clean minimalist creative project moodboard or workspace snapshot, natural soft light, no text',
                'signals' => ['multi_articles'],
            ],
            'editorial-magazine-feed' => [
                'id' => 'editorial-magazine-feed',
                'title' => 'Sorotan Editorial + Aliran Artikel/Feed + Sidebar Topik',
                'navigation_style' => 'Top navbar editorial dengan kategori bacaan dan kolom pencarian',
                'grid_structure' => 'Layout majalah 2 kolom: kolom utama kiri (1.6fr) berisi 1 kartu sorotan horizontal lalu daftar baris artikel vertikal (thumbnail kiri + ringkasan kanan); kolom kanan (0.8fr) sidebar topik populer, tag, dan kotak langganan.',
                'required_components' => [
                    'Kartu sorotan editorial utama',
                    'Daftar baris artikel/feed vertikal (bukan grid 3 kartu yang sama)',
                    '<aside> sidebar kanan berisi daftar topik/tag dan form langganan/filter',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> di kartu sorotan utama (tinggi ~240px) dengan gaya foto editorial.',
                'image_prompt_style' => 'Editorial lifestyle photography matching the brand theme, warm natural light, magazine composition',
                'signals' => ['aside', 'multi_articles'],
            ],
            'split-inbox-thread' => [
                'id' => 'split-inbox-thread',
                'title' => 'Panel Daftar Pesan/Status Kiri + Detail Percakapan/Pelacakan Kanan',
                'navigation_style' => 'Header aplikasi ringkas + layout split-pane 2 kolom setinggi layar',
                'grid_structure' => 'TIDAK pakai hero atau grid kartu pemasaran. Pakai 2 pane berdampingan: panel daftar item/percakapan/riwayat di kiri (300px) dan panel detail aktif + timeline/balasan (<form>/<textarea>) di kanan.',
                'required_components' => [
                    'Panel kiri berisi daftar 4-5 item notifikasi/pesan/riwayat yang bisa dibedakan status aktifnya',
                    'Panel kanan berisi detail pesan atau timeline pelacakan langkah demi langkah',
                    'Area input balasan cepat (<input>/<textarea> + tombol kirim) atau aksi tindak lanjut',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai lampiran gambar atau peta/visual status (tinggi 150px) di dalam panel detail kanan.',
                'image_prompt_style' => 'Clean minimal delivery route illustration or shared design preview attachment, soft lighting, no text',
                'signals' => ['aside', 'form_controls'],
            ],
            'tabbed-profile-settings' => [
                'id' => 'tabbed-profile-settings',
                'title' => 'Banner Profil Ringkas + Tab Pengaturan Kiri & Form Akun Kanan',
                'navigation_style' => 'Top navbar ringkas + menu tab pengaturan vertikal di sisi kiri konten',
                'grid_structure' => 'Header profil kompak (avatar, nama, badge paket) di atas, lalu 2 kolom pengaturan: menu tab vertikal kiri (220px) dan kartu-kartu formulir (<form>) edit profil/preferensi/keamanan di kanan.',
                'required_components' => [
                    'Kartu header profil pengguna dengan foto/avatar dan info ringkas',
                    'Menu <aside> tab vertikal (Akun, Preferensi, Notifikasi, Keamanan)',
                    '<form> pengaturan berisi <input>, <select>, toggle checkbox, dan tombol Simpan Perubahan',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai avatar/cover profil dalam frame bulat atau banner kompak (tinggi 120px-160px).',
                'image_prompt_style' => 'Minimalist clean portrait silhouette or abstract personal workspace banner, calm tones, no text',
                'signals' => ['aside', 'form_controls'],
            ],
            'studio-composer-split' => [
                'id' => 'studio-composer-split',
                'title' => 'Editor / Formulir Pembuatan Kiri + Panel Pratinjau & Checklist Kanan',
                'navigation_style' => 'Header studio dengan status draf dan tombol terbitkan/kirim',
                'grid_structure' => 'TIDAK pakai hero pemasaran. Pakai 2 kolom kerja: kolom kiri (1.3fr) berisi form input judul, kategori, <textarea> isi, dan kotak unggah media; kolom kanan (0.9fr) berisi panel pratinjau langsung + ringkasan checklist.',
                'required_components' => [
                    '<form> editor dengan <input>, <select>, dan <textarea>',
                    'Area preview media yang menampilkan visual terpilih',
                    'Panel <aside> kanan berisi pratinjau ringkas dan tombol submit utama',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> di dalam kotak pratinjau media/ilustrasi (tinggi ~220px).',
                'image_prompt_style' => 'Clean creative studio scene or minimalist product presentation mockup, soft daylight, no text',
                'signals' => ['form_controls', 'aside'],
            ],
            'calendar-schedule-grid' => [
                'id' => 'calendar-schedule-grid',
                'title' => 'Grid Kalender 7 Kolom Kiri + Daftar Agenda Harian Kanan',
                'navigation_style' => 'Toolbar kalender dengan pemilih bulan, filter jadwal, dan tombol tambah agenda',
                'grid_structure' => 'TIDAK pakai hero section. Pakai 2 kolom: grid kalender 7 kolom (Sen-Min) dengan penanda tanggal aktif di kiri (1.4fr) dan daftar kartu agenda/jadwal berurutan waktu di kanan (0.9fr).',
                'required_components' => [
                    'Header navigasi bulan/minggu dan tombol tambah acara',
                    'Grid 7 kolom hari/tanggal dengan beberapa sel memiliki badge acara',
                    'Panel <aside> kanan berisi daftar agenda terjadwal lengkap dengan jam dan status',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai banner kecil (tinggi 130px) di bagian atas kartu agenda unggulan kanan.',
                'image_prompt_style' => 'Calm minimalist desk planner and coffee cup overhead photo, warm neutral aesthetic, no text',
                'signals' => ['aside'],
            ],
            'comparison-pricing-accordion' => [
                'id' => 'comparison-pricing-accordion',
                'title' => 'Kartu Paket Berjenjang + Tabel Perbandingan Fitur + FAQ Accordion',
                'navigation_style' => 'Top navbar ringkas dengan toggle penagihan Bulanan/Tahunan di atas paket',
                'grid_structure' => 'Header judul ringkas + 3 kolom kartu perbandingan paket (paket tengah ditonjolkan), diikuti <table> matriks perbandingan fitur dan daftar FAQ menggunakan <details>/<summary>.',
                'required_components' => [
                    '3 kartu tingkatan paket dengan daftar fitur (<ul>) dan tombol pilih',
                    '<table> matriks perbandingan fitur antar paket',
                    'Minimal 3 item FAQ interaktif menggunakan elemen HTML <details> dan <summary>',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai ilustrasi kompak (tinggi 160px) di banner jaminan/konsultasi di bawah FAQ.',
                'image_prompt_style' => 'Clean modern abstract geometric shapes or welcoming team consultation visual, balanced colors, no text',
                'signals' => ['table', 'details'],
            ],
            'analytics-report-table' => [
                'id' => 'analytics-report-table',
                'title' => 'Toolbar Rentang Waktu + Ringkasan Metrik + Tabel Laporan Terperinci',
                'navigation_style' => 'Top header laporan dengan pemilih rentang tanggal (<select>) dan tombol ekspor',
                'grid_structure' => 'TIDAK pakai hero atau kartu harga. Susun toolbar filter laporan di atas, lalu 2 kolom perbandingan visual (grafik distribusi horizontal CSS kiri + kartu pencapaian kanan), diikuti <table> laporan rinci selebar penuh.',
                'required_components' => [
                    'Toolbar filter periode (<select> rentang waktu dan tombol ekspor CSV/PDF)',
                    'Grafik batang/progress horizontal perbandingan kategori murni CSS',
                    '<table> laporan lengkap berisi minimal 4 kolom dan 4 baris data dengan status badge',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai thumbnail ringkas (tinggi 130px) di kartu sorotan laporan kanan.',
                'image_prompt_style' => 'Minimalist clean workspace desk with printed report summary, soft daylight, no text',
                'signals' => ['table', 'form_controls'],
            ],
            'learning-module-player' => [
                'id' => 'learning-module-player',
                'title' => 'Daftar Bab/Modul Kiri + Area Materi/Kuis Interaktif Kanan',
                'navigation_style' => 'Header belajar ringkas dengan progress bar persentase dan tombol lanjut',
                'grid_structure' => 'TIDAK pakai hero landing page. Pakai layout 2 kolom belajar: daftar silabus/nomor soal di kiri (<aside> 250px) dan panel materi utama atau kartu pertanyaan (<form> pilihan ganda radio) di kanan.',
                'required_components' => [
                    '<aside> daftar modul/pertanyaan dengan indikator selesai vs aktif',
                    'Area utama berisi konten materi atau kartu soal dengan pilihan radio/checkbox dalam <form>',
                    'Bar navigasi bawah (Sebelumnya / Tandai Selesai / Berikutnya)',
                ],
                'image_placement' => 'Letakkan <img class="ai-generated-visual"> sebagai ilustrasi materi di dalam panel kanan (tinggi ~200px).',
                'image_prompt_style' => 'Clean educational visual diagram or focused study desk scene, calm colors, no text',
                'signals' => ['aside', 'form_controls'],
            ],
        ];
    }

    /**
     * Tetapkan blueprint layout yang dijamin berbeda untuk setiap halaman.
     *
     * @param  array<int, string>  $pages
     * @param  array<int, string>  $features
     * @return array<int, array<string, mixed>>
     */
    public static function assignForPages(array $pages, string $category, string $style, array $features, int $seed): array
    {
        $catalog = self::catalog();
        $generalFallbackIds = array_values(array_filter(
            array_keys($catalog),
            static fn (string $id): bool => $id !== 'comparison-pricing-accordion',
        ));
        $generalFallbackIds[] = 'comparison-pricing-accordion';

        $pageList = array_values($pages);
        $candidatesByIndex = [];
        foreach ($pageList as $index => $pageName) {
            $candidatesByIndex[$index] = self::candidateLayoutIds($pageName, $category);
        }

        // Pass 1: Utamakan kecocokan primer (index 0) agar halaman inti seperti Dashboard,
        // Cart, Checkout, Detail, dan Profile tidak direbut halaman lain.
        $chosenByIndex = [];
        $usedIds = [];
        foreach ($pageList as $index => $pageName) {
            $primary = $candidatesByIndex[$index][0] ?? null;
            if ($primary !== null && !in_array($primary, $usedIds, true)) {
                $chosenByIndex[$index] = $primary;
                $usedIds[] = $primary;
            }
        }

        // Pass 2: Lengkapi halaman yang belum kebagian dengan kandidat alternatif atau pool tersisa.
        foreach ($pageList as $index => $pageName) {
            if (isset($chosenByIndex[$index])) {
                continue;
            }
            $rotatedFallback = self::rotateIds($generalFallbackIds, $seed + $index * 3);
            $orderedCandidates = array_values(array_unique(array_merge($candidatesByIndex[$index], $rotatedFallback)));

            $chosenId = $orderedCandidates[0];
            foreach ($orderedCandidates as $candidateId) {
                if (!in_array($candidateId, $usedIds, true)) {
                    $chosenId = $candidateId;
                    break;
                }
            }

            $chosenByIndex[$index] = $chosenId;
            $usedIds[] = $chosenId;
        }

        $assignments = [];
        foreach ($pageList as $index => $pageName) {
            $chosenId = $chosenByIndex[$index];
            $blueprint = $catalog[$chosenId];
            $blueprint['page_name'] = $pageName;
            $blueprint['page_index'] = $index;
            $blueprint['page_seed'] = $seed + (($index + 1) * 7919);
            $blueprint['relevant_features'] = self::pickRelevantFeatures($pageName, $features, $index);
            $assignments[] = $blueprint;
        }

        return $assignments;
    }

    /**
     * Periksa apakah HTML/CSS hasil AI memenuhi komponen struktural minimal blueprint
     * dan tidak mengulang struktur DOM dari halaman sebelumnya.
     *
     * @param  array<string, mixed>  $blueprint
     * @param  array<int, array{name:string, layout_id:string, skeleton:string}>  $previousPages
     * @return array{ok:bool, reason:string, skeleton:string}
     */
    public static function inspectDiversity(array $blueprint, string $html, string $css, array $previousPages): array
    {
        $skeleton = self::extractSkeleton($html);
        $missing = [];

        foreach ($blueprint['signals'] ?? [] as $signal) {
            if ($signal === 'aside' && !preg_match('/<aside\b|sidebar|grid-template-columns\s*:[^;]*(?:2\d0px|1\.?\dfr\s+\.?[89]fr|minmax\(2\d0px)/i', $html.' '.$css)) {
                $missing[] = 'elemen <aside> atau panel samping 2-kolom yang jelas';
            }
            if ($signal === 'table' && !preg_match('/<table\b/i', $html)) {
                $missing[] = 'elemen <table> terstruktur dengan <thead> dan <tbody>';
            }
            if ($signal === 'form_controls' && !preg_match('/<(?:form|input|select|textarea)\b/i', $html)) {
                $missing[] = 'elemen formulir nyata (<form>, <input>, <select>, atau <textarea>)';
            }
            if ($signal === 'details' && !preg_match('/<details\b/i', $html)) {
                $missing[] = 'elemen akordeon <details>/<summary>';
            }
            if ($signal === 'multi_articles' && preg_match_all('/<article\b/i', $html) < 3) {
                $missing[] = 'minimal 3 item <article> dalam susunan grid/daftar khas halaman ini';
            }
            if ($signal === 'multi_sections' && preg_match_all('/<section\b/i', $html) < 2) {
                $missing[] = 'minimal 2 <section> berbeda (area showcase atas dan rincian bawah)';
            }
        }

        if ($missing !== []) {
            return [
                'ok' => false,
                'reason' => 'Komponen wajib untuk layout '.$blueprint['id'].' belum muncul: '.implode(', ', $missing).'.',
                'skeleton' => $skeleton,
            ];
        }

        foreach ($previousPages as $prev) {
            if ($prev['skeleton'] === '' || $skeleton === '') {
                continue;
            }
            $percent = 0.0;
            similar_text($prev['skeleton'], $skeleton, $percent);
            if ($percent >= 78.0) {
                return [
                    'ok' => false,
                    'reason' => sprintf(
                        'Struktur DOM terlalu mirip (%.0f%%) dengan halaman "%s" (layout %s). Buat struktur HTML/CSS yang benar-benar berbeda sesuai blueprint %s.',
                        $percent,
                        $prev['name'],
                        $prev['layout_id'],
                        $blueprint['id'],
                    ),
                    'skeleton' => $skeleton,
                ];
            }
        }

        return ['ok' => true, 'reason' => '', 'skeleton' => $skeleton];
    }

    /**
     * Ringkas struktur tag DOM (tanpa teks isi) untuk mendeteksi halaman kembar.
     */
    public static function extractSkeleton(string $html): string
    {
        if (!preg_match_all('/<\/?[a-z][a-z0-9]*/i', $html, $matches)) {
            return '';
        }

        $tags = array_map(static fn (string $tag): string => strtolower($tag), $matches[0]);
        return implode(' ', array_slice($tags, 0, 120));
    }

    /**
     * @return array<int, string>
     */
    private static function candidateLayoutIds(string $pageName, string $category): array
    {
        $key = mb_strtolower(trim($pageName));

        return match (true) {
            preg_match('/\b(cart|keranjang|basket|tas)\b/u', $key) === 1 => [
                'asymmetric-cart-summary', 'stepper-checkout-form', 'split-inbox-thread',
            ],
            preg_match('/\b(checkout|payment|pembayaran|booking|pemesanan)\b/u', $key) === 1 => [
                'stepper-checkout-form', 'asymmetric-cart-summary', 'studio-composer-split',
            ],
            preg_match('/\b(detail|rincian|studi\s*kasus)\b/u', $key) === 1 => [
                'split-product-detail', 'editorial-magazine-feed', 'comparison-pricing-accordion',
            ],
            preg_match('/\b(dashboard|overview|ringkasan)\b/u', $key) === 1 => [
                'sidebar-kpi-dashboard', 'analytics-report-table', 'kanban-workspace-board',
            ],
            preg_match('/\b(analytics|analitik|reports|laporan|progress)\b/u', $key) === 1 => [
                'analytics-report-table', 'sidebar-kpi-dashboard', 'calendar-schedule-grid',
            ],
            preg_match('/\b(learning|materi)\b/u', $key) === 1 => [
                'learning-module-player', 'split-product-detail', 'kanban-workspace-board',
            ],
            preg_match('/\b(quiz|kuis|ujian)\b/u', $key) === 1 => [
                'stepper-checkout-form', 'learning-module-player', 'studio-composer-split',
            ],
            preg_match('/\b(workspace|task|kanban|board)\b/u', $key) === 1 => [
                'kanban-workspace-board', 'studio-composer-split', 'calendar-schedule-grid',
            ],
            preg_match('/\b(project|proyek)\b/u', $key) === 1 => [
                'split-product-detail', 'kanban-workspace-board', 'analytics-report-table',
            ],
            preg_match('/\b(calendar|kalender|jadwal|schedule)\b/u', $key) === 1 => [
                'calendar-schedule-grid', 'kanban-workspace-board', 'sidebar-kpi-dashboard',
            ],
            preg_match('/\b(messages|pesan|chat|notifications|notifikasi|inbox|tracking|pelacakan|lacak|riwayat)\b/u', $key) === 1 => [
                'split-inbox-thread', 'calendar-schedule-grid', 'sidebar-kpi-dashboard',
            ],
            preg_match('/\b(create|buat|upload|editor|compose|contact|kontak)\b/u', $key) === 1 => [
                'studio-composer-split', 'tabbed-profile-settings', 'comparison-pricing-accordion',
            ],
            preg_match('/\b(team|tim|anggota|members)\b/u', $key) === 1 => [
                'filter-catalog-grid', 'kanban-workspace-board', 'studio-composer-split',
            ],
            preg_match('/\b(about|tentang|services|layanan)\b/u', $key) === 1 => [
                'editorial-magazine-feed', 'comparison-pricing-accordion', 'split-product-detail',
            ],
            preg_match('/\b(profile|profil|account|akun|settings|pengaturan)\b/u', $key) === 1 => [
                'tabbed-profile-settings', 'studio-composer-split', 'split-inbox-thread',
            ],
            preg_match('/\b(pricing|harga|paket|langganan|upgrade|faq|bantuan)\b/u', $key) === 1 => [
                'comparison-pricing-accordion', 'split-product-detail', 'filter-catalog-grid',
            ],
            preg_match('/\b(feed|blog|artikel|news|berita|forum|komunitas|community)\b/u', $key) === 1 => [
                'editorial-magazine-feed', 'filter-catalog-grid', 'split-inbox-thread',
            ],
            preg_match('/\b(product|produk|catalog|katalog|menu|kelas|course|portfolio|karya|explore|galeri|gallery)\b/u', $key) === 1 => [
                'filter-catalog-grid', 'editorial-magazine-feed', 'kanban-workspace-board',
            ],
            preg_match('/\b(home|beranda|landing|utama|index)\b/u', $key) === 1 => match ($category) {
                'productivity' => ['split-hero-showcase', 'sidebar-kpi-dashboard', 'comparison-pricing-accordion'],
                'content' => ['editorial-magazine-feed', 'split-hero-showcase', 'filter-catalog-grid'],
                default => ['split-hero-showcase', 'editorial-magazine-feed', 'filter-catalog-grid'],
            },
            default => [],
        };
    }

    /**
     * @param  array<int, string>  $ids
     * @return array<int, string>
     */
    private static function rotateIds(array $ids, int $offset): array
    {
        $count = count($ids);
        if ($count === 0) {
            return [];
        }
        $shift = (($offset % $count) + $count) % $count;
        return array_merge(array_slice($ids, $shift), array_slice($ids, 0, $shift));
    }

    /**
     * @param  array<int, string>  $features
     * @return array<int, string>
     */
    private static function pickRelevantFeatures(string $pageName, array $features, int $index): array
    {
        if ($features === []) {
            return [];
        }
        $key = mb_strtolower($pageName);
        $matched = array_values(array_filter($features, static function (string $feature) use ($key): bool {
            $f = mb_strtolower($feature);
            return str_contains($key, 'cart') && str_contains($f, 'keranjang')
                || str_contains($key, 'checkout') && str_contains($f, 'bayar')
                || str_contains($key, 'product') && (str_contains($f, 'search') || str_contains($f, 'filter'))
                || str_contains($key, 'detail') && (str_contains($f, 'review') || str_contains($f, 'rating'))
                || str_contains($key, 'dashboard') && (str_contains($f, 'statistik') || str_contains($f, 'notifikasi'));
        }));

        if ($matched !== []) {
            return $matched;
        }

        // Sebar fitur secara merata jika tidak ada kecocokan langsung agar tiap halaman menonjolkan fitur berbeda.
        $count = count($features);
        $slice = [];
        for ($i = 0; $i < min(3, $count); $i++) {
            $slice[] = $features[($index + $i) % $count];
        }
        return array_values(array_unique($slice));
    }
}
