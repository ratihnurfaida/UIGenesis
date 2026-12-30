<?php
// Menguji masa aktif langganan.

namespace Tests\Unit;

use App\Support\SimulatedSubscriptions;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class SubscriptionValidityTest extends TestCase
{
    // Batas mulai inklusif dan batas akhir eksklusif.
    #[DataProvider('periods')]
    public function test_subscription_activity_at_a_fixed_time(string $status, string $start, string $end, bool $active, string $effective): void
    {
        $subscription = (object) ['status' => $status, 'starts_at' => $start, 'ends_at' => $end];
        $at = Carbon::parse('2026-12-29 12:00:00', 'UTC');
        $policy = new SimulatedSubscriptions();
        self::assertSame($effective, $policy->effectiveStatus($subscription, $at));
        self::assertSame($active, $policy->isActive($subscription, $at));
    }

    public static function periods(): array
    {
        return [
            'starts now' => ['active', '2026-12-29 12:00:00', '2027-01-29 12:00:00', true, 'active'],
            'ends now' => ['active', '2026-11-29 12:00:00', '2026-12-29 12:00:00', false, 'expired'],
            'future start' => ['active', '2026-12-30 12:00:00', '2027-01-30 12:00:00', false, 'active'],
            'pending' => ['pending', '2026-12-01 12:00:00', '2027-01-01 12:00:00', false, 'pending'],
        ];
    }

    public function test_payment_reference_identifies_source(): void
    {
        $policy = new SimulatedSubscriptions();
        self::assertNull($policy->source((object) []));
        self::assertSame('local', $policy->source((object) ['simulated_payment_reference' => 'fixture']));
        self::assertSame('sandbox', $policy->source((object) ['midtrans_wallet_reference' => 'fixture']));
    }
}
