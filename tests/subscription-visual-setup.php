<?php

require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

try {
    Tests\Support\IsolatedDraftDatabase::boot();
    if (!app()->environment('testing') || getenv('SUBSCRIPTION_UI_TEST') !== '1') throw new RuntimeException();
    $free = getenv('DRAFT_BROWSER_USER');
    $pro = getenv('DRAFT_BROWSER_PRO_USER');
    foreach ([$free, $pro] as $id) {
        if (!preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)) throw new RuntimeException();
    }
    if (!Illuminate\Support\Facades\Schema::hasTable('simulated_payment_orders')) {
        (require dirname(__DIR__).'/database/migrations/2026_12_21_000000_create_simulated_payment_orders_table.php')->up();
    }
    if (!Illuminate\Support\Facades\Schema::hasColumn('subscriptions', 'simulated_payment_reference')) {
        (require dirname(__DIR__).'/database/migrations/2026_12_22_000000_link_simulated_payments_to_subscriptions.php')->up();
    }
    if (Illuminate\Support\Facades\Artisan::call('subscription:prepare-simulated-pro') !== 0) throw new RuntimeException();
    foreach ([$free, $pro] as $id) {
        Illuminate\Support\Facades\DB::table('users')->insert(['id' => $id, 'username' => $id,
            'email' => $id.'@example.invalid', 'password' => password_hash(bin2hex(random_bytes(24)), PASSWORD_BCRYPT),
            'email_verified_at' => now(), 'plan' => 'free', 'mockups_used' => 2, 'created_at' => now(), 'updated_at' => now()]);
    }
    $payments = app(App\Support\SimulatedPayments::class);
    $orders = [];
    foreach (['qris', 'bank', 'wallet'] as $method) {
        $data = ['request_id' => (string) Illuminate\Support\Str::uuid(), 'billing_name' => 'Pengguna Uji',
            'billing_email' => 'uji@example.invalid', 'payment_method' => $method,
            'provider' => ['qris' => null, 'bank' => 'bca', 'wallet' => 'gopay'][$method]];
        $orders[$method] = $payments->create($free, $data)->reference;
    }
    foreach (['failed', 'cancelled', 'expired'] as $status) {
        $order = $payments->create($free, [...$data, 'request_id' => (string) Illuminate\Support\Str::uuid()]);
        $orders[$status] = $payments->resolve($order->reference, $status)->reference;
    }
    $order = $payments->create($pro, [...$data, 'request_id' => (string) Illuminate\Support\Str::uuid()]);
    $orders['success'] = $payments->resolve($order->reference, 'success')->reference;
    file_put_contents(getenv('DRAFT_TEST_DIR').'/subscription-visual-fixture.json', json_encode($orders, JSON_THROW_ON_ERROR));
    echo "Isolated visual fixtures ready.\n";
} catch (Throwable $e) {
    fwrite(STDERR, "Isolated visual setup failed.\n"); exit(1);
}
