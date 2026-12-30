<?php
// Menguji CRUD proyek dan draft dengan database terisolasi.

namespace Tests\Integration;

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectExportController;
use App\Http\Controllers\UserDraftController;
use App\Support\AiElementSource;
use App\Support\MultipleDraftManager;
use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Tests\Support\IsolatedMySqlTestCase;
use ZipArchive;

require_once __DIR__.'/../Support/IsolatedMySqlTestCase.php';

final class ProjectDraftCrudTest extends IsolatedMySqlTestCase
{
    // Semua data dibuat pada server MySQL sementara yang diverifikasi oleh test case dasar.
    private function fixtures(): void
    {
        DB::table('users')->insert([
            ['id' => 'USR-A', 'email_verified_at' => now()],
            ['id' => 'USR-B', 'email_verified_at' => now()],
        ]);
        DB::table('id_sequences')->insert(array_map(
            fn ($prefix) => ['prefix' => $prefix, 'next_value' => 0],
            ['PRJ', 'PAL', 'CAT', 'DST', 'WEB', 'FNT', 'PAG', 'FTR']
        ));
    }

    private function requestFor(string $user, array $data = []): Request
    {
        $request = Request::create('/', 'POST', [], [], [], ['CONTENT_TYPE' => 'application/json',
            'HTTP_ACCEPT' => 'application/json'], json_encode($data, JSON_THROW_ON_ERROR));
        $session = new Store('fixture', new ArraySessionHandler(120));
        $session->start();
        $session->put('uig_user_id', $user);
        $request->setLaravelSession($session);
        return $request;
    }

    private function projectData(string $name = 'Proyek Uji'): array
    {
        return [
            'name' => $name, 'brand' => 'Merek Uji', 'type' => 'portfolio',
            'font' => 'Inter', 'radius' => 'rounded', 'mode' => 'light',
            'colors' => ['primary' => '#456B78', 'secondary' => '#A8C0BF', 'accent' => '#D28D6E',
                'background' => '#F6F7F5', 'text' => '#29373A'],
            'application' => ['generationMode' => 'template', 'category' => 'portfolio',
                'style' => 'modern', 'site_structure' => 'multi_page', 'pages' => ['Home', 'Portfolio']],
            'request_id' => (string) Str::uuid(),
        ];
    }

    private function project(string $user = 'USR-A', string $name = 'Proyek Uji'): array
    {
        return (new ProjectController())->store($this->requestFor($user, $this->projectData($name)))->getData(true)['project'];
    }

    private function draft(string $user = 'USR-A', ?string $project = null): array
    {
        return (new UserDraftController())->store($this->requestFor($user, [
            'payload' => ['name' => 'Draft Uji'], 'project_id' => $project, 'request_id' => (string) Str::uuid(),
        ]))->getData(true)['draft'];
    }

    private function expectHttp(int $status, callable $action): void
    {
        try {
            $action();
            self::fail('Permintaan seharusnya ditolak.');
        } catch (HttpExceptionInterface $exception) {
            self::assertSame($status, $exception->getStatusCode());
        } catch (HttpResponseException $exception) {
            self::assertSame($status, $exception->getResponse()->getStatusCode());
        }
    }

    // I01–I04: siklus proyek resmi dan riwayat versi.
    public function test_I01_membuat_proyek_dan_versi_awal(): void
    {
        $this->fixtures();
        $response = (new ProjectController())->store($this->requestFor('USR-A', $this->projectData()));
        self::assertSame(201, $response->getStatusCode());
        $id = $response->getData(true)['project']['id'];
        self::assertSame('USR-A', DB::table('projects')->where('id', $id)->value('user_id'));
        self::assertSame(1, DB::table('project_versions')->where('project_id', $id)->count());
    }

    public function test_I02_dashboard_hanya_menampilkan_proyek_pemilik(): void
    {
        $this->fixtures();
        $own = $this->project();
        $this->project('USR-B', 'Proyek Akun Lain');
        $request = $this->requestFor('USR-A');
        $request->attributes->set('uigUser', DB::table('users')->where('id', 'USR-A')->first());
        $view = (new DashboardController())->index($request);
        self::assertSame([$own['id']], array_column($view->getData()['projects'], 'id'));
    }

