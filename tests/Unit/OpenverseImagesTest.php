<?php
// Menguji gambar Openverse dan aset lokal.

namespace Tests\Unit;

use App\Services\OpenverseImages as Images;
use App\Services\SafeImageDownloader;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\IsolatedConfigTestCase;

require_once __DIR__.'/../Support/IsolatedConfigTestCase.php';

final class OpenverseImagesTest extends IsolatedConfigTestCase
{
    // Pemilihan topik dan bentuk gambar mengikuti konteks halaman.
    #[DataProvider('contexts')]
    public function test_query_and_topic_follow_design_context(array $context, string $query, string $topic): void
    {
        self::assertSame($query, Images::query($context));
        self::assertSame($topic, Images::topic($context));
    }

    public static function contexts(): array
    {
        return [
            [['app_name' => 'Kopi Pagi',
                'prompt' => 'latte',
                'page' => 'Produk'], 'coffee cafe latte product', 'coffee'],
            [['app_name' => 'Fashion Studio'], 'fashion clothing', 'fashion'],
            [['app_name' => 'Travel Bali'], 'travel destination', 'travel'],
            [['app_name' => 'Sekolah'], 'classroom learning', 'education'],
            [['app_name' => 'Skincare'], 'skincare cosmetics', 'wellness'],
            [['app_name' => 'Yoga'], 'fitness wellness', 'wellness'],
            [['app_name' => 'Restoran'], 'restaurant food', 'restaurant'],
            [['app_name' => 'Fotografi'], 'photography camera', 'portfolio'],
            [['category' => 'commerce', 'prompt' => 'none'], 'retail product display', 'commerce'],
            [['category' => 'education'], 'students learning classroom', 'education'],
            [['category' => 'wellness'], 'wellness studio', 'wellness'],
            [['category' => 'portfolio'], 'creative studio workspace', 'portfolio'],
            [['category' => 'content'], 'editorial workspace', 'content'],
            [['prompt' => 'beautiful modern mountain sunset landscape'], 'mountain sunset landscape', ''],
            [[], '', ''],
        ];
    }

    public function test_image_requirements_and_shapes(): void
    {
        self::assertFalse(Images::wantsImage(['page' => 'Checkout']));
        self::assertFalse(Images::wantsImage(['app_name' => 'Admin Panel']));
        self::assertFalse(Images::wantsImage(['prompt' => ' NONE ']));
        self::assertTrue(Images::wantsImage(['page' => 'Home', 'prompt' => 'coffee']));
        self::assertSame('square', Images::shape('Product Detail'));
        self::assertSame('wide', Images::shape('Home'));
        self::assertSame('tall', Images::shapeForPage(['name' => 'Home',
            'html' => '<div class="portrait-frame"><img src="x"></div>']));
        self::assertSame('square', Images::shapeForPage(['html' => '<div class="aspect-square"><img></div>']));
        self::assertSame('wide', Images::shapeForPage(['html' => '<div class="aspect-video"><img></div>']));
        self::assertSame('square', Images::shapeForPage(['name' => 'Product', 'html' => '<p>No image</p>']));
    }

    public function test_url_relevance_and_license_validation(): void
    {
        self::assertTrue(Images::httpsUrl('https://example.invalid/photo.jpg'));
        foreach (['http://example.invalid/x', 'https://user:pass@example.invalid/x', '', null] as $url) {
            self::assertFalse(Images::httpsUrl($url));
        }
        self::assertTrue(Images::relevant('coffee cafe', ['tags' => [['name' => 'Coffee beans']]]));
        self::assertFalse(Images::relevant('coffee cafe', ['title' => 'Mountain lake']));
        $cc0 = ['license' => 'cc0', 'license_url' => 'https://creativecommons.org/publicdomain/zero/1.0/'];
        $by = ['license' => 'by',
            'license_url' => 'https://creativecommons.org/licenses/by/4.0/',
            'creator' => 'Fixture'];
        self::assertTrue(Images::validLicense($cc0, 'cc0'));
        self::assertTrue(Images::validLicense($by, 'by'));
        self::assertFalse(Images::validLicense(array_merge($by, ['creator' => '']), 'by'));
        self::assertFalse(Images::validLicense(array_merge($cc0, ['license_url' => 'https://example.invalid']), 'cc0'));
        self::assertFalse(Images::validLicense($cc0, 'by'));
    }

    // Unduhan ditolak sebelum akses jaringan untuk alamat yang tidak aman.
    public function test_downloader_rejects_unsafe_urls_and_invalid_images(): void
    {
        $downloader = new SafeImageDownloader();
        foreach (['http://example.invalid/a', 'https://127.0.0.1/a', 'https://localhost/a',
            'https://user@example.invalid/a', 'https://example.invalid:8443/a'] as $url) {
            self::assertNull($downloader->download($url));
        }
        self::assertNull(SafeImageDownloader::inspect(''));
        self::assertNull(SafeImageDownloader::inspect('not an image'));
    }

    public function test_image_inspection_checks_dimensions_and_byte_limit(): void
    {
        if (!function_exists('imagecreatetruecolor')) self::markTestSkipped('GD tidak tersedia.');
        $image = imagecreatetruecolor(640, 480);
        ob_start();
        imagepng($image);
        $bytes = ob_get_clean();
        $result = SafeImageDownloader::inspect($bytes);
        self::assertSame(['bytes' => $bytes, 'extension' => 'png', 'width' => 640, 'height' => 480], $result);
        config(['design_images.max_bytes' => strlen($bytes) - 1]);
        self::assertNull(SafeImageDownloader::inspect($bytes));
        $small = imagecreatetruecolor(100, 100);
        ob_start();
        imagepng($small);
        $smallBytes = ob_get_clean();
        config(['design_images.max_bytes' => 8000000]);
        self::assertNull(SafeImageDownloader::inspect($smallBytes));
    }
}
