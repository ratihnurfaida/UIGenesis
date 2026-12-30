<?php
// Menguji validasi utilitas aplikasi.

namespace Tests\Unit;

use App\Support\AiElementSource;
use App\Support\AiFeatureLimits;
use App\Support\AiPalettePrompt;
use App\Support\AiUsage;
use App\Support\MidtransSandboxConfig;
use App\Support\MockupPaletteUsage;
use Illuminate\Container\Container;
use Illuminate\Http\Request;
use InvalidArgumentException;
use LogicException;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\Support\IsolatedConfigTestCase;

require_once __DIR__.'/../Support/IsolatedConfigTestCase.php';

final class SupportValidationTest extends IsolatedConfigTestCase
{
    // Batas harian ditampilkan sesuai paket dan operasi.
    public function test_daily_limit_messages_follow_plan_policy(): void
    {
        self::assertSame('Batas penggunaan hari ini: 10 kali.', AiFeatureLimits::message('element_edit'));
        self::assertSame('Batas penggunaan hari ini: 12 kali.', AiFeatureLimits::message('section_edit', 'pro'));
        self::assertNull(AiFeatureLimits::message('unknown'));
        self::assertFalse(AiFeatureLimits::reached('fixture', 'unknown'));
    }

    // Prompt menyertakan konteks yang diberikan dan format keluaran.
    public function test_palette_prompt_uses_template_context_when_present(): void
    {
        $prompt = AiPalettePrompt::build(['app_name' => 'Kopi', 'category' => 'Kuliner',
            'style' => 'Modern', 'template_name' => 'Pendopo']);
        foreach (['Kopi', 'Kuliner', 'Modern', 'Pendopo', '3 rekomendasi', '4.5:1'] as $part) {
            self::assertStringContainsString($part, $prompt);
        }
        $schema = substr($prompt, strpos($prompt, '{'), strlen('{"palettes":[{"name":"Nama palet","colors":{"primary":"#112233","secondary":"#223344","accent":"#334455","background":"#F5F5F5","text":"#222222"}}]}'));
        self::assertArrayHasKey('primary', json_decode($schema, true, 512, JSON_THROW_ON_ERROR)['palettes'][0]['colors']);
    }

    public function test_palette_prompt_handles_missing_optional_fields(): void
    {
        $prompt = AiPalettePrompt::build(['category' => 'Edukasi', 'style' => 'Minimal']);
        self::assertStringContainsString('Aplikasi Baru', $prompt);
        self::assertStringNotContainsString('Template acuan:', $prompt);
    }

    #[DataProvider('paletteCss')]
    public function test_palette_reference_detection(string $css, bool $expected): void
    {
        self::assertSame($expected, MockupPaletteUsage::referencesPalette($css));
    }

    public static function paletteCss(): array
    {
        return [
            ['color:var(--text);background:var(--background);border:var(--primary)', true],
            ['color:VAR( --text, black);background:var(--background);border:var(--accent)', true],
            ['color:var(--text);background:var(--background)', false],
            ['color:var(--text);border:var(--primary)', false], ['', false],
        ];
    }

    public function test_midtrans_accepts_only_sandbox_configuration(): void
    {
        self::assertSame(MidtransSandboxConfig::CORE_API_BASE_URL, MidtransSandboxConfig::coreApiBaseUrl([
            'is_production' => false, 'core_api_base_url' => MidtransSandboxConfig::CORE_API_BASE_URL,
        ]));
    }

    #[DataProvider('unsafePaymentSettings')]
    public function test_midtrans_rejects_unsafe_configuration(array $settings): void
    {
        $this->expectException(LogicException::class);
        MidtransSandboxConfig::coreApiBaseUrl($settings);
    }

    public static function unsafePaymentSettings(): array
    {
        return [
            [['is_production' => true, 'core_api_base_url' => MidtransSandboxConfig::CORE_API_BASE_URL]],
            [['is_production' => 'invalid', 'core_api_base_url' => MidtransSandboxConfig::CORE_API_BASE_URL]],
            [['is_production' => false, 'core_api_base_url' => 'https://api.midtrans.com']],
            [[]],
        ];
    }

    #[DataProvider('invalidSources')]
    public function test_element_source_rejects_ambiguous_reference_before_database(?int $draft, ?string $project): void
    {
        $this->expectException(InvalidArgumentException::class);
        (new AiElementSource())->load('fixture', $draft, $project, null, 'Home');
    }

    public static function invalidSources(): array
    {
        return [[null, null], [1, 'PRJ-000001']];
    }

    public function test_usage_without_request_identity_is_rejected_before_database(): void
    {
        Container::getInstance()->instance('request', Request::create('/fixture'));
        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('Identitas permintaan AI tidak tersedia.');
        AiUsage::begin('palette', 'fixture', 'fixture');
    }
}
