<?php
// Menguji fragmen desain hasil generate.

namespace Tests\Unit;

use App\Http\Controllers\AiMockupController;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

final class GeneratedDesignFragmentTest extends TestCase
{
    #[DataProvider('fragments')]
    public function test_fragment_must_contain_design_content_not_dashboard_or_scripts(string $html, bool $expected): void
    {
        $method = new ReflectionMethod(AiMockupController::class, 'isDesignFragment');
        self::assertSame($expected, $method->invoke(new AiMockupController(), $html));
    }

    public static function fragments(): array
    {
        return [
            'valid' => ['<section><h1>Katalog</h1></section>', true],
            'empty' => ['', false],
            'script only' => ['<script>location.href="/dashboard"</script>', false],
            'dashboard' => ['<div id="view-generator"><div id="generatorFlow">Buat desain</div></div>', false],
        ];
    }
}
