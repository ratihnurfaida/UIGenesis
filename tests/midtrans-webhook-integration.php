<?php

require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

use App\Http\Controllers\MidtransPaymentController;
use App\Http\Controllers\SubscriptionManagementController;
use App\Support\MidtransBankPayments;
use App\Support\MidtransQrisPayments;
use App\Support\MidtransWalletPayments;
use App\Support\SubscriptionHistory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

function webhookCheck(bool $condition, string $label): void
{
    if (!$condition) throw new RuntimeException($label);
    echo "PASS $label\n";
}

try {
    Tests\Support\IsolatedDraftDatabase::boot();
    webhookCheck(app()->environment('testing'), 'Isolated MySQL identity and privileges');
    foreach (['2026_12_23_000000_create_midtrans_qris_orders.php',
        '2026_12_24_000000_create_midtrans_bank_orders.php',
        '2026_12_25_000000_create_midtrans_wallet_orders.php',
        '2026_12_22_000000_link_simulated_payments_to_subscriptions.php'] as $migration) {
        webhookCheck(Artisan::call('migrate', ['--path' => 'database/migrations/'.$migration, '--force' => true]) === 0, 'Isolated '.$migration);
    }
    webhookCheck(Artisan::call('subscription:prepare-simulated-pro') === 0, 'Pro test reference');
    config(['midtrans.server_key' => 'test-server', 'midtrans.signature_secret_key' => 'test-signature',
        'midtrans.is_production' => false, 'midtrans.qris_enabled' => true,
        'midtrans.bank_enabled' => true, 'midtrans.wallet_enabled' => true]);
    $remote = []; $requests = 0; $timeout = false;
    Http::swap(new Illuminate\Http\Client\Factory());
    Http::fake(function ($request) use (&$remote, &$requests, &$timeout) {
        $url = parse_url($request->url());
        if (($url['host'] ?? '') !== 'api.sandbox.midtrans.com') throw new RuntimeException('Unexpected host');
        $requests++;
        if (($url['path'] ?? '') === '/v2/charge' && $request->method() === 'POST') {
            $body = $request->data(); $ref = $body['transaction_details']['order_id'];
            $type = $body['payment_type'];
            $remote[$ref] = ['status_code' => '201', 'order_id' => $ref, 'gross_amount' => '49000.00',
                'currency' => 'IDR', 'payment_type' => $type, 'transaction_status' => 'pending', 'fraud_status' => 'accept'];
            if ($type === 'bank_transfer') $remote[$ref]['va_numbers'] = [
                ['bank' => $body['bank_transfer']['bank'], 'va_number' => '1234567890123456']];
            if (in_array($type, ['gopay', 'shopeepay'], true)) $remote[$ref]['actions'] = [
                ['name' => 'generate-qr-code', 'method' => 'GET', 'url' => "https://api.sandbox.midtrans.com/v2/$type/test-id/qr-code"],
                ['name' => 'deeplink-redirect', 'method' => 'GET', 'url' => "https://simulator.sandbox.midtrans.com/$type/ui/checkout?referenceid=test"]];
            return Http::response($remote[$ref], 201);
        }
        if (preg_match('~^/v2/((?:MID|MVA|MEW)-[A-Z0-9]{26})/status$~D', $url['path'] ?? '', $m)
            && isset($remote[$m[1]])) {
            if ($timeout) throw new Illuminate\Http\Client\ConnectionException('Simulated timeout');
            return Http::response($remote[$m[1]], 200);
        }
        throw new RuntimeException('Unexpected request');
    });
    Http::preventStrayRequests();
    $controller = app(MidtransPaymentController::class);
    $qris = app(MidtransQrisPayments::class);
    $notify = function (string $ref, string $amount = '49000.00', string $code = '200', ?string $signature = null) use ($controller, $qris) {
        $signature ??= hash('sha512', $ref.$code.$amount.'test-signature');
        return $controller->notification(Request::create('/', 'POST', ['order_id' => $ref,
            'status_code' => $code, 'gross_amount' => $amount, 'signature_key' => $signature]), $qris)->getStatusCode();
    };
    foreach (['qris' => [MidtransQrisPayments::class, [], 'midtrans_qris_reference', 'qris'],
        'bca' => [MidtransBankPayments::class, ['bank' => 'bca'], 'midtrans_bank_reference', 'bank_transfer'],
        'bni' => [MidtransBankPayments::class, ['bank' => 'bni'], 'midtrans_bank_reference', 'bank_transfer'],
        'bri' => [MidtransBankPayments::class, ['bank' => 'bri'], 'midtrans_bank_reference', 'bank_transfer'],
        'gopay' => [MidtransWalletPayments::class, ['provider' => 'gopay'], 'midtrans_wallet_reference', 'gopay'],
        'shopeepay' => [MidtransWalletPayments::class, ['provider' => 'shopeepay'], 'midtrans_wallet_reference', 'shopeepay'],
    ] as $method => [$class, $extra, $column, $type]) {
        $user = 'USR-WH-'.bin2hex(random_bytes(6));
        DB::table('users')->insert(['id' => $user, 'username' => $user, 'email' => "$user@example.invalid",
            'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
            'plan' => 'free', 'mockups_used' => 5, 'created_at' => now(), 'updated_at' => now()]);
        $service = app($class);
        $order = $service->create($user, [...$extra, 'request_id' => (string) Str::uuid(),
            'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid']);
        $ref = $order->reference;
        $source = match ($type) { 'qris' => 'qris', 'bank_transfer' => 'bank', default => 'wallet' };
        $request = Request::create('/'); $request->attributes->set('uigUser', (object) ['id' => $user]);
        $local = app(SubscriptionManagementController::class);
        $before = $requests;
        webhookCheck($local->localStatus($request, $source, $ref, app(SubscriptionHistory::class))->getData()->status === 'pending'
            && $requests === $before, "$method local polling does not call provider");
        $request->attributes->set('uigUser', (object) ['id' => 'OTHER']);
        try { $local->localStatus($request, $source, $ref, app(SubscriptionHistory::class)); throw new LogicException(); }
        catch (HttpExceptionInterface $e) { webhookCheck($e->getStatusCode() === 404, "$method cross-account denied"); }
        foreach ([['49000.00', 'invalid'], ['1.00', null]] as [$amount, $signature]) {
            try { $notify($ref, $amount, '200', $signature); throw new LogicException(); }
            catch (HttpExceptionInterface $e) { webhookCheck($e->getStatusCode() === 403, "$method invalid notification denied"); }
        }
        webhookCheck($requests === $before, "$method rejected before provider call");
        webhookCheck($notify($ref, '49000.00', '201') === 200 && $service->owned($ref, $user)->status === 'pending',
            "$method pending notification");
        webhookCheck($notify($ref) === 200 && $service->owned($ref, $user)->status === 'pending',
            "$method notification alone cannot activate");
        $timeout = true;
        webhookCheck($notify($ref) === 503 && $service->owned($ref, $user)->status === 'pending', "$method timeout leaves pending");
        $timeout = false;
        $remote[$ref]['transaction_status'] = 'settlement'; $remote[$ref]['status_code'] = '200';
        foreach (['gross_amount' => '1.00', 'currency' => 'USD', 'order_id' => 'OTHER', 'payment_type' => 'other'] as $field => $bad) {
            $original = $remote[$ref][$field]; $remote[$ref][$field] = $bad;
            webhookCheck($notify($ref) === 503, "$method rejects provider $field");
            $remote[$ref][$field] = $original;
        }
        if ($source === 'bank') {
            $numbers = $remote[$ref]['va_numbers'];
            unset($remote[$ref]['va_numbers']);
            webhookCheck($notify($ref) === 503, "$method missing bank rejected");
            $remote[$ref]['va_numbers'] = $numbers;
            $remote[$ref]['va_numbers'][0]['bank'] = 'other';
            webhookCheck($notify($ref) === 503, "$method incorrect bank rejected");
            $remote[$ref]['va_numbers'] = $numbers;
        }
        webhookCheck($notify($ref) === 200 && $service->owned($ref, $user)->status === 'success', "$method verified settlement");
        $before = $requests;
        webhookCheck($notify($ref, '49000.00', '201') === 200 && $notify($ref) === 200
            && $requests === $before && $service->owned($ref, $user)->status === 'success', "$method duplicate and late notification");
        $subs = DB::table('subscriptions')->where($column, $ref)->get();
        webhookCheck($subs->count() === 1 && Illuminate\Support\Carbon::parse($subs[0]->starts_at)->addDays(30)
            ->eq(Illuminate\Support\Carbon::parse($subs[0]->ends_at)), "$method one 30-day subscription");
        webhookCheck((int) DB::table('users')->where('id', $user)->value('mockups_used') === 5, "$method quota unchanged");
    }
    foreach (['cancel' => 'cancelled', 'expire' => 'expired', 'deny' => 'failed'] as $providerStatus => $expected) {
        $user = 'USR-WH-'.bin2hex(random_bytes(6));
        DB::table('users')->insert(['id' => $user, 'username' => $user, 'email' => "$user@example.invalid",
            'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
            'plan' => 'free', 'mockups_used' => 5, 'created_at' => now(), 'updated_at' => now()]);
        $order = $qris->create($user, ['request_id' => (string) Str::uuid(), 'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid']);
        $remote[$order->reference]['transaction_status'] = $providerStatus;
        $remote[$order->reference]['status_code'] = '200';
        webhookCheck($notify($order->reference) === 200 && $qris->owned($order->reference, $user)->status === $expected,
            "$providerStatus notification");
        webhookCheck(!DB::table('subscriptions')->where('midtrans_qris_reference', $order->reference)->exists(), "$providerStatus no activation");
    }
    // Exercise the registered HTTP route and its narrow CSRF exception.
    $ref = $order->reference;
    $body = ['order_id' => $ref, 'status_code' => '200', 'gross_amount' => '49000.00',
        'signature_key' => hash('sha512', $ref.'200'.'49000.00'.'test-signature')];
    $kernel = app(Illuminate\Contracts\Http\Kernel::class);
    foreach ([true => 200, false => 403] as $valid => $expected) {
        $payload = $body;
        if (!$valid) $payload['signature_key'] = 'invalid';
        $request = Request::create('/midtrans/sandbox/notification', 'POST', [], [], [],
            ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'], json_encode($payload));
        $response = $kernel->handle($request);
        webhookCheck($response->getStatusCode() === $expected, "HTTP webhook signature $expected (actual ".$response->getStatusCode().")");
        $kernel->terminate($request, $response);
    }
    echo "PASS webhook integration complete\n";
} catch (Throwable $e) {
    fwrite(STDERR, "FAIL ".$e->getMessage()."\n");
    exit(1);
}
