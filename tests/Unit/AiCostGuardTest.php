<?php
// Menguji reservasi dan pencatatan biaya AI.

namespace Tests\Unit;

use App\Support\AiBudgetException;
use App\Support\AiCostGuard;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\IsolatedConfigTestCase;

require_once __DIR__.'/../Support/IsolatedConfigTestCase.php';

final class AiCostGuardTest extends IsolatedConfigTestCase
{
    // Batas biaya harus positif dan memiliki scope yang valid.
    public function test_cap_and_budget_use_configured_values(): void
    {
        self::assertSame(0.1, AiCostGuard::cap('mockup'));
        self::assertNull(AiCostGuard::cap('unknown'));
        self::assertSame(1000000, AiCostGuard::budgetLimit());
        config(['ai_quota.request_cost_usd.mockup' => -1]);
        self::assertNull(AiCostGuard::cap('mockup'));
    }

    #[DataProvider('invalidBudgets')]
    public function test_rejects_invalid_budget_configuration(mixed $amount, mixed $scope): void
    {
        config(['ai_quota.application_budget_usd' => $amount, 'ai_quota.budget_scope' => $scope]);
        self::assertNull(AiCostGuard::budgetLimit());
    }

    public static function invalidBudgets(): array
    {
        return [
            'null' => [null, 'dev'], 'zero' => [0, 'dev'], 'negative' => [-1, 'dev'],
            'too large' => [1000001, 'dev'], 'non numeric' => ['abc', 'dev'],
            'empty scope' => [1, ''], 'invalid scope' => [1, 'dev/test'],
            'long scope' => [1, str_repeat('a', 65)], 'sub micro' => [0.0000001, 'dev'],
        ];
    }

    // Estimasi memakai batas byte, overhead, dan tarif yang diberikan.
    public function test_estimate_rounds_up_and_uses_guard_rate(): void
    {
        $payload = ['text' => 'é', 'max_output_tokens' => 10];
        $bound = strlen(json_encode($payload, JSON_THROW_ON_ERROR)) + 2048;
        self::assertSame([
            'micro' => (int) ceil($bound * 1.25 + 10 * 5),
            'input_bound' => $bound, 'output_bound' => 10,
            'input_rate' => 1.25, 'output_rate' => 5.0,
        ], AiCostGuard::estimate($payload, 'element_edit', ['input' => 1, 'guard_input' => 1.25, 'output' => 5]));
    }

    #[DataProvider('invalidOutputs')]
    public function test_rejects_invalid_operation_or_output_limit(string $operation, mixed $output): void
    {
        $this->expectException(AiBudgetException::class);
        AiCostGuard::estimate(['max_output_tokens' => $output], $operation, ['input' => 1, 'output' => 1]);
    }

    public static function invalidOutputs(): array
    {
        return [['element_edit', 1025], ['section_edit', 2049], ['mockup', 4097],
            ['palette', 0], ['page_regenerate', '12'], ['unknown', 1], ['palette', null]];
    }

    public function test_accepts_exact_operation_output_limits(): void
    {
        foreach (['element_edit' => 1024, 'palette' => 1024, 'section_edit' => 2048,
            'mockup' => 4096, 'page_regenerate' => 4096] as $operation => $limit) {
            $estimate = AiCostGuard::estimate(['max_tokens' => $limit], $operation, ['input' => 1, 'output' => 1]);
            self::assertSame($limit, $estimate['output_bound']);
        }
    }

    public function test_rejects_oversized_context(): void
    {
        $this->expectException(AiBudgetException::class);
        AiCostGuard::estimate(['text' => str_repeat('a', AiCostGuard::MAX_PAYLOAD_BYTES), 'max_tokens' => 1],
            'mockup', ['input' => 1, 'output' => 1]);
    }

    public function test_rejects_invalid_rates(): void
    {
        $this->expectException(AiBudgetException::class);
        AiCostGuard::estimate(['max_tokens' => 1], 'palette', ['input' => 0, 'output' => 1]);
    }

    public function test_paid_image_is_rejected_before_database_access(): void
    {
        $this->expectException(AiBudgetException::class);
        $this->expectExceptionMessage('Generasi gambar AI berbayar dinonaktifkan.');
        AiCostGuard::reserve('fixture', 'openai', 'image', true, []);
    }
}
