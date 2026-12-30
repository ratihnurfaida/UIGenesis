<?php
// Menguji alur permintaan Midtrans.

namespace Tests\Unit;

use App\Support\MidtransCoreApi;
use App\Support\MockupPaletteUsage;
use Illuminate\Http\Client\Factory;
use Illuminate\Support\Facades\Http;
use Tests\Support\IsolatedConfigTestCase;

require_once __DIR__.'/../Support/IsolatedConfigTestCase.php';

final class MidtransCoreWorkflowTest extends IsolatedConfigTestCase
{
    // Menyiapkan lingkungan pengujian.
    protected function setUp(): void
    {
        parent::setUp();
        config(['midtrans' => ['is_production' => false, 'core_api_base_url' => 'https://api.sandbox.midtrans.com',
            'server_key' => 'fixture-key'], 'plans.pro.price' => 49000]);
        Http::swap(new Factory());
        Http::preventStrayRequests();
    }

    public function test_status_retries_only_non_notification_requests(): void
    {
        $calls = 0;
        Http::fake(function () use (&$calls) { $calls++; return Http::response(['error' => 'private'], 503); });
        $api = new MidtransCoreApi();
        $reference = 'MID-'.str_repeat('A', 26);
        try { $api->status($reference, true);
        self::fail('Status gagal diterima.'); }
        catch (\RuntimeException $e) { self::assertStringNotContainsString('private', $e->getMessage()); }
        self::assertSame(1, $calls);
        try { $api->status($reference);
        self::fail('Status gagal diterima.'); }
        catch (\RuntimeException $e) { self::assertStringContainsString('Sandbox', $e->getMessage()); }
        self::assertSame(4, $calls);
    }

    public function test_invalid_reference_and_provider_are_rejected_before_http(): void
    {
        $calls = 0;
        Http::fake(function () use (&$calls) { $calls++; return Http::response([]); });
        $api = new MidtransCoreApi();
        foreach ([fn () => $api->chargeBank('MVA-'.str_repeat('A', 26), 'other', 'Uji', 'uji@example.invalid'),
            fn () => $api->chargeWallet('MEW-'.str_repeat('A', 26), 'other', 'Uji', 'uji@example.invalid'),
            fn () => $api->status('../invalid')] as $action) {
            try { $action();
            self::fail('Referensi atau metode diterima.'); }
            catch (\RuntimeException $e) { self::assertStringContainsString('tidak valid', $e->getMessage()); }
        }
        self::assertSame(0, $calls);
    }

    public function test_palette_references_require_background_text_and_accent_or_primary(): void
    {
        self::assertTrue(MockupPaletteUsage::referencesPalette('color:var(--text);background:var(--background);border:var(--accent)'));
        self::assertFalse(MockupPaletteUsage::referencesPalette('color:var(--text);background:var(--background)'));
        self::assertFalse(MockupPaletteUsage::referencesPalette('color:#ffffff'));
    }
}
