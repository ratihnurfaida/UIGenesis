<?php
// Menguji utilitas desain.

namespace Tests\Unit;

use App\Http\Controllers\AiMockupController;
use App\Http\Controllers\ProjectController;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

final class DesignHelperTest extends TestCase
{
    public function test_html_preview_removes_active_elements_and_keeps_only_main_image(): void
    {
        $method = new ReflectionMethod(AiMockupController::class, 'sanitizeHtml');
        $html = '<html><body><script>alert(1)</script><p onclick="bad()" style="color:red">Hello</p>'
            .'<a href="https://example.com" target="_blank">Link</a>'
            .'<img src="other.jpg"><img src="{{AI_IMAGE}}"></body></html>';
        $result = $method->invoke(new AiMockupController(), $html);
        self::assertStringNotContainsString('<script', $result);
        self::assertStringNotContainsString('onclick', $result);
        self::assertStringNotContainsString('style=', $result);
        self::assertStringNotContainsString('target=', $result);
        self::assertStringContainsString('href="#"', $result);
        self::assertStringContainsString('{{AI_IMAGE}}', $result);
        self::assertStringContainsString('ug-thumb-placeholder', $result);
        self::assertStringNotContainsString('other.jpg', $result);
    }

    public function test_css_preview_normalizes_layout_and_removes_external_imports(): void
    {
        $method = new ReflectionMethod(AiMockupController::class, 'sanitizeCss');
        $css = '@import "https://example.com/x.css"; .hero{width:100vw;height:100vh;position:fixed;background:url(https://example.com/a)}';
        $result = $method->invoke(new AiMockupController(), $css);
        self::assertStringNotContainsString('@import', $result);
        self::assertStringNotContainsString('https://', $result);
        self::assertStringContainsString('width:100%', $result);
        self::assertStringContainsString('min-height:420px', $result);
        self::assertStringContainsString('position:static', $result);
        self::assertStringContainsString('background:none', $result);
    }

    public function test_legacy_payload_falls_back_for_invalid_settings_and_preserves_valid_colors(): void
    {
        $method = new ReflectionMethod(ProjectController::class, 'legacyPayload');
        $result = $method->invoke(new ProjectController(), [
            'name' => 'Contoh', 'type' => 'unknown', 'mode' => 'invalid', 'radius' => 'invalid',
            'colors' => ['primary' => '#ABCDEF', 'accent' => 'bad'], 'created' => 123,
        ]);
        self::assertSame('landing', $result['type']);
        self::assertSame('light', $result['mode']);
        self::assertSame('rounded', $result['radius']);
        self::assertSame('#ABCDEF', $result['colors']['primary']);
        self::assertSame('#D28D6E', $result['colors']['accent']);
        self::assertSame(123, $result['created']);
    }

    public function test_legacy_payload_bounds_names_and_retains_supported_type(): void
    {
        $method = new ReflectionMethod(ProjectController::class, 'legacyPayload');
        $result = $method->invoke(new ProjectController(), ['name' => str_repeat('é', 130),
            'type' => 'portfolio',
            'created' => 1]);
        self::assertSame(120, mb_strlen($result['name']));
        self::assertSame(80, mb_strlen($result['brand']));
        self::assertSame('portfolio', $result['type']);
    }
}
