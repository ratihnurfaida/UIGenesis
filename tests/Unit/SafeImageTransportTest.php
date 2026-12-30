<?php
// Menguji pengiriman gambar yang aman.

namespace Tests\Unit;

use App\Services\SafeImageDownloader;
use PHPUnit\Framework\Attributes\PreserveGlobalState;
use PHPUnit\Framework\Attributes\RunInSeparateProcess;
use Tests\Support\FakeImageTransport;
use Tests\Support\IsolatedConfigTestCase;

require_once __DIR__.'/../Support/IsolatedConfigTestCase.php';

final class SafeImageTransportTest extends IsolatedConfigTestCase
{
    // Transport dan DNS tiruan hanya berlaku di proses anak, tanpa jaringan nyata.
    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_pinned_download_validates_redirects_size_and_image(): void
    {
        if (!extension_loaded('curl') || !function_exists('imagecreatetruecolor')) {
            self::markTestSkipped('cURL dan GD diperlukan untuk pengujian transport.');
        }
        self::assertFalse(class_exists(\GuzzleHttp\Client::class, false), 'Transport asli sudah dimuat.');
        require_once __DIR__.'/../Support/FakeImageTransport.php';
        self::assertTrue(class_alias(FakeImageTransport::class, \GuzzleHttp\Client::class));
        $image = imagecreatetruecolor(640, 480);
        ob_start();
        imagepng($image);
        $bytes = ob_get_clean();
        config(['design_images.max_bytes' => 8000000]);
        FakeImageTransport::$responses = [[302, ['Location' => '/final'], ''], [200, [], $bytes]];
        $downloader = new SafeImageDownloader();
        $result = $downloader->download('https://image.example/start');
        self::assertSame('png', $result['extension']);
        self::assertSame(640, $result['width']);
        self::assertSame(['GET', 'https://image.example/final', ['image.example:443:93.184.216.34']], FakeImageTransport::$requests[1]);
        FakeImageTransport::$responses = [[200, [], $bytes]];
        self::assertSame('png', $downloader->download('https://dual.example/photo')['extension']);
        self::assertSame(['GET', 'https://dual.example/photo', ['dual.example:443:93.184.216.34']], FakeImageTransport::$requests[2]);

        foreach (['https://private.example/a', 'https://ipv6.example/a', 'https://missing.example/a'] as $url) {
            self::assertNull($downloader->download($url));
        }
        FakeImageTransport::$responses = [[302, ['Location' => 'https://private.example/a'], '']];
        self::assertNull($downloader->download('https://image.example/start'));
        FakeImageTransport::$responses = [[302, [], '']];
        self::assertNull($downloader->download('https://image.example/start'));
        FakeImageTransport::$responses = [[500, [], '']];
        self::assertNull($downloader->download('https://image.example/start'));
        FakeImageTransport::$responses = [[200, ['Content-Length' => '9000000'], '']];
        self::assertNull($downloader->download('https://image.example/start'));
        FakeImageTransport::$responses = [[200, [], 'not an image']];
        self::assertNull($downloader->download('https://image.example/start'));
        FakeImageTransport::$responses = array_fill(0, 4, [302, ['Location' => '/loop'], '']);
        self::assertNull($downloader->download('https://image.example/start'));
    }
}
