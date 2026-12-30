<?php
// Menguji konversi markup ekspor.

namespace Tests\Unit;

use App\Http\Controllers\ProjectExportController;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

final class ExportMarkupConversionTest extends TestCase
{
    public function test_blade_moves_container_rules_to_css_without_changing_them(): void
    {
        $method = new ReflectionMethod(ProjectExportController::class, 'externalizeBladeContainerCss');
        $css = '@container (max-width:900px){.card{display:grid}} @container (max-width:560px){.card{display:block}}';
        $assets = [];
        $result = $method->invokeArgs(new ProjectExportController(), ['<style>'.$css.'</style><p>Hi</p>', &$assets]);
        self::assertSame($css, $assets['assets/uigenesis-preview.css']);
        self::assertStringContainsString("{{ asset('assets/uigenesis-preview.css') }}", $result);
        self::assertStringContainsString('<p>Hi</p>', $result);
        $compiler = new \Illuminate\View\Compilers\BladeCompiler(new \Illuminate\Filesystem\Filesystem(), sys_get_temp_dir());
        self::assertStringContainsString('echo', $compiler->compileString($result));
        self::assertSame('<style>'.$css.'</style>', $compiler->compileString('<style>'.$css.'</style>'));
    }

    public function test_blade_keeps_context_dependent_css_inline(): void
    {
        $method = new ReflectionMethod(ProjectExportController::class, 'externalizeBladeContainerCss');
        $html = '<style>@container (width < 500px){.x{background:url(../image.png)}}</style>';
        $assets = [];
        self::assertSame($html, $method->invokeArgs(new ProjectExportController(), [$html, &$assets]));
        self::assertSame([], $assets);
    }

    public function test_important_inline_color_is_preserved_for_react_and_next_hydration(): void
    {
        $method = new ReflectionMethod(ProjectExportController::class, 'componentExportParts');
        $parts = $method->invoke(new ProjectExportController(), '<button style="color:#ffffff!important;background-color:#008800">Beli</button>');

        self::assertStringNotContainsString('!important', $parts['jsx']);
        self::assertStringContainsString('style={{"color":"#ffffff","backgroundColor":"#008800"}}', $parts['jsx']);
        self::assertStringContainsString('style.setProperty("color", "#ffffff", "important")', $parts['jsx']);
    }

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
