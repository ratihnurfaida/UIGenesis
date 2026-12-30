<?php
// Menguji perubahan di dalam section terpilih.

namespace Tests\Unit;

use App\Support\AiSectionPatch;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class AiSectionPatchTest extends TestCase
{
    private function section(): array
    {
        $html = '<header><nav>Menu</nav></header><section class="hero"><h1>Judul</h1><p>Isi</p></section>'
            .'<section class="product-grid"><h2>Produk</h2></section><section class="pricing"><h2>Harga</h2></section>';
        return AiSectionPatch::target($html, [1], 'section', 'uig_demo_Home_section-1', 'demo_Home', null);
    }

    public function test_scopes_context_to_the_selected_section(): void
    {
        $section = $this->section();
        self::assertSame('hero', $section['kind']);
        self::assertSame(['section', 'h1', 'p'], array_column($section['nodes'], 'tag'));
        self::assertSame('Judul', $section['nodes'][1]['text']);
        self::assertArrayNotHasKey('text', $section['nodes'][0]);
        self::assertTrue($section['complete']);
        self::assertStringNotContainsString('Harga', json_encode($section['nodes']));
    }

    #[DataProvider('sectionKinds')]
    public function test_identifies_product_and_pricing_sections(string $kind): void
    {
        $target = AiSectionPatch::target('<section class="'.$kind.'"><h2>Judul</h2></section>',
            [0], 'section', 'uig_demo_section-0', 'demo', null);
        self::assertSame($kind, $target['kind']);
    }

    public static function sectionKinds(): array { return [['product-grid'], ['pricing']]; }

    public function test_product_card_is_scoped_in_a_single_page_design(): void
    {
        $html = '<div class="product-card"><h2>Produk</h2><button>Beli</button></div><p>Di luar</p>';
        $target = AiSectionPatch::target($html, [0], 'div',
            'uig_demo_single_main-1_section-2_div-0', 'demo_single', 2);
        self::assertSame('product-card', $target['kind']);
        self::assertSame(['div', 'h2', 'button'], array_column($target['nodes'], 'tag'));
        self::assertStringNotContainsString('Di luar', json_encode($target['nodes']));
    }

    public function test_validates_text_style_and_scoped_reordering(): void
    {
        $target = $this->section();
        $root = $target['nodes'][0]['id'];
        $heading = $target['nodes'][1]['id'];
        $paragraph = $target['nodes'][2]['id'];
        $ops = [
            ['type' => 'text', 'target' => $heading, 'property' => '', 'value' => 'Judul baru'],
            ['type' => 'style', 'target' => $root, 'property' => 'display', 'value' => 'flex'],
            ['type' => 'style', 'target' => $root, 'property' => 'flex-wrap', 'value' => 'wrap'],
            ['type' => 'style', 'target' => $heading, 'property' => 'color', 'value' => '#AABBCC'],
            ['type' => 'move', 'target' => $paragraph, 'property' => '', 'value' => $heading],
        ];
        $result = AiSectionPatch::validate(['operations' => $ops], $target);
        self::assertSame('#aabbcc', $result['operations'][3]['value']);
        self::assertSame('Judul baru', $result['operations'][0]['value']);
        self::assertCount(5, $result['operations']);
    }

    #[DataProvider('invalidOperations')]
    public function test_rejects_unsafe_operations(array $operations): void
    {
        $this->expectException(InvalidArgumentException::class);
        AiSectionPatch::validate(['operations' => $operations], $this->section());
    }

    public static function invalidOperations(): array
    {
        $heading = 'uig_demo_Home_section-1_h1-0';
        $root = 'uig_demo_Home_section-1';
        $op = fn ($type, $target, $property, $value) => compact('type', 'target', 'property', 'value');
        return [
            'other section' => [[$op('text', 'uig_demo_Home_section-2_h2-0', '', 'X')]],
            'script text' => [[$op('text', $heading, '', '<script>alert(1)</script>')]],
            'container text' => [[$op('text', $root, '', 'X')]],
            'global CSS' => [[$op('style', $heading, 'body', 'red')]],
            'CSS URL' => [[$op('style', $heading, 'color', 'url(x)')]],
            'event handler' => [[$op('style', $heading, 'onclick', 'alert(1)')]],
            'fixed width' => [[$op('style', $root, 'width', '1200px')]],
            'nowrap' => [[$op('style', $root, 'flex-wrap', 'nowrap')]],
            'unwrapped flex' => [[$op('style', $root, 'display', 'flex')]],
            'outside move' => [[$op('move', $heading, '', 'another')]],
            'root move' => [[$op('move', $root, '', $heading)]],
            'root order' => [[$op('style', $root, 'order', '2')]],
            'duplicate' => [[$op('text', $heading, '', 'A'), $op('text', $heading, '', 'B')]],
            'empty' => [[]],
            'too many' => [array_fill(0, 17, $op('text', $heading, '', 'A'))],
        ];
    }

    public function test_rejects_duplicate_ids_and_non_section_targets(): void
    {
        foreach ([
            ['<section data-uig-editor-id="x"><p data-uig-editor-id="x">A</p></section>', [0], 'section', 'x'],
            ['<main><p>A</p></main>', [0], 'main', 'uig_demo_main-0'],
            ['<section><p>A</p></section>', [0], 'section', 'wrong'],
        ] as [$html, $path, $tag, $id]) {
            try { AiSectionPatch::target($html, $path, $tag, $id, 'demo', null);
            self::fail('Target should be rejected'); }
            catch (InvalidArgumentException) { self::assertTrue(true); }
        }
    }

    public function test_single_page_and_truncated_sections_do_not_allow_moves(): void
    {
        $html = '<section>'.str_repeat('<p>Isi</p>', 45).'</section>';
        $target = AiSectionPatch::target($html, [0], 'section', 'uig_demo_single_main-1_section-2_section-0', 'demo_single', 2);
        self::assertFalse($target['complete']);
        $this->expectException(InvalidArgumentException::class);
        AiSectionPatch::validate(['operations' => [['type' => 'move', 'target' => $target['nodes'][1]['id'],
            'property' => '', 'value' => $target['nodes'][2]['id']]]], $target);
    }
}
