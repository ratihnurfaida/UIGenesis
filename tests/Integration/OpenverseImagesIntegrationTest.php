<?php
// Menguji alur integrasi dengan lingkungan terisolasi.

namespace Tests\Integration;

use App\Services\OpenverseClient;
use App\Services\OpenverseImages;
use App\Services\SafeImageDownloader;
use Illuminate\Http\Client\Factory;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Tests\Support\IsolatedMySqlTestCase;

require_once __DIR__.'/../Support/IsolatedMySqlTestCase.php';

// Pengganti pengunduh hanya mengembalikan byte fixture lokal.
final class FixtureImageDownloader extends SafeImageDownloader
{
    public int $calls = 0;
    public ?array $image = ['bytes' => 'fixture-image', 'extension' => 'jpg', 'width' => 1200, 'height' => 800];

    // Menyiapkan dan mengirim ZIP hasil ekspor.
    public function download(string $url): ?array
    {
        $this->calls++;
        return $this->image;
    }
}

final class OpenverseImagesIntegrationTest extends IsolatedMySqlTestCase
{
    private string $originalPublic;
    private FixtureImageDownloader $downloader;

    // Menyiapkan lingkungan pengujian.
    protected function setUp(): void
    {
        parent::setUp();
        $this->originalPublic = app()->publicPath();
        $public = storage_path('app/fixture-public-'.bin2hex(random_bytes(6)));
        File::ensureDirectoryExists($public);
        app()->usePublicPath($public);
        config(['design_images.cache_store' => 'array', 'design_images.client_id' => null,
            'design_images.client_secret' => null, 'design_images.search_enabled' => true,
            'design_images.requests_per_minute' => 100, 'design_images.requests_per_day' => 1000,
            'design_images.local_assets' => []]);
        Cache::store('array')->flush();
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(fn () => throw new \RuntimeException('HTTP tidak diizinkan tanpa fixture.'));
        $this->downloader = new FixtureImageDownloader();
        app()->instance(SafeImageDownloader::class, $this->downloader);
    }

    // Memulihkan lingkungan setelah pengujian.
    protected function tearDown(): void
    {
        if (isset($this->originalPublic)) {
            app()->usePublicPath($this->originalPublic);
            app()->forgetInstance(SafeImageDownloader::class);
            Http::swap(new Factory());
            Http::preventStrayRequests();
            Http::fake(fn () => throw new \RuntimeException('HTTP eksternal dilarang.'));
        }
        parent::tearDown();
    }

    private function candidate(array $overrides = []): array
    {
        return array_merge(['id' => 'fixture-1', 'title' => 'Coffee cafe interior',
            'url' => 'https://example.invalid/coffee.jpg', 'foreign_landing_url' => 'https://example.invalid/page',
            'license' => 'cc0', 'license_url' => 'https://creativecommons.org/publicdomain/zero/1.0/',
            'mature' => false, 'width' => 1200, 'height' => 800], $overrides);
    }

    // Aset dan metadata dimiliki satu pengguna dan dapat dipakai ulang setelah cache hilang.
    public function test_resolved_asset_is_owned_and_reused_after_cache_eviction(): void
    {
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(fn () => Http::response(['results' => [$this->candidate()]]));
        $images = new OpenverseImages(new OpenverseClient());
        $context = ['app_name' => 'Kopi', 'page' => 'Home'];
        $asset = $images->resolve($context, 'USR-A');
        self::assertSame('openverse', $asset['source']);
        self::assertSame('fixture-image', file_get_contents(public_path(parse_url($asset['url'], PHP_URL_PATH) ? ltrim(parse_url($asset['url'], PHP_URL_PATH), '/') : '')));
        self::assertNull($images->owned($asset['url'], 'USR-B'));
        self::assertSame($asset, $images->resolve($context, 'USR-A', $asset['url']));
        self::assertSame($asset, $images->resolve($context, 'USR-A'));
        Cache::store('array')->flush();
        self::assertSame($asset, $images->resolve($context, 'USR-A'));
        self::assertSame(1, $this->downloader->calls);
        self::assertSame(4, $images->metrics()['openverse']);
        self::assertSame(2, $images->searchMetrics()['requests']);
    }

