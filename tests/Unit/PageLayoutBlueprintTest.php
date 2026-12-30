<?php
// Menguji panduan tata letak halaman desain.

namespace Tests\Unit;

use App\Support\PageLayoutBlueprint;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class PageLayoutBlueprintTest extends TestCase
{
    public function test_catalog_has_consistent_unique_ids_and_structural_requirements(): void
    {
        $catalog = PageLayoutBlueprint::catalog();
        self::assertNotEmpty($catalog);
        foreach ($catalog as $id => $layout) {
            self::assertSame($id, $layout['id']);
            self::assertNotEmpty($layout['required_components']);
            self::assertNotEmpty($layout['signals']);
        }
    }

    public static function pageLayouts(): array
    {
        return [
            'home' => ['Home', 'commerce', 'split-hero-showcase'],
            'content home' => ['Beranda', 'content', 'editorial-magazine-feed'],
            'dashboard' => ['Dashboard', 'productivity', 'sidebar-kpi-dashboard'],
            'cart' => ['Keranjang', 'commerce', 'asymmetric-cart-summary'],
            'checkout' => ['Checkout', 'commerce', 'stepper-checkout-form'],
            'detail' => ['Detail Produk', 'commerce', 'split-product-detail'],
            'catalog' => ['Product', 'commerce', 'filter-catalog-grid'],
            'profile' => ['Profil', 'commerce', 'tabbed-profile-settings'],
            'blog' => ['Blog', 'content', 'editorial-magazine-feed'],
            'calendar' => ['Jadwal', 'productivity', 'calendar-schedule-grid'],
        ];
    }

    #[DataProvider('pageLayouts')]
    public function test_page_names_select_the_primary_layout(string $page, string $category, string $expected): void
    {
        $result = PageLayoutBlueprint::assignForPages([$page], $category, 'modern', [], 7);
        self::assertSame($expected, $result[0]['id']);
        self::assertSame($page, $result[0]['page_name']);
        self::assertSame(7926, $result[0]['page_seed']);
    }

    public function test_assignments_are_repeatable_and_avoid_reusing_layouts_when_possible(): void
    {
        $pages = ['Home', 'Dashboard', 'Dashboard', 'Unknown'];
        $first = PageLayoutBlueprint::assignForPages($pages, 'commerce', 'modern', [], -5);
        self::assertSame($first, PageLayoutBlueprint::assignForPages($pages, 'commerce', 'modern', [], -5));
        self::assertCount(4, array_unique(array_column($first, 'id')));
        self::assertSame([0, 1, 2, 3], array_column($first, 'page_index'));
        self::assertSame([], PageLayoutBlueprint::assignForPages([], 'commerce', 'modern', [], 0));
    }

    public function test_relevant_features_are_selected_before_rotating_fallbacks(): void
    {
        $features = ['Search', 'Filter kategori', 'Keranjang', 'Pembayaran'];
        $result = PageLayoutBlueprint::assignForPages(['Product', 'Cart', 'Checkout', 'Other'], 'commerce', 'modern', $features, 0);
        self::assertSame(['Search', 'Filter kategori'], $result[0]['relevant_features']);
        self::assertSame(['Keranjang'], $result[1]['relevant_features']);
        self::assertSame(['Pembayaran'], $result[2]['relevant_features']);
        self::assertSame(['Pembayaran', 'Search', 'Filter kategori'], $result[3]['relevant_features']);
    }

    public function test_inspection_reports_missing_structural_signals(): void
    {
        $layout = ['id' => 'fixture',
            'signals' => ['aside', 'table', 'form_controls', 'details', 'multi_articles', 'multi_sections']];
        $result = PageLayoutBlueprint::inspectDiversity($layout, '<main><p>Hello</p></main>', '', []);
        self::assertFalse($result['ok']);
        self::assertStringContainsString('fixture', $result['reason']);
        foreach (['<aside>', '<table>', '<form>', '<details>', '<article>', '<section>'] as $missing) {
            self::assertStringContainsString($missing, $result['reason']);
        }
        self::assertSame('<main <p </p </main', $result['skeleton']);
    }

    public function test_inspection_accepts_required_structure_and_detects_repeated_skeletons(): void
    {
        $layout = ['id' => 'fixture',
            'signals' => ['aside', 'table', 'form_controls', 'details', 'multi_articles', 'multi_sections']];
        $html = '<main><aside></aside><section><article></article><article></article><article></article></section><section><form><input></form><table></table><details></details></section></main>';
        $accepted = PageLayoutBlueprint::inspectDiversity($layout, $html, '', []);
        self::assertTrue($accepted['ok']);
        self::assertSame('', $accepted['reason']);
        $duplicate = PageLayoutBlueprint::inspectDiversity($layout, $html, '', [
            ['name' => 'Home', 'layout_id' => 'previous', 'skeleton' => $accepted['skeleton']],
        ]);
        self::assertFalse($duplicate['ok']);
        self::assertStringContainsString('100%', $duplicate['reason']);
        self::assertStringContainsString('Home', $duplicate['reason']);
    }

    public function test_skeleton_ignores_text_attributes_and_caps_tag_count(): void
    {
        self::assertSame('<div <p </p </div', PageLayoutBlueprint::extractSkeleton('<DIV class="x"><p>Hello</p></DIV>'));
        self::assertSame('', PageLayoutBlueprint::extractSkeleton('plain text'));
        self::assertCount(120, explode(' ', PageLayoutBlueprint::extractSkeleton(str_repeat('<p>', 130))));
    }
}