    public function test_I03_memperbarui_proyek_melalui_draft_menyimpan_versi_baru(): void
    {
        $this->fixtures();
        $project = $this->project();
        $draft = $this->draft('USR-A', $project['id']);
        $data = $this->projectData('Proyek Revisi') + ['draft_id' => $draft['draft_id'], 'revision' => 1];
        $response = (new ProjectController())->update($this->requestFor('USR-A', $data), $project['id']);
        self::assertSame('Proyek Revisi', $response->getData(true)['project']['name']);
        self::assertSame(2, DB::table('project_versions')->where('project_id', $project['id'])->count());
        self::assertFalse(DB::table('user_drafts')->where('id', $draft['draft_id'])->exists());
    }

    public function test_I04_menghapus_proyek_tanpa_riwayat_terlarang(): void
    {
        $this->fixtures();
        $project = $this->project();
        $response = (new ProjectController())->destroy($this->requestFor('USR-A'), $project['id']);
        self::assertTrue($response->getData(true)['ok']);
        self::assertFalse(DB::table('projects')->where('id', $project['id'])->exists());
        self::assertSame(0, DB::table('project_versions')->where('project_id', $project['id'])->count());
        self::assertTrue(DB::table('activity_logs')->where('user_id', 'USR-A')->where('action', 'project_created')->whereNull('project_id')->exists());
    }

    // I05–I08: CRUD draft melalui endpoint controller.
    public function test_I05_membuat_draft_dengan_revision_awal(): void
    {
        $this->fixtures();
        $draft = $this->draft();
        self::assertSame(1, $draft['revision']);
        self::assertNull($draft['project_id']);
        self::assertSame(1, DB::table('user_drafts')->where('user_id', 'USR-A')->count());
    }

    public function test_I06_membaca_draft_milik_pengguna(): void
    {
        $this->fixtures();
        $draft = $this->draft();
        $result = (new UserDraftController())->show($this->requestFor('USR-A'), (string) $draft['draft_id'])->getData(true);
        self::assertSame('Draft Uji', $result['draft']['payload']['name']);
    }

    public function test_I07_memperbarui_draft_menaikkan_revision(): void
    {
        $this->fixtures();
        $draft = $this->draft();
        $result = (new UserDraftController())->update($this->requestFor('USR-A', [
            'payload' => ['name' => 'Draft Revisi'], 'revision' => 1, 'request_id' => (string) Str::uuid(),
        ]), (string) $draft['draft_id'])->getData(true);
        self::assertSame(2, $result['revision']);
        self::assertSame('Draft Revisi', $result['draft']['payload']['name']);
    }

    public function test_I08_menghapus_draft_perubahan_mempertahankan_proyek(): void
    {
        $this->fixtures();
        $project = $this->project();
        $draft = $this->draft('USR-A', $project['id']);
        $result = (new UserDraftController())->destroy($this->requestFor('USR-A', ['revision' => 1]), (string) $draft['draft_id']);
        self::assertTrue($result->getData(true)['ok']);
        self::assertFalse(DB::table('user_drafts')->where('id', $draft['draft_id'])->exists());
        self::assertTrue(DB::table('projects')->where('id', $project['id'])->exists());
        self::assertSame(1, DB::table('project_versions')->where('project_id', $project['id'])->count());
    }

    // I09–I12: idempotensi, konflik, kepemilikan, dan validasi.
    public function test_I09_mencegah_duplikasi_draft_perubahan_dan_retry(): void
    {
        $this->fixtures();
        $project = $this->project();
        $controller = new UserDraftController();
        $data = ['payload' => ['name' => 'Perubahan'],
            'project_id' => $project['id'],
            'request_id' => (string) Str::uuid()];
        $first = $controller->store($this->requestFor('USR-A', $data))->getData(true);
        $retry = $controller->store($this->requestFor('USR-A', $data))->getData(true);
        self::assertTrue($retry['replayed']);
        self::assertSame($first['draft_id'], $retry['draft_id']);
        $data['request_id'] = (string) Str::uuid();
        $this->expectHttp(409, fn () => $controller->store($this->requestFor('USR-A', $data)));
        self::assertSame(1, DB::table('user_drafts')->where('project_id', $project['id'])->count());
    }

    public function test_I10_revision_lama_ditolak_tanpa_menimpa_data(): void
    {
        $this->fixtures();
        $draft = $this->draft();
        $controller = new UserDraftController();
        $controller->update($this->requestFor('USR-A', ['payload' => ['name' => 'Terbaru'],
            'revision' => 1]), (string) $draft['draft_id']);
        $this->expectHttp(409, fn () => $controller->update($this->requestFor('USR-A', [
            'payload' => ['name' => 'Lama'], 'revision' => 1,
        ]), (string) $draft['draft_id']));
        $saved = $controller->show($this->requestFor('USR-A'), (string) $draft['draft_id'])->getData(true)['draft'];
        self::assertSame('Terbaru', $saved['payload']['name']);
        self::assertSame(2, $saved['revision']);
    }