    public function test_invalid_candidates_and_failed_download_fall_back_safely(): void
    {
        $asset = ['path' => 'assets/licensed-images/coffee.jpg', 'license' => 'CC0', 'categories' => ['coffee']];
        File::ensureDirectoryExists(public_path('assets/licensed-images'));
        File::put(public_path($asset['path']), 'local-fixture');
        config(['design_images.local_assets' => [$asset]]);
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(fn () => Http::response(['results' => [
            $this->candidate(['mature' => true]), $this->candidate(['width' => 100]),
            $this->candidate(['url' => 'http://example.invalid/x']),
            $this->candidate(['title' => 'Mountain lake']), $this->candidate(),
        ]]));
        $this->downloader->image = null;
        $images = new OpenverseImages();
        self::assertSame('local', $images->resolve(['app_name' => 'Kopi'], 'USR-A')['source']);
        self::assertSame(1, $this->downloader->calls);
        self::assertSame(1, $images->metrics()['local']);
        self::assertSame('local', $images->owned($asset['path'], 'USR-B')['source']);
        self::assertNull($images->owned('../assets/licensed-images/coffee.jpg', 'USR-A'));
        self::assertNull($images->resolve(['page' => 'Checkout'], 'USR-A'));
        self::assertSame(1, $images->metrics()['not_needed']);
    }

    public function test_unavailable_search_and_invalid_local_paths_remain_unresolved(): void
    {
        config(['design_images.local_assets' => [
            ['path' => '../secret.jpg', 'license' => 'CC0', 'categories' => ['coffee']],
            ['path' => 'assets/licensed-images/missing.jpg', 'license' => 'CC0', 'categories' => ['coffee']],
        ]]);
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(fn () => Http::response([], 429, ['Retry-After' => '60']));
        $images = new OpenverseImages();
        self::assertNull($images->resolve(['app_name' => 'Kopi'], 'USR-A'));
        self::assertSame(1, $images->metrics()['unresolved']);
        self::assertSame(1, $images->searchMetrics()['requests']);
        self::assertSame(0, $this->downloader->calls);
    }

    public function test_project_upload_is_only_reused_by_its_owner(): void
    {
        $path = 'uploads/uigenesis/USR-A/photo.jpg';
        File::ensureDirectoryExists(dirname(public_path($path)));
        File::put(public_path($path), 'fixture');
        $images = new OpenverseImages();
        self::assertSame('project', $images->owned($path, 'USR-A')['source']);
        self::assertNull($images->owned($path, 'USR-B'));
        self::assertSame('project', $images->resolve(['app_name' => 'Kopi'], 'USR-A', $path)['source']);
        self::assertSame(0, $this->downloader->calls);
    }

    public function test_square_and_tall_assets_follow_requested_shape(): void
    {
        $candidate = $this->candidate(['id' => 'square', 'width' => 800, 'height' => 800]);
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(function () use (&$candidate) { return Http::response(['results' => [$candidate]]); });
        $images = new OpenverseImages();
        $this->downloader->image = ['bytes' => 'square', 'extension' => 'png', 'width' => 800, 'height' => 800];
        $square = $images->resolve(['app_name' => 'Kopi', 'image_shape' => 'square'], 'USR-A');
        self::assertSame(800, $square['metadata']['height']);
        $candidate = $this->candidate(['id' => 'tall', 'width' => 700, 'height' => 1000]);
        $this->downloader->image = ['bytes' => 'tall', 'extension' => 'png', 'width' => 700, 'height' => 1000];
        $tall = $images->resolve(['app_name' => 'Kopi', 'image_shape' => 'tall'], 'USR-A');
        self::assertSame(1000, $tall['metadata']['height']);
        self::assertNotSame($square['url'], $tall['url']);
    }
}
