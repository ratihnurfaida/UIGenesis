<?php

require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';
require_once __DIR__.'/Support/IsolatedPlanDatabase.php';

use App\Support\MidtransQrisPayments;
use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Factory;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

function verify(bool $condition, string $label): void
{
    if (!$condition) throw new RuntimeException($label);
    echo "PASS $label\n";
}

try {
    if (getenv('PLAN_BROWSER_TEST') === '1') Tests\Support\IsolatedPlanDatabase::boot();
    else Tests\Support\IsolatedDraftDatabase::boot();
    verify(app()->environment('testing'), 'Testing environment');
    config(['midtrans.ca_bundle' => null, 'midtrans.core_api_base_url' => 'https://api.sandbox.midtrans.com', 'midtrans.server_key' => 'fake-server-key', 'midtrans.signature_secret_key' => 'fake-signature-key',
        'midtrans.is_production' => false, 'midtrans.qris_enabled' => true]);
    Http::swap(new Factory());
    Http::preventStrayRequests();
    $remote = [];
    $charges = 0;
    $timeout = false;
    Http::fake(function ($request) use (&$remote, &$charges, &$timeout) {
        $url = parse_url($request->url());
        if (($url['host'] ?? '') !== 'api.sandbox.midtrans.com') throw new RuntimeException('Unexpected host.');
        $path = $url['path'] ?? '';
        if ($path === '/v2/charge' && $request->method() === 'POST') {
            $charges++;
            $body = $request->data();
            $id = $body['transaction_details']['order_id'];
            verify($body['transaction_details']['gross_amount'] === 49000 && $body['payment_type'] === 'qris', 'Server price and QRIS');
            $remote[$id] = ['status_code' => '200', 'order_id' => $id, 'gross_amount' => '49000.00',
                'currency' => 'IDR', 'payment_type' => 'qris', 'transaction_status' => 'pending', 'fraud_status' => 'accept',
                'actions' => [['name' => 'generate-qr-code', 'method' => 'GET',
                    'url' => "https://api.sandbox.midtrans.com/v2/qris/$id/qr-code"]]];
            if ($timeout) throw new ConnectionException('Simulated timeout');
            return Http::response($remote[$id], 201);
        }
        if (preg_match('~^/v2/(MID-[A-Z0-9]{26})/(status|cancel)$~D', $path, $m) && isset($remote[$m[1]])) {
            if ($m[2] === 'cancel') $remote[$m[1]]['transaction_status'] = 'cancel';
            return Http::response($remote[$m[1]], 200);
        }
        return Http::response([], 404);
    });
    verify(Artisan::call('subscription:prepare-simulated-pro') === 0, 'Isolated Pro reference');
    $users = [];
    for ($i = 0; $i < 3; $i++) {
        $id = 'USR-MID-'.substr(bin2hex(random_bytes(8)), 0, 12);
        DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
            'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
            'plan' => 'free', 'mockups_used' => 5, 'created_at' => now(), 'updated_at' => now()]);
        $users[] = $id;
    }
    $data = ['request_id' => (string) Str::uuid(), 'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid'];
    $payments = app(MidtransQrisPayments::class);
    $checkoutRequest = \Illuminate\Http\Request::create('/subscription/checkout/pro');
    $checkoutRequest->attributes->set('uigUser', (object) ['id' => $users[0], 'username' => 'Pengguna Uji', 'email' => 'uji@example.invalid']);
    $checkout = app(\App\Http\Controllers\SubscriptionCheckoutController::class)($checkoutRequest, app(SimulatedPayments::class), app(SimulatedSubscriptions::class));
    verify($checkout->getData()['selectedMethod'] === 'midtrans_qris', 'Midtrans QRIS is the default checkout method');
    $order = $payments->create($users[0], $data);
    verify($order->status === 'pending' && str_starts_with($order->qr_url, 'https://api.sandbox.midtrans.com/'), 'Charge and QR URL');
    $repeat = $payments->create($users[0], $data);
    verify($repeat->reference === $order->reference && $charges === 1, 'Duplicate checkout blocked');
    $pageRequest = \Illuminate\Http\Request::create('/');
    $pageRequest->attributes->set('uigUser', (object) ['id' => $users[0]]);
    $page = app(\App\Http\Controllers\MidtransPaymentController::class)
        ->show($pageRequest, $order->reference, $payments, app(SimulatedSubscriptions::class));
    verify($page->getStatusCode() === 200 && str_contains($page->getContent(), 'Kode QRIS Midtrans Sandbox'), 'Payment view renders QR');
    $api = app(\App\Support\MidtransCoreApi::class);
    verify($api->qrUrl(['actions' => [['name' => 'generate-qr-code', 'method' => 'GET',
        'url' => 'https://untrusted.example/v2/qris/test/qr-code']]]) === null, 'Untrusted QR URL rejected');
    try {
        $payments->owned($order->reference, $users[1]);
        throw new RuntimeException('Cross-account access allowed');
    } catch (HttpExceptionInterface $e) { verify($e->getStatusCode() === 404, 'Ownership enforced'); }
    $remote[$order->reference]['gross_amount'] = '1.00';
    $remote[$order->reference]['transaction_status'] = 'settlement';
    try {
        $payments->refresh($order->reference, $users[0]);
        throw new LogicException('Invalid amount accepted');
    } catch (RuntimeException $e) { verify($e->getMessage() === 'Data transaksi tidak sesuai.', 'Invalid amount rejected'); }
    verify(DB::table('subscriptions')->where('midtrans_qris_reference', $order->reference)->count() === 0, 'No activation on mismatch');
    $remote[$order->reference]['gross_amount'] = '49000.00';
    foreach (['currency' => 'USD', 'order_id' => 'MID-INVALID', 'payment_type' => 'bank_transfer'] as $field => $invalid) {
        $original = $remote[$order->reference][$field];
        $remote[$order->reference][$field] = $invalid;
        try {
            $payments->refresh($order->reference, $users[0]);
            throw new LogicException('Invalid provider identity accepted');
        } catch (RuntimeException $e) { verify($e->getMessage() === 'Data transaksi tidak sesuai.', "Invalid $field rejected"); }
        $remote[$order->reference][$field] = $original;
    }
    $notification = ['order_id' => $order->reference, 'status_code' => '200', 'gross_amount' => '49000.00',
        'signature_key' => hash('sha512', $order->reference.'200'.'49000.00'.'fake-signature-key')];
    $controller = app(\App\Http\Controllers\MidtransPaymentController::class);
    try {
        $controller->notification(\Illuminate\Http\Request::create('/', 'POST',
            [...$notification, 'signature_key' => 'invalid']), $payments);
        throw new RuntimeException('Invalid signature accepted');
    } catch (HttpExceptionInterface $e) { verify($e->getStatusCode() === 403, 'Invalid notification rejected'); }
    $response = $controller->notification(\Illuminate\Http\Request::create('/', 'POST', $notification), $payments);
    verify($response->getStatusCode() === 200 && $payments->owned($order->reference, $users[0])->status === 'success',
        'Verified notification and status activate');
    $payments->refresh($order->reference, $users[0]);
    verify(DB::table('subscriptions')->where('midtrans_qris_reference', $order->reference)->count() === 1, 'Activation idempotent');
    $sub = app(SimulatedSubscriptions::class)->current($users[0]);
    verify(\Illuminate\Support\Carbon::parse($sub->starts_at)->addDays(30)->eq(\Illuminate\Support\Carbon::parse($sub->ends_at)), '30 day duration');
    $successPage = $controller->show($pageRequest, $order->reference, $payments, app(SimulatedSubscriptions::class));
    verify($successPage->getStatusCode() === 200 && str_contains($successPage->getContent(), 'Pembayaran Berhasil')
        && str_contains($successPage->getContent(), '30 hari') && str_contains($successPage->getContent(), 'Tanggal berakhir'),
        'Successful payment page renders duration and expiry');
    $user = DB::table('users')->where('id', $users[0])->first();
    verify($user->plan === 'free' && (int) $user->mockups_used === 5, 'AI quota unchanged');
    $data['request_id'] = (string) Str::uuid();
    $pending = $payments->create($users[1], $data);
    verify($payments->cancel($pending->reference, $users[1])->status === 'cancelled', 'Pending cancellation verified');
    foreach (['deny' => 'failed', 'expire' => 'expired'] as $provider => $expected) {
        $data['request_id'] = (string) Str::uuid();
        $next = $payments->create($users[1], $data);
        $remote[$next->reference]['transaction_status'] = $provider;
        $remote[$next->reference]['status_code'] = $provider === 'expire' ? '202' : '200';
        verify($payments->refresh($next->reference, $users[1])->status === $expected, "$provider status");
    }
    $timeout = true;
    $data['request_id'] = (string) Str::uuid();
    $uncertain = $payments->create($users[2], $data);
    $before = $charges;
    verify($uncertain->status === 'pending' && !$uncertain->qr_url, 'Timeout remains pending');
    verify($payments->create($users[2], $data)->reference === $uncertain->reference && $charges === $before, 'Timeout does not duplicate charge');
    verify($payments->refresh($uncertain->reference, $users[2])->qr_url !== null, 'Timeout reconciled through status');
    $timeout = false;
    $sim = app(SimulatedPayments::class)->create($users[1], [...$data, 'request_id' => (string) Str::uuid(), 'payment_method' => 'qris']);
    verify(app(SimulatedPayments::class)->resolve($sim->reference, 'success')->status === 'success', 'Local simulation remains separate');
    config(['midtrans.is_production' => true]);
    try {
        app(\App\Support\MidtransCoreApi::class)->status($order->reference);
        throw new RuntimeException('Production mode accepted');
    } catch (RuntimeException $e) { verify($charges === $before, 'Production mode blocked'); }
} catch (Throwable $e) {
    fwrite(STDERR, 'FAIL '.get_class($e).' at line '.$e->getLine()."\n");
    exit(1);
}
