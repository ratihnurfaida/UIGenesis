<?php
// Menguji siklus penggunaan layanan pendukung.

namespace Tests\Integration;

use App\Support\MockupQuota;
use App\Support\SimulatedSubscriptions;
use App\Support\SubscriptionHistory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Support\IsolatedMySqlTestCase;

require_once __DIR__.'/../Support/IsolatedMySqlTestCase.php';

final class SupportLifecycleTest extends IsolatedMySqlTestCase
{
    // Riwayat, status dan kuota mengikuti akun serta waktu server.
    public function test_history_and_subscription_expiration_are_account_scoped(): void
    {
        DB::table('users')->insert([['id' => 'USR-A', 'email_verified_at' => now(), 'mockups_used' => 2],
            ['id' => 'USR-B', 'email_verified_at' => now(), 'mockups_used' => 0]]);
        DB::table('plans')->insert(['id' => 'PLN-000001', 'code' => 'pro', 'price' => 49000, 'is_active' => true]);
        DB::table('subscriptions')->insert(['id' => 'SUB-000001', 'user_id' => 'USR-A', 'plan_id' => 'PLN-000001',
            'midtrans_bank_reference' => 'MVA-FIXTURE', 'status' => 'active', 'starts_at' => now()->subDay(),
            'ends_at' => now()->addDays(29), 'created_at' => now(), 'updated_at' => now()]);
        DB::table('midtrans_bank_orders')->insert(['reference' => 'MVA-FIXTURE',
            'user_id' => 'USR-A',
            'bank' => 'bca',
            'amount' => 49000,
            'currency' => 'IDR',
            'status' => 'success',
            'created_at' => now(),
            'expires_at' => now()->addHour()]);
        DB::table('midtrans_wallet_orders')->insert(['reference' => 'MEW-OTHER',
            'user_id' => 'USR-B',
            'provider' => 'gopay',
            'amount' => 49000,
            'currency' => 'IDR',
            'status' => 'pending',
            'created_at' => now(),
            'expires_at' => now()->addHour()]);
        $subscriptions = new SimulatedSubscriptions();
        $history = new SubscriptionHistory();
        $user = DB::table('users')->where('id', 'USR-A')->first();
        $summary = $history->subscription($user);
        self::assertSame('Pro', $summary['plan']);
        self::assertSame('sandbox', $summary['source']);
        self::assertGreaterThan(0, $summary['remaining']);
        self::assertSame(1, $history->history('USR-A')->total());
        $row = $history->find('bank', 'MVA-FIXTURE', 'USR-A');
        self::assertSame('Transfer Bank / Virtual Account · BCA', $history->methodLabel($row));
        self::assertFalse($history->canContinue($row));
        try { $history->find('bank', 'MVA-FIXTURE', 'USR-B');
        self::fail('Akses diterima.'); }
        catch (\Symfony\Component\HttpKernel\Exception\HttpExceptionInterface $e) { self::assertSame(404, $e->getStatusCode()); }
        DB::table('subscriptions')->where('id', 'SUB-000001')->update(['ends_at' => now()->subSecond()]);
        self::assertNull($subscriptions->current('USR-A'));
        self::assertSame('SUB-000001', $subscriptions->latestExpired('USR-A')->id);
        $summary = $history->subscription($user);
        self::assertSame('Gratis', $summary['plan']);
        self::assertSame('sandbox', $summary['previous_source']);
        self::assertSame(3, (new MockupQuota())->snapshot($user)['remaining']);
        self::assertSame(0, $subscriptions->summary($subscriptions->latestExpired('USR-A'))['remaining_days']);
    }

    public function test_abandoned_reservation_is_released_and_cannot_be_consumed(): void
    {
        DB::table('users')->insert(['id' => 'USR-A', 'email_verified_at' => now()]);
        $ids = [(string) Str::uuid(), (string) Str::uuid()];
        foreach ($ids as $i => $id) {
            DB::table('ai_requests')->insert(['id' => $id,
                'user_id' => 'USR-A',
                'client_key' => (string) Str::uuid(),
                'operation' => 'mockup', 'payload_hash' => str_repeat('a', 64), 'status' => 'running',
                'expires_at' => $i === 0 ? now()->subMinute() : now()->addHour(), 'max_provider_calls' => 3,
                'created_at' => now(), 'updated_at' => now()]);
        }
        DB::table('mockup_quota_reservations')->insert(['id' => $ids[0],
            'ai_request_id' => $ids[0],
            'user_id' => 'USR-A',
            'status' => 'reserved', 'created_at' => now(), 'updated_at' => now()]);
        $quota = new MockupQuota();
        self::assertTrue($quota->reserve('USR-A', $ids[1])['allowed']);
        self::assertSame('released', DB::table('mockup_quota_reservations')->where('id', $ids[0])->value('status'));
        self::assertSame('unknown', DB::table('ai_requests')->where('id', $ids[0])->value('status'));
        try { $quota->finish('USR-A', $ids[0], true);
        self::fail('Reservasi lama diterima.'); }
        catch (\RuntimeException $e) { self::assertStringContainsString('berakhir', $e->getMessage()); }
        self::assertSame(0, (int) DB::table('users')->where('id', 'USR-A')->value('mockups_used'));
    }
}
