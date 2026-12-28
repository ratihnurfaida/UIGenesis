<?php

namespace Tests\Unit;

use App\Http\Controllers\ProjectExportController;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

final class ExportMarkupConversionTest extends TestCase
{
    public function test_component_conversion_separates_styles_and_removes_scripts_and_event_handlers(): void
    {
        $document = '<html><head><style>.card { color: red; }</style></head><body>'
            .'<label class="card" for="email" onclick="bad()">Email</label>'
            .'<input id="email" readonly><script>alert(1)</script></body></html>';
        $method = new ReflectionMethod(ProjectExportController::class, 'componentExportParts');
        $parts = $method->invoke(new ProjectExportController(), $document);

        self::assertSame('.card { color: red; }', $parts['css']);
        self::assertStringContainsString('className="card"', $parts['jsx']);
        self::assertStringContainsString('htmlFor="email"', $parts['jsx']);
        self::assertStringContainsString('readOnly', $parts['jsx']);
        self::assertStringContainsString('{"Email"}', $parts['jsx']);
        self::assertStringNotContainsString('onclick', $parts['jsx']);
        self::assertStringNotContainsString('<script', $parts['jsx']);
    }

    public function test_inline_styles_convert_to_react_properties_and_preserve_custom_properties(): void
    {
        $method = new ReflectionMethod(ProjectExportController::class, 'componentExportParts');
        $parts = $method->invoke(new ProjectExportController(), '<div style="font-size: 12px; --brand: blue; invalid; color: red">Hi</div>');
        self::assertStringContainsString('style={{"fontSize":"12px","--brand":"blue","color":"red"}}', $parts['jsx']);
        self::assertSame('', $parts['css']);
    }
}