    public function test_I11_akses_draft_dan_proyek_lintas_akun_ditolak(): void
    {
        $this->fixtures();
        $project = $this->project();
        $draft = $this->draft();
        $controller = new UserDraftController();
        $this->expectHttp(404, fn () => $controller->show($this->requestFor('USR-B'), (string) $draft['draft_id']));
        $this->expectHttp(404, fn () => $controller->update($this->requestFor('USR-B', [
            'payload' => ['name' => 'Tidak sah'], 'revision' => 1,
        ]), (string) $draft['draft_id']));
        $this->expectHttp(404, fn () => (new ProjectController())->destroy($this->requestFor('USR-B'), $project['id']));
        self::assertSame(1, DB::table('user_drafts')->where('id', $draft['draft_id'])->value('revision'));
    }

    public function test_I12_pembaruan_tanpa_revision_ditolak(): void
    {
        $this->fixtures();
        $draft = $this->draft();
        try {
            (new UserDraftController())->update($this->requestFor('USR-A', ['payload' => ['name' => 'Baru']]), (string) $draft['draft_id']);
            self::fail('Revision wajib diisi.');
        } catch (ValidationException $exception) {
            self::assertArrayHasKey('revision', $exception->errors());
        }
        self::assertSame(1, DB::table('user_drafts')->where('id', $draft['draft_id'])->value('revision'));
    }

    // Hak ekspor diperiksa di server, termasuk isi ZIP yang dikirim.
    public function test_logo_unggahan_dikemas_dalam_ekspor_tanpa_url_lokal(): void
    {
        $this->fixtures();
        $directory = public_path('uploads/uigenesis/USR-A');
        $createdDirectory = !is_dir($directory);
        if ($createdDirectory) mkdir($directory, 0755, true);
        $filename = 'test-'.Str::uuid().'.png';
        $file = $directory.'/'.$filename;
        $image = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXcAAAAASUVORK5CYII=');
        file_put_contents($file, $image);
        try {
            $logo = 'http://localhost/uploads/uigenesis/USR-A/'.$filename;
            $data = $this->projectData();
            $data['logo'] = $logo;
            $project = (new ProjectController())->store($this->requestFor('USR-A', $data))->getData(true)['project'];
            DB::table('plans')->insert(['id' => 'PLN-000001',
                'code' => 'pro',
                'price' => 49000,
                'is_active' => true]);
            DB::table('id_sequences')->insert(['prefix' => 'SUB', 'next_value' => 0]);
            $payments = new SimulatedPayments();
            $order = $payments->create('USR-A', ['request_id' => (string) Str::uuid(), 'payment_method' => 'qris',
                'billing_name' => 'Akun Uji', 'billing_email' => 'fixture@example.invalid']);
            $payments->resolve($order->reference, 'success');
            foreach (['html', 'laravel', 'react', 'next'] as $format) {
                $request = $this->requestFor('USR-A', [
                    'exportHtml' => '<html><head><style>@container (max-width:560px){.x{display:block}}</style></head><body><img src="'.$logo.'"></body></html>',
                    'exportLogo' => $logo,
                ]);
                $response = (new ProjectExportController())->exportCurrent($request, $project['id'], $format);
                self::assertSame(200, $response->getStatusCode());
                ob_start();
                try { $response->sendContent();
                $bytes = ob_get_contents(); } finally { ob_end_clean(); }
                $path = tempnam(sys_get_temp_dir(), 'uig-logo-');
                try {
                    file_put_contents($path, $bytes);
                    $zip = new ZipArchive();
                    self::assertTrue($zip->open($path));
                    $asset = 'assets/uigenesis/USR-A/'.$filename;
                    self::assertSame($image, $zip->getFromName(($format === 'html' ? '' : 'public/').$asset));
                    $entry = ['html' => 'index.html', 'laravel' => 'resources/views/uigenesis-preview.blade.php',
                        'react' => 'src/App.jsx', 'next' => 'app/page.jsx'][$format];
                    $markup = $zip->getFromName($entry);
                    self::assertStringContainsString($asset, $markup);
                    self::assertStringNotContainsString('http://localhost/uploads/', $markup);
                    if ($format === 'laravel') {
                        self::assertStringContainsString("asset('assets/uigenesis-preview.css')", $markup);
                        self::assertStringContainsString('@container', $zip->getFromName('public/assets/uigenesis-preview.css'));
                    }
                    $zip->close();
                } finally { unlink($path); }
            }
        } finally {
            unlink($file);
            if ($createdDirectory && count(scandir($directory)) === 2) rmdir($directory);
        }
    }

