<?php
// Menguji dan menerapkan perubahan elemen desain.

namespace Tests\Unit;

use App\Support\AiElementPatch;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class AiElementPatchTest extends TestCase
{
    public function test_formatted_heading_preserves_individual_text_slots(): void
    {
        $html = '<h1>Belanja <em>lebih mudah</em><br><strong>hari ini</strong></h1>';
        $target = AiElementPatch::target($html, [0], 'h1', 'uig_demo_h1-0', 'demo', null);
        self::assertSame(['Belanja', 'lebih mudah', 'hari ini'], $target['headingParts']);
        $patch = AiElementPatch::validateTarget(['text' => ['Temukan', 'produk baru', 'sekarang'],
            'styles' => []], $target);
        self::assertSame(['Temukan', 'produk baru', 'sekarang'], $patch['text']);
        $this->expectException(InvalidArgumentException::class);
        AiElementPatch::validateTarget(['text' => ['Temukan'], 'styles' => []], $target);
    }

    public function test_heading_with_interactive_children_is_not_rewritten_as_plain_text(): void
    {
        $target = AiElementPatch::target('<h1>Judul <a href="#more">Lanjut</a></h1>', [0], 'h1', 'uig_demo_h1-0', 'demo', null);
        self::assertFalse($target['textEditable']);
        self::assertArrayNotHasKey('headingParts', $target);
    }

    public function test_identifies_a_leaf_without_modifying_the_page(): void
    {
        $html = '<main><h1> Halo   dunia </h1><p>Bagian lain</p></main>';
        $target = AiElementPatch::target($html, [0, 0], 'h1', 'uig_demo_Home_main-0_h1-0', 'demo_Home', null);
        self::assertSame(['tag' => 'h1', 'text' => 'Halo dunia', 'textEditable' => true], $target);
        self::assertStringContainsString('<p>Bagian lain</p>', $html);
    }

    public function test_accepts_persisted_id_and_single_page_identity(): void
    {
        $html = '<section><p data-uig-editor-id="saved">Teks</p></section>';
        self::assertSame('Teks', AiElementPatch::target($html, [0, 0], 'p', 'saved', 'demo_single', 2)['text']);
        $html = '<section><p>Teks</p></section>';
        self::assertSame('Teks', AiElementPatch::target($html, [0, 0], 'p', 'uig_demo_single_main-1_section-2_section-0_p-0', 'demo_single', 2)['text']);
    }

    #[DataProvider('invalidTargets')]
    public function test_rejects_invalid_targets(string $html, array $path, string $tag, string $id): void
    {
        $this->expectException(InvalidArgumentException::class);
        AiElementPatch::target($html, $path, $tag, $id, 'demo', null);
    }

    public static function invalidTargets(): array
    {
        return [
            'duplicate identity' => ['<p data-uig-editor-id="x">A</p><p data-uig-editor-id="x">B</p>', [0], 'p', 'x'],
            'wrong identity' => ['<p>A</p>', [0], 'p', 'other'],
            'wrong tag' => ['<p>A</p>', [0], 'h1', 'uig_demo_p-0'],
            'script' => ['<script>alert(1)</script>', [0], 'script', 'uig_demo_script-0'],
            'svg descendant' => ['<svg><a>Link</a></svg>', [0, 0], 'a', 'uig_demo_svg-0_a-0'],
            'missing path' => ['<p>A</p>', [2], 'p', 'other'],
        ];
    }

    public function test_nested_elements_allow_only_styles_without_replacing_children(): void
    {
        $target = AiElementPatch::target('<section><h2>Judul</h2></section>', [0], 'section', 'uig_demo_section-0', 'demo', null);
        self::assertFalse($target['textEditable']);
        self::assertSame('', $target['text']);
        self::assertSame('#123456', AiElementPatch::validate(['text' => null, 'styles' => [
            ['property' => 'color', 'value' => '#123456'],
        ]], $target['textEditable'])['styles'][0]['value']);
        $this->expectException(InvalidArgumentException::class);
        AiElementPatch::validate(['text' => 'Hapus anak', 'styles' => []], $target['textEditable']);
    }

    public function test_normalizes_a_bounded_structured_patch(): void
    {
        $patch = AiElementPatch::validate(['text' => 'Judul baru', 'styles' => [
            ['property' => 'color', 'value' => '#AABBCC'],
            ['property' => 'font-size', 'value' => '32px'],
            ['property' => 'border-radius', 'value' => '12px'],
        ]], true);
        self::assertSame('Judul baru', $patch['text']);
        self::assertSame('#aabbcc', $patch['styles'][0]['value']);
        self::assertSame('12px', $patch['styles'][2]['value']);
    }

    public function test_context_styles_are_bounded_and_normalized(): void
    {
        self::assertSame(['color' => '#abcdef', 'font-size' => '24px'],
            AiElementPatch::contextStyles(['color' => '#ABCDEF', 'font-size' => '24px']));
        $this->expectException(InvalidArgumentException::class);
        AiElementPatch::contextStyles(['background-color' => 'url(https://example.test)']);
    }

    #[DataProvider('invalidPatches')]
    public function test_rejects_unsafe_or_unbounded_patches(array $patch, bool $editable): void
    {
        $this->expectException(InvalidArgumentException::class);
        AiElementPatch::validate($patch, $editable);
    }

    public static function invalidPatches(): array
    {
        return [
            'markup' => [['text' => '<script>alert(1)</script>', 'styles' => []], true],
            'image text' => [['text' => 'x', 'styles' => []], false],
            'global CSS' => [['text' => null, 'styles' => [['property' => 'body', 'value' => 'red']]], true],
            'URL' => [['text' => null, 'styles' => [['property' => 'color', 'value' => 'url(x)']]], true],
            'oversize' => [['text' => null, 'styles' => [['property' => 'font-size', 'value' => '9999px']]], true],
            'duplicate property' => [['text' => null,
            'styles' => [['property' => 'color',
            'value' => '#112233'], ['property' => 'color',
            'value' => '#445566']]], true],
            'empty' => [['text' => null, 'styles' => []], true],
            'extra operation' => [['text' => 'A', 'styles' => [], 'selector' => 'body'], true],
        ];
    }
}
