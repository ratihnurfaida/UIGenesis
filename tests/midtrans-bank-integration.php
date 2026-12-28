<?php

require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';
require_once __DIR__.'/Support/IsolatedPlanDatabase.php';

use App\Support\MidtransBankPayments;
use App\Support\MidtransQrisPayments;
use App\Support\SimulatedSubscriptions;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

function bankCheck(bool $value, string $label): void {
    if (!$value) { fwrite(STDERR, "FAIL $label\n"); throw new RuntimeException('Assertion failed'); }
    echo "PASS $label\n";
}

try {
    if (getenv('PLAN_BROWSER_TEST') === '1') Tests\Support\IsolatedPlanDatabase::boot();
    else Tests\Support\IsolatedDraftDatabase::boot();
    // Controller-level rendering does not run the web middleware that shares errors.
    app('view')->share('errors', new \Illuminate\Support\ViewErrorBag());
    bankCheck(app()->environment('testing'), 'Isolated testing environment');
    bankCheck(Artisan::call('migrate', ['--path' => 'database/migrations/2026_12_24_000000_create_midtrans_bank_orders.php', '--force' => true]) === 0, 'Isolated bank migration');
    Artisan::call('subscription:prepare-simulated-pro');
    config(['midtrans.ca_bundle' => null, 'midtrans.core_api_base_url' => 'https://api.sandbox.midtrans.com', 'midtrans.server_key' => 'fake-server-key', 'midtrans.signature_secret_key' => 'fake-signature-key',
        'midtrans.is_production' => false, 'midtrans.qris_enabled' => true, 'midtrans.bank_enabled' => true]);
    $remote = []; $charges = 0; $chargeMode = 'normal';
    Http::swap(new \Illuminate\Http\Client\Factory());
    Http::fake(function ($request) use (&$remote, &$charges, &$chargeMode) {
        $url = parse_url($request->url());
        if (($url['host'] ?? '') !== 'api.sandbox.midtrans.com') throw new RuntimeException('Unexpected host');
        $path = $url['path'] ?? '';
        if ($path === '/v2/charge' && $request->method() === 'POST') {
            $body = $request->data(); $charges++;
            if (($body['payment_type'] ?? null) === 'qris') {
                bankCheck($body['transaction_details']['gross_amount'] === 49000, 'QRIS charge amount');
                $ref = $body['transaction_details']['order_id'];
                $remote[$ref] = ['status_code' => '201', 'order_id' => $ref, 'gross_amount' => '49000.00',
                    'currency' => 'IDR', 'payment_type' => 'qris', 'transaction_status' => 'pending', 'fraud_status' => 'accept'];
                return Http::response($remote[$ref], 201);
            }
            bankCheck($body['payment_type'] === 'bank_transfer' && $body['transaction_details']['gross_amount'] === 49000, 'Bank charge amount and type');
            if ($chargeMode === 'reject') return Http::response(['status_code' => '406'], 406);
            $ref = $body['transaction_details']['order_id']; $bank = $body['bank_transfer']['bank'];
            $remote[$ref] = ['status_code' => '201', 'order_id' => $ref, 'gross_amount' => '49000.00', 'currency' => 'IDR',
                'payment_type' => 'bank_transfer', 'transaction_status' => 'pending', 'fraud_status' => 'accept',
                'va_numbers' => [['bank' => $bank, 'va_number' => '1234567890123456']]];
            if ($chargeMode === 'timeout') throw new \Illuminate\Http\Client\ConnectionException('Timeout');
            return Http::response($remote[$ref], 201);
        }
        if (preg_match('~^/v2/((?:MVA|MID)-[A-Z0-9]{26})/(status|cancel)$~D', $path, $m) && isset($remote[$m[1]])) {
            if ($m[2] === 'cancel') { $remote[$m[1]]['transaction_status'] = 'cancel'; $remote[$m[1]]['status_code'] = '200'; }
            return Http::response($remote[$m[1]], 200);
        }
        throw new RuntimeException('Unexpected request');
    });
    Http::preventStrayRequests();
    $payments = app(MidtransBankPayments::class);
    foreach (array_keys(MidtransBankPayments::BANKS) as $bank) {
        $user = 'USR-VA-'.substr(bin2hex(random_bytes(8)), 0, 12);
        DB::table('users')->insert(['id' => $user, 'username' => $user, 'email' => "$user@example.invalid", 'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT),
            'email_verified_at' => now(), 'plan' => 'free', 'mockups_used' => 5, 'created_at' => now(), 'updated_at' => now()]);
        $data = ['bank' => $bank, 'request_id' => (string) Str::uuid(), 'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid'];
        $checkoutRequest = \Illuminate\Http\Request::create('/subscription/checkout/pro');
        $checkoutRequest->attributes->set('uigUser', (object) ['id' => $user, 'username' => $user, 'email' => "$user@example.invalid"]);
        $checkout = app(\App\Http\Controllers\SubscriptionCheckoutController::class)($checkoutRequest, app(\App\Support\SimulatedPayments::class), app(SimulatedSubscriptions::class));
        $html = $checkout->render();
        bankCheck(str_contains($html, 'midtrans_bank') && str_contains($html, strtoupper($bank)), "$bank checkout option");
        bankCheck(substr_count($html, 'name="payment_method" value="midtrans_qris"') === 1
            && !str_contains($html, 'name="payment_method" value="qris"')
            && str_contains($html, '>QRIS</span>') && str_contains($html, '>Transfer Bank / Virtual Account</span>')
            && str_contains($html, '>Dompet Digital</span>'), 'Checkout methods use simple names and one Midtrans QRIS');
        $order = $payments->create($user, $data); $count = $charges;
        bankCheck($order->bank === $bank && $order->va_number === '1234567890123456', "$bank VA from provider");
        $request = \Illuminate\Http\Request::create('/'); $request->attributes->set('uigUser', (object) ['id' => $user]);
        $page = app(\App\Http\Controllers\MidtransBankPaymentController::class)->show($request, $order->reference, $payments, app(SimulatedSubscriptions::class));
        bankCheck($page->getStatusCode() === 200 && str_contains($page->getContent(), 'Salin nomor Virtual Account')
            && str_contains($page->getContent(), strtoupper($bank))
            && str_contains($page->getContent(), 'data-copy-va="1234567890123456"'), "$bank payment page and copy control");
        bankCheck($payments->create($user, $data)->reference === $order->reference && $charges === $count, "$bank duplicate prevented");
        try { $payments->owned($order->reference, 'OTHER'); throw new LogicException('Ownership failed'); }
        catch (HttpExceptionInterface $e) { bankCheck($e->getStatusCode() === 404, "$bank ownership"); }
        $ref = $order->reference;
        $remote[$ref]['gross_amount'] = '1000.00';
        try { $payments->refresh($ref, $user); throw new LogicException('Amount mismatch accepted'); }
        catch (RuntimeException $e) { bankCheck($e->getMessage() === 'Data transaksi tidak sesuai.', "$bank amount mismatch rejected"); }
        $remote[$ref]['gross_amount'] = '49000.00';
        $remote[$ref]['transaction_status'] = 'settlement'; $remote[$ref]['status_code'] = '200';
        $remote[$ref]['va_numbers'][0]['bank'] = $bank === 'bca' ? 'bni' : 'bca';
        try { $payments->refresh($ref, $user); throw new LogicException('Bank mismatch accepted'); }
        catch (RuntimeException $e) { bankCheck($e->getMessage() === 'Data bank tidak sesuai.', "$bank bank mismatch rejected"); }
        $remote[$ref]['va_numbers'][0]['bank'] = $bank;
        $numbers = $remote[$ref]['va_numbers'];
        unset($remote[$ref]['va_numbers']);
        try { $payments->refresh($ref, $user); throw new LogicException('Missing bank accepted'); }
        catch (RuntimeException $e) { bankCheck($e->getMessage() === 'Nomor virtual account belum tersedia.', "$bank missing bank rejected"); }
        $remote[$ref]['va_numbers'] = $numbers;
        if ($bank === 'bca') {
            $controller = app(\App\Http\Controllers\MidtransPaymentController::class);
            $notification = ['order_id' => $ref, 'status_code' => '200', 'gross_amount' => '49000.00',
                'signature_key' => hash('sha512', $ref.'200'.'49000.00'.'fake-signature-key')];
            try {
                $controller->notification(\Illuminate\Http\Request::create('/', 'POST', [...$notification, 'signature_key' => 'invalid']), app(MidtransQrisPayments::class));
                throw new LogicException('Invalid notification accepted');
            } catch (HttpExceptionInterface $e) { bankCheck($e->getStatusCode() === 403, 'Invalid bank notification rejected'); }
            bankCheck($controller->notification(\Illuminate\Http\Request::create('/', 'POST', $notification), app(MidtransQrisPayments::class))->getStatusCode() === 200, 'Bank notification reconciled');
        }
        bankCheck($payments->refresh($ref, $user)->status === 'success', "$bank settlement");
        $payments->refresh($ref, $user);
        bankCheck(DB::table('subscriptions')->where('midtrans_bank_reference', $ref)->count() === 1, "$bank activation idempotent");
        $sub = app(SimulatedSubscriptions::class)->current($user);
        bankCheck(\Illuminate\Support\Carbon::parse($sub->starts_at)->addDays(30)->eq(\Illuminate\Support\Carbon::parse($sub->ends_at)), "$bank 30 days");
        bankCheck((int) DB::table('users')->where('id', $user)->value('mockups_used') === 5, "$bank quota unchanged");
        $count = $charges;
        try {
            app(MidtransQrisPayments::class)->create($user, ['request_id' => (string) Str::uuid(),
                'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid']);
            throw new LogicException('QRIS accepted after active bank subscription');
        } catch (\Symfony\Component\HttpKernel\Exception\ConflictHttpException) {
            bankCheck($charges === $count, "$bank active subscription prevents QRIS");
        }
    }
    $makeUser = function () {
        $id = 'USR-VA-'.bin2hex(random_bytes(6));
        DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => "$id@example.invalid", 'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT),
            'email_verified_at' => now(), 'plan' => 'free', 'mockups_used' => 0, 'created_at' => now(), 'updated_at' => now()]);
        return $id;
    };
    $data = ['bank' => 'bca', 'request_id' => (string) Str::uuid(), 'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid'];
    $user = $makeUser(); $order = $payments->create($user, $data);
    bankCheck($payments->cancel($order->reference, $user)->status === 'cancelled', 'Bank cancellation');
    $chargeMode = 'reject'; $user = $makeUser(); $data['request_id'] = (string) Str::uuid();
    bankCheck($payments->create($user, $data)->status === 'failed', 'Bank unavailable rejected');
    $chargeMode = 'timeout'; $user = $makeUser(); $data['request_id'] = (string) Str::uuid();
    $order = $payments->create($user, $data); $count = $charges;
    bankCheck($order->status === 'pending' && !$order->va_number && $payments->create($user, $data)->reference === $order->reference && $charges === $count, 'Timeout does not duplicate');
    try {
        app(MidtransQrisPayments::class)->create($user, ['request_id' => (string) Str::uuid(), 'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid']);
        throw new LogicException('Concurrent QRIS accepted');
    } catch (\Symfony\Component\HttpKernel\Exception\ConflictHttpException) { bankCheck($charges === $count, 'Pending bank prevents duplicate QRIS'); }
    bankCheck($payments->refresh($order->reference, $user)->va_number !== null, 'Timeout reconciled');
    $chargeMode = 'normal';
    $qris = app(MidtransQrisPayments::class);
    $qrisData = ['request_id' => (string) Str::uuid(), 'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid'];
    $user = $makeUser(); $qrisOrder = $qris->create($user, $qrisData); $count = $charges;
    try {
        $payments->create($user, $data);
        throw new LogicException('Concurrent bank accepted');
    } catch (\Symfony\Component\HttpKernel\Exception\ConflictHttpException) {
        bankCheck($charges === $count, 'Pending QRIS prevents duplicate bank');
    }
    $remote[$qrisOrder->reference]['transaction_status'] = 'settlement';
    $remote[$qrisOrder->reference]['status_code'] = '200';
    bankCheck($qris->refresh($qrisOrder->reference, $user)->status === 'success', 'QRIS settlement before bank');
    try {
        $payments->create($user, $data);
        throw new LogicException('Bank accepted after active QRIS');
    } catch (\Symfony\Component\HttpKernel\Exception\ConflictHttpException) {
        bankCheck($charges === $count, 'Active QRIS prevents duplicate bank');
    }
    try {
        $qris->create($user, $qrisData);
        throw new LogicException('QRIS accepted after active subscription');
    } catch (\Symfony\Component\HttpKernel\Exception\ConflictHttpException) {
        bankCheck($charges === $count, 'Active subscription prevents duplicate QRIS');
    }
    echo "PASS all bank scenarios\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'FAIL '.get_class($e).' at line '.$e->getLine()."\n"); exit(1);
}
