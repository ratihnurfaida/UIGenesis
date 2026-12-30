<?php
// Menguji perintah console aplikasi.

namespace Tests\Integration;

use App\Support\SimulatedPayments;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Support\IsolatedMySqlTestCase;

require_once __DIR__.'/../Support/IsolatedMySqlTestCase.php';

final class ConsoleCommandsTest extends IsolatedMySqlTestCase
{
    private function preparePlan(): void
    {
        DB::table('id_sequences')->insert([['prefix' => 'PLN',
            'next_value' => 0], ['prefix' => 'SUB',
            'next_value' => 0]]);
    }

    private function order(): object
    {
        DB::table('users')->insert(['id' => 'USR-CONSOLE', 'email_verified_at' => now()]);
        return (new SimulatedPayments())->create('USR-CONSOLE', ['request_id' => (string) Str::uuid(),
            'payment_method' => 'qris',
            'billing_name' => 'Fixture',
            'billing_email' => 'fixture@example.invalid']);
    }

    // Perintah persiapan aman dijalankan ulang dan menolak referensi yang tidak sesuai.
    public function test_prepare_plan_creates_once_and_rejects_mismatched_reference(): void
    {
        $this->preparePlan();
        self::assertSame(0, Artisan::call('subscription:prepare-simulated-pro'));
        $plan = DB::table('plans')->where('code', 'pro')->first();
        self::assertSame(49000.0, (float) $plan->price);
        self::assertSame(15, (int) $plan->quota_limit);
        self::assertSame('monthly', $plan->quota_period);
        self::assertSame(0, Artisan::call('subscription:prepare-simulated-pro'));
        self::assertSame(1, DB::table('plans')->count());
        DB::table('plans')->where('code', 'pro')->update(['is_active' => false]);
        self::assertSame(1, Artisan::call('subscription:prepare-simulated-pro'));
        self::assertStringContainsString('tidak sesuai', Artisan::output());
    }

    public function test_simulation_resolves_payment_once_and_rejects_invalid_status(): void
    {
        $this->preparePlan();
        self::assertSame(0, Artisan::call('subscription:prepare-simulated-pro'));
        $order = $this->order();
        $args = ['reference' => $order->reference, 'status' => 'unknown'];
        self::assertSame(1, Artisan::call('payment:simulate', $args));
        self::assertSame('pending', DB::table('simulated_payment_orders')->value('status'));
        $args['status'] = 'success';
        self::assertSame(0, Artisan::call('payment:simulate', $args));
        self::assertSame(0, Artisan::call('payment:simulate', $args));
        self::assertSame(1, DB::table('subscriptions')->count());
        $args['status'] = 'failed';
        self::assertSame(1, Artisan::call('payment:simulate', $args));
        self::assertStringContainsString('success', Artisan::output());
    }

    public function test_missing_order_and_missing_plan_are_reported(): void
    {
        $this->preparePlan();
        self::assertSame(1, Artisan::call('payment:simulate', ['reference' => 'SIM-MISSING',
            'status' => 'failed']));
        self::assertStringContainsString('tidak ditemukan', Artisan::output());
        $order = $this->order();
        self::assertSame(1, Artisan::call('payment:simulate', ['reference' => $order->reference,
            'status' => 'success']));
        self::assertSame('pending', DB::table('simulated_payment_orders')->value('status'));
        self::assertSame(0, DB::table('subscriptions')->count());
    }

    public function test_legacy_success_without_subscription_is_not_activated(): void
    {
        $this->preparePlan();
        $order = $this->order();
        DB::table('simulated_payment_orders')->where('reference', $order->reference)->update(['status' => 'success']);
        self::assertSame(1, Artisan::call('payment:simulate', ['reference' => $order->reference,
            'status' => 'success']));
        self::assertStringContainsString('tidak diaktifkan', Artisan::output());
        self::assertSame(0, DB::table('subscriptions')->count());
    }

    public function test_commands_refuse_production_environment(): void
    {
        $env = app('env');
        app()->instance('env', 'production');
        try {
            self::assertSame(1, Artisan::call('subscription:prepare-simulated-pro'));
            self::assertSame(1, Artisan::call('payment:simulate', ['reference' => 'SIM-X',
                'status' => 'success']));
            self::assertSame(0, DB::table('plans')->count());
        } finally {
            app()->instance('env', $env);
        }
    }
}