    public function test_export_gratis_mengizinkan_html_dan_laravel_saja(): void
    {
        $this->fixtures();
        $project = $this->project();
        $controller = new ProjectExportController();
        foreach (['html' => 'index.html',
            'laravel' => 'resources/views/uigenesis-preview.blade.php'] as $format => $entry) {
            $response = $controller($this->requestFor('USR-A'), $project['id'], $format);
            self::assertSame(200, $response->getStatusCode());
            ob_start();
            try { $response->sendContent();
            $bytes = ob_get_contents(); } finally { ob_end_clean(); }
            $path = tempnam(sys_get_temp_dir(), 'uig-zip-');
            try {
                file_put_contents($path, $bytes);
                $zip = new ZipArchive();
                self::assertTrue($zip->open($path));
                self::assertNotFalse($zip->getFromName($entry));
                $zip->close();
            } finally { unlink($path); }
        }
        foreach (['react', 'next'] as $format) {
            $response = $controller($this->requestFor('USR-A'), $project['id'], $format);
            self::assertSame(403, $response->getStatusCode());
            self::assertTrue($response->getData(true)['pro_required']);
        }
        $this->expectHttp(404, fn () => $controller($this->requestFor('USR-B'), $project['id'], 'html'));
        $this->expectHttp(404, fn () => $controller($this->requestFor('USR-A'), $project['id'], 'invalid'));
    }

    public function test_export_pro_aktif_menghasilkan_komponen_react_dan_next(): void
    {
        $this->fixtures();
        DB::table('plans')->insert(['id' => 'PLN-000001', 'code' => 'pro', 'price' => 49000, 'is_active' => true]);
        DB::table('id_sequences')->insert(['prefix' => 'SUB', 'next_value' => 0]);
        $payments = new SimulatedPayments();
        $order = $payments->create('USR-A', ['request_id' => (string) Str::uuid(), 'payment_method' => 'qris',
            'billing_name' => 'Akun Uji', 'billing_email' => 'fixture@example.invalid']);
        $payments->resolve($order->reference, 'success');
        self::assertNotNull((new SimulatedSubscriptions())->current('USR-A'));
        $project = $this->project();
        foreach (['react' => 'src/App.jsx', 'next' => 'app/page.jsx'] as $format => $entry) {
            $response = (new ProjectExportController())($this->requestFor('USR-A'), $project['id'], $format);
            self::assertSame(200, $response->getStatusCode());
            ob_start();
            try { $response->sendContent();
            $bytes = ob_get_contents(); } finally { ob_end_clean(); }
            $path = tempnam(sys_get_temp_dir(), 'uig-zip-');
            try {
                file_put_contents($path, $bytes);
                $zip = new ZipArchive();
                self::assertTrue($zip->open($path));
                self::assertStringContainsString('export default function', $zip->getFromName($entry));
                self::assertIsArray(json_decode($zip->getFromName('package.json'), true, 512, JSON_THROW_ON_ERROR));
                $zip->close();
            } finally { unlink($path); }
        }
        DB::table('subscriptions')->where('user_id', 'USR-A')->update(['ends_at' => now()->subSecond()]);
        $denied = (new ProjectExportController())($this->requestFor('USR-A'), $project['id'], 'react');
        self::assertSame(403, $denied->getStatusCode());
    }

