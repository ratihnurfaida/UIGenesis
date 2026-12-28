<?php

require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';
require_once __DIR__.'/Support/IsolatedPlanDatabase.php';

use App\Support\MidtransBankPayments;
use App\Support\MidtransQrisPayments;
use App\Support\MidtransWalletPayments;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

function walletCheck(bool $ok, string $label): void {
    if (!$ok) throw new RuntimeException($label);
    echo "PASS $label\n";
}

try {
    if (getenv('PLAN_BROWSER_TEST') === '1') Tests\Support\IsolatedPlanDatabase::boot();
    else Tests\Support\IsolatedDraftDatabase::boot();
    walletCheck(app()->environment('testing'), 'Isolated MySQL');
    walletCheck(Artisan::call('migrate', ['--path' => 'database/migrations/2026_12_25_000000_create_midtrans_wallet_orders.php', '--force' => true]) === 0, 'Wallet migration isolated');
    walletCheck(Artisan::call('subscription:prepare-simulated-pro') === 0, 'Pro test reference');
    config(['midtrans.ca_bundle' => null, 'midtrans.core_api_base_url' => 'https://api.sandbox.midtrans.com', 'midtrans.server_key' => 'fake-key', 'midtrans.signature_secret_key' => 'fake-signature',
        'midtrans.is_production' => false, 'midtrans.qris_enabled' => true, 'midtrans.bank_enabled' => true, 'midtrans.wallet_enabled' => true]);
    app('view')->share('errors', new Illuminate\Support\ViewErrorBag());
    $remote = []; $charges = 0;
    Http::swap(new Illuminate\Http\Client\Factory());
    Http::preventStrayRequests();
    Http::fake(function ($request) use (&$remote, &$charges) {
        $url = parse_url($request->url()); $path = $url['path'] ?? '';
        if (($url['host'] ?? '') !== 'api.sandbox.midtrans.com') throw new RuntimeException('Unexpected host');
        if ($path === '/v2/charge' && $request->method() === 'POST') {
            $body = $request->data(); $ref = $body['transaction_details']['order_id']; $provider = $body['payment_type']; $charges++;
            walletCheck($body['transaction_details']['gross_amount'] === 49000, 'Server amount');
            $remote[$ref] = ['status_code' => '201', 'order_id' => $ref, 'gross_amount' => '49000.00',
                'currency' => 'IDR', 'payment_type' => $provider, 'transaction_status' => 'pending', 'fraud_status' => 'accept',
                'actions' => [['name' => 'generate-qr-code', 'method' => 'GET', 'url' => "https://api.sandbox.midtrans.com/v2/$provider/test-id/qr-code"],
                    ['name' => 'deeplink-redirect', 'method' => 'GET', 'url' => "https://simulator.sandbox.midtrans.com/$provider/ui/checkout?referenceid=test"]]];
            return Http::response($remote[$ref], 201);
        }
        if (preg_match('~^/v2/((?:MEW|MID|MVA)-[A-Z0-9]{26})/(status|cancel)$~D', $path, $m) && isset($remote[$m[1]])) {
            if ($m[2] === 'cancel') { $remote[$m[1]]['transaction_status'] = 'cancel'; $remote[$m[1]]['status_code'] = '200'; }
            return Http::response($remote[$m[1]], 200);
        }
        throw new RuntimeException('Unexpected request');
    });
    $makeUser = function () {
        $id = 'USR-W-'.bin2hex(random_bytes(6));
        DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => "$id@example.invalid",
            'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
            'plan' => 'free', 'mockups_used' => 5, 'created_at' => now(), 'updated_at' => now()]);
        return $id;
    };
    $data = fn ($provider) => ['provider' => $provider, 'request_id' => (string) Str::uuid(),
        'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid'];
    $wallet = app(MidtransWalletPayments::class);
    foreach (array_keys(MidtransWalletPayments::PROVIDERS) as $provider) {
        $user = $makeUser();
        $request = Illuminate\Http\Request::create('/subscription/checkout/pro');
        $request->attributes->set('uigUser', (object) ['id' => $user, 'username' => 'Pengguna Uji', 'email' => 'uji@example.invalid']);
        $checkout = app(App\Http\Controllers\SubscriptionCheckoutController::class)($request, app(App\Support\SimulatedPayments::class), app(App\Support\SimulatedSubscriptions::class))->render();
        walletCheck(substr_count($checkout, 'name="payment_method" value="midtrans_wallet"') === 1
            && str_contains($checkout, 'GoPay') && str_contains($checkout, 'ShopeePay'), "$provider checkout options");
        $input = $data($provider); $order = $wallet->create($user, $input); $count = $charges;
        walletCheck($order->qr_url && $order->redirect_url && $order->status === 'pending', "$provider actions");
        $page = app(App\Http\Controllers\MidtransWalletPaymentController::class)->show($request, $order->reference, $wallet, app(App\Support\SimulatedSubscriptions::class));
        walletCheck($page->getStatusCode() === 200 && str_contains($page->getContent(), 'Periksa Status Pembayaran')
            && str_contains($page->getContent(), MidtransWalletPayments::PROVIDERS[$provider]), "$provider payment page");
        walletCheck($wallet->create($user, $input)->reference === $order->reference && $charges === $count, "$provider idempotency");
        try { $wallet->owned($order->reference, 'OTHER'); throw new LogicException(); }
        catch (HttpExceptionInterface $e) { walletCheck($e->getStatusCode() === 404, "$provider ownership"); }
        foreach ([app(MidtransQrisPayments::class), app(MidtransBankPayments::class)] as $other) {
            try { $other->create($user, [...$data($provider), 'bank' => 'bca']); throw new LogicException(); }
            catch (ConflictHttpException) { walletCheck($charges === $count, "$provider blocks other methods"); }
        }
        $ref = $order->reference; $remote[$ref]['transaction_status'] = 'settlement'; $remote[$ref]['status_code'] = '200';
        foreach (['gross_amount' => '1.00', 'currency' => 'USD', 'payment_type' => 'qris', 'order_id' => 'OTHER'] as $field => $invalid) {
            $old = $remote[$ref][$field]; $remote[$ref][$field] = $invalid;
            try { $wallet->refresh($ref, $user); throw new LogicException(); }
            catch (RuntimeException $e) { walletCheck($e->getMessage() === 'Data transaksi tidak sesuai.', "$provider rejects $field"); }
            $remote[$ref][$field] = $old;
        }
        walletCheck($wallet->refresh($ref, $user)->status === 'success', "$provider settlement");
        $wallet->refresh($ref, $user);
        $sub = DB::table('subscriptions')->where('midtrans_wallet_reference', $ref)->first();
        walletCheck($sub && Illuminate\Support\Carbon::parse($sub->starts_at)->addDays(30)->eq(Illuminate\Support\Carbon::parse($sub->ends_at))
            && DB::table('subscriptions')->where('midtrans_wallet_reference', $ref)->count() === 1, "$provider activation once, 30 days");
        walletCheck((int) DB::table('users')->where('id', $user)->value('mockups_used') === 5, "$provider quota unchanged");
        try { $wallet->create($user, $data($provider)); throw new LogicException(); }
        catch (ConflictHttpException) { walletCheck($charges === $count, "$provider active blocks checkout"); }
        $user = $makeUser(); $order = $wallet->create($user, $data($provider));
        walletCheck($wallet->cancel($order->reference, $user)->status === 'cancelled', "$provider cancellation");
    }
    $user = $makeUser(); app(MidtransQrisPayments::class)->create($user, $data('gopay'));
    try { $wallet->create($user, $data('gopay')); throw new LogicException(); }
    catch (ConflictHttpException) { walletCheck(true, 'Pending QRIS blocks wallet'); }
    $user = $makeUser(); app(MidtransBankPayments::class)->create($user, [...$data('gopay'), 'bank' => 'bca']);
    try { $wallet->create($user, $data('gopay')); throw new LogicException(); }
    catch (ConflictHttpException) { walletCheck(true, 'Pending bank blocks wallet'); }
    [$qr, $redirect] = app(App\Support\MidtransCoreApi::class)->walletActions(['actions' => [
        ['name' => 'generate-qr-code', 'method' => 'GET', 'url' => 'https://evil.example/v2/gopay/a/qr-code'],
        ['name' => 'deeplink-redirect', 'method' => 'GET', 'url' => 'javascript:alert(1)']]], 'gopay');
    walletCheck(!$qr && !$redirect, 'Untrusted actions rejected');
} catch (Throwable $e) {
    fwrite(STDERR, 'FAIL '.get_class($e).' at line '.$e->getLine()."\n"); exit(1);
}
