<?php
// Menguji pembersihan HTML mockup.

namespace Tests\Unit;

use App\Http\Controllers\AiMockupController;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

final class MockupSanitizationTest extends TestCase
{
    public function test_html_menghapus_script_event_dan_tautan_eksternal(): void
    {
        $method = new ReflectionMethod(AiMockupController::class, 'sanitizeHtml');
        $html = $method->invoke(new AiMockupController(), '<body><h1 onclick="alert(1)" style="color:red">Halo</h1>'
            .'<script>alert(1)</script><a href="https://example.invalid" target="_blank">Buka</a>'
            .'<a href="#detail">Detail</a></body>');
        self::assertStringContainsString('<h1>Halo</h1>', $html);
        self::assertStringNotContainsString('script', $html);
        self::assertStringNotContainsString('onclick', $html);
        self::assertStringNotContainsString('example.invalid', $html);
        self::assertStringContainsString('href="#detail"', $html);
    }

    public function test_css_menghapus_impor_url_dan_memperbaiki_ukuran_canvas(): void
    {
        $method = new ReflectionMethod(AiMockupController::class, 'sanitizeCss');
        $css = $method->invoke(new AiMockupController(), '@import "https://example.invalid/a.css";'
            .'.x{position:fixed;width:100vw;height:100vh;background:url(https://example.invalid/a);margin-left:-20px}');
        self::assertStringNotContainsString('@import', $css);
        self::assertStringNotContainsString('url(', $css);
        self::assertStringContainsString('position:static', $css);
        self::assertStringContainsString('width:100%', $css);
        self::assertStringContainsString('min-height:420px', $css);
        self::assertStringNotContainsString('margin-left:-', $css);
    }
}