    public function test_sumber_edit_ai_memeriksa_revisi_pemilik_dan_jenis_desain(): void
    {
        $this->fixtures();
        $controller = new UserDraftController();
        $state = ['type' => 'portfolio',
            'application' => ['generationMode' => 'ai',
            'site_structure' => 'single_page',
            'aiMockup' => ['pages' => [['name' => 'Home', 'html' => '<h1>Judul</h1>']]]]];
        $draft = $controller->store($this->requestFor('USR-A', [
            'payload' => ['state' => $state], 'request_id' => (string) Str::uuid(),
        ]))->getData(true)['draft'];
        $source = new AiElementSource();
        $target = $source->load('USR-A', $draft['draft_id'], null, 1, 'Home');
        self::assertSame(['html' => '<h1>Judul</h1>', 'version' => 1, 'singleIndex' => 0,
            'namespace' => 'portfolio_single'], $target);
        $this->expectHttp(404, fn () => $source->load('USR-B', $draft['draft_id'], null, 1, 'Home'));
        $this->expectHttp(409, fn () => $source->load('USR-A', $draft['draft_id'], null, 2, 'Home'));
        $template = $this->draft();
        $this->expectHttp(403, fn () => $source->load('USR-A', $template['draft_id'], null, 1, 'Home'));
        try {
            $source->load('USR-A', $draft['draft_id'], null, 1, 'Tidak Ada');
            self::fail('Halaman yang tidak tersedia seharusnya ditolak.');
        } catch (\InvalidArgumentException $e) {
            self::assertSame('Halaman tidak tersedia.', $e->getMessage());
        }
    }

    public function test_penghapusan_proyek_dengan_riwayat_ekspor_ditolak(): void
    {
        $this->fixtures();
        $project = $this->project();
        DB::table('exports')->insert(['id' => 'EXP-000001', 'project_id' => $project['id']]);
        $this->expectHttp(409, fn () => (new ProjectController())->destroy($this->requestFor('USR-A'), $project['id']));
        self::assertTrue(DB::table('projects')->where('id', $project['id'])->exists());
        self::assertSame(1, DB::table('project_versions')->where('project_id', $project['id'])->count());
    }

    public function test_impor_proyek_lama_memperbaiki_nilai_tidak_valid_dan_mencegah_duplikasi(): void
    {
        $this->fixtures();
        $controller = new ProjectController();
        $data = ['projects' => [
            ['name' => 'Arsip', 'type' => 'tidak-valid', 'colors' => ['primary' => 'merah']],
            ['name' => 'Arsip'],
            'abaikan',
        ]];
        $result = $controller->importLegacy($this->requestFor('USR-A', $data))->getData(true)['projects'];
        self::assertCount(1, $result);
        self::assertSame('landing', $result[0]['type']);
        self::assertSame('#456B78', $result[0]['colors']['primary']);
        self::assertCount(0, $controller->importLegacy($this->requestFor('USR-A', $data))->getData(true)['projects']);
        self::assertSame(1, DB::table('projects')->where('user_id', 'USR-A')->count());
    }

    public function test_retry_simpan_proyek_mengembalikan_versi_yang_sama(): void
    {
        $this->fixtures();
        $controller = new ProjectController();
        $data = $this->projectData();
        $first = $controller->store($this->requestFor('USR-A', $data))->getData(true);
        $retry = $controller->store($this->requestFor('USR-A', $data))->getData(true);
        self::assertTrue($retry['replayed']);
        // MySQL dapat mengurutkan ulang key objek JSON ketika snapshot dibaca kembali.
        self::assertSame(MultipleDraftManager::fingerprint($first['project']), MultipleDraftManager::fingerprint($retry['project']));
        self::assertSame(1, DB::table('projects')->count());
        self::assertSame(1, DB::table('project_versions')->count());
        $data['name'] = 'Isi berbeda';
        $this->expectHttp(409, fn () => $controller->store($this->requestFor('USR-A', $data)));
    }

    public function test_hapus_semua_hanya_memengaruhi_proyek_akun_sendiri(): void
    {
        $this->fixtures();
        $this->project('USR-A');
        $other = $this->project('USR-B');
        $result = (new ProjectController())->destroyAll($this->requestFor('USR-A'))->getData(true);
        self::assertTrue($result['ok']);
        self::assertSame(0, DB::table('projects')->where('user_id', 'USR-A')->count());
        self::assertTrue(DB::table('projects')->where('id', $other['id'])->exists());
    }

    public function test_simpan_hasil_ai_yang_belum_lengkap_ditolak(): void
    {
        $this->fixtures();
        $data = $this->projectData();
        $data['application']['generationMode'] = 'ai';
        $data['application']['aiMockup'] = ['isGenerating' => true, 'generationComplete' => false];
        try {
            (new ProjectController())->store($this->requestFor('USR-A', $data));
            self::fail('Generasi yang belum selesai seharusnya ditolak.');
        } catch (ValidationException $exception) {
            self::assertArrayHasKey('application', $exception->errors());
        }
        self::assertSame(0, DB::table('projects')->count());
    }
}
