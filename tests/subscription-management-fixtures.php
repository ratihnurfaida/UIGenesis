<?php

require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

use App\Support\MidtransBankPayments;
use App\Support\MidtransQrisPayments;
use App\Support\MidtransWalletPayments;
use App\Support\SimulatedPayments;
use App\Support\SubscriptionHistory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

function managementCheck(bool $ok, string $label): void {
    if (!$ok) throw new RuntimeException($label);
    echo "PASS $label\n";
}

try {
    Tests\Support\IsolatedDraftDatabase::boot();
    managementCheck(app()->environment('testing') && getenv('PAYMENT_ACCOUNT_SETUP') === '1', 'Isolated fixture guard');
    config(['midtrans.server_key' => 'fake-server-key', 'midtrans.signature_secret_key' => 'fake-signature-key',
        'midtrans.is_production' => false, 'midtrans.qris_enabled' => true, 'midtrans.bank_enabled' => true, 'midtrans.wallet_enabled' => true]);
    $remote = []; $calls = 0;
    Http::swap(new Illuminate\Http\Client\Factory());
    Http::preventStrayRequests();
    Http::fake(function ($request) use (&$remote, &$calls) {
        $calls++; $url = parse_url($request->url()); $path = $url['path'] ?? '';
        if (($url['host'] ?? '') !== 'api.sandbox.midtrans.com') throw new RuntimeException('Unexpected host');
        if ($path === '/v2/charge') {
            $body = $request->data(); $ref = $body['transaction_details']['order_id']; $type = $body['payment_type'];
            $data = ['status_code' => '201', 'order_id' => $ref, 'gross_amount' => '49000.00', 'currency' => 'IDR',
                'payment_type' => $type, 'transaction_status' => 'pending', 'fraud_status' => 'accept'];
            if ($type === 'bank_transfer') $data['va_numbers'] = [['bank' => $body['bank_transfer']['bank'], 'va_number' => '1234567890123456']];
            if (in_array($type, ['gopay', 'shopeepay'], true)) $data['actions'] = [
                ['name' => 'generate-qr-code', 'method' => 'GET', 'url' => "https://api.sandbox.midtrans.com/v2/$type/test-id/qr-code"],
                ['name' => 'deeplink-redirect', 'method' => 'GET', 'url' => "https://simulator.sandbox.midtrans.com/$type/ui/checkout?referenceid=test"]];
            $remote[$ref] = $data; return Http::response($data, 201);
        }
        if (preg_match('~^/v2/((?:MID|MVA|MEW)-[A-Z0-9]{26})/status$~D', $path, $m) && isset($remote[$m[1]])) return Http::response($remote[$m[1]], 200);
        throw new RuntimeException('Unexpected request');
    });
    $users = [];
    foreach (['free', 'active', 'expired', 'oneday', 'boundary', 'repurchase', 'stale'] as $kind) {
        $id = 'USR-MGMT-'.bin2hex(random_bytes(6));
        DB::table('users')->insert(['id' => $id, 'username' => 'Uji '.ucfirst($kind).' '.substr($id, -6), 'email' => $id.'@example.invalid',
            'password' => password_hash(bin2hex(random_bytes(24)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
            'plan' => 'free', 'mockups_used' => 2, 'created_at' => now(), 'updated_at' => now()]);
        $users[$kind] = $id;
    }
    $data = fn ($provider = null) => ['request_id' => (string) Str::uuid(), 'billing_name' => 'Pengguna Uji',
        'billing_email' => 'uji@example.invalid', 'provider' => $provider];
    $qris = app(MidtransQrisPayments::class); $bank = app(MidtransBankPayments::class); $wallet = app(MidtransWalletPayments::class);
    foreach ([[$qris, null, 'deny'], [$bank, 'bca', 'cancel'], [$wallet, 'gopay', 'expire']] as [$service, $provider, $status]) {
        $order = $service->create($users['free'], [...$data($provider), 'bank' => $provider]);
        $remote[$order->reference]['transaction_status'] = $status; $remote[$order->reference]['status_code'] = $status === 'deny' ? '407' : '200';
        $service->refresh($order->reference, $users['free']);
    }
    $local = app(SimulatedPayments::class);
    $order = $local->create($users['free'], [...$data(), 'payment_method' => 'qris']);
    $local->resolve($order->reference, 'cancelled', $users['free']);
    $bank->create($users['free'], [...$data(), 'bank' => 'bni']);
    foreach (['active', 'expired'] as $kind) {
        $order = $wallet->create($users[$kind], $data('shopeepay'));
        $remote[$order->reference]['transaction_status'] = 'settlement'; $remote[$order->reference]['status_code'] = '200';
        $wallet->refresh($order->reference, $users[$kind]);
        if ($kind === 'expired') DB::table('subscriptions')->where('midtrans_wallet_reference', $order->reference)
            ->where('user_id', $users[$kind])->update(['starts_at' => now()->subDays(31), 'ends_at' => now()->subDay()]);
    }
    $history = app(SubscriptionHistory::class); $account = fn ($kind) => DB::table('users')->where('id', $users[$kind])->first();
    $policy = app(App\Support\SimulatedSubscriptions::class);
    $clock = Illuminate\Support\Carbon::now()->startOfSecond();
    try {
        foreach (['oneday' => 29, 'boundary' => 30, 'repurchase' => 31] as $kind => $days) {
            Illuminate\Support\Carbon::setTestNow($clock->copy()->subDays($days));
            $order = $local->create($users[$kind], [...$data(), 'payment_method' => 'qris']);
            $local->resolve($order->reference, 'success');
        }
        Illuminate\Support\Carbon::setTestNow($clock);
        managementCheck($policy->summary($policy->current($users['oneday']))['remaining_days'] === 1, 'One day remaining');
        managementCheck(!$policy->current($users['boundary']) && $policy->latestExpired($users['boundary']), 'Exact expiry boundary');
        managementCheck(DB::table('subscriptions')->where('user_id', $users['boundary'])->value('status') === 'active', 'Expiry reads do not rewrite history');
        $old = $policy->latestExpired($users['repurchase']);
        $oldRef = $old->simulated_payment_reference;
        $oldResult = $local->resolve($oldRef, 'success');
        managementCheck($oldResult->status === 'success' && !$policy->current($users['repurchase']), 'Old success cannot reactivate');
        $new = $local->create($users['repurchase'], [...$data(), 'payment_method' => 'qris']);
        $local->resolve($new->reference, 'success');
        managementCheck($new->reference !== $oldRef && $policy->current($users['repurchase'])
            && DB::table('subscriptions')->where('user_id', $users['repurchase'])->count() === 2, 'Repurchase keeps history');
        $local->resolve($new->reference, 'success');
        managementCheck(DB::table('subscriptions')->where('user_id', $users['repurchase'])->count() === 2, 'Duplicate activation prevented');
        foreach (['qris' => $qris, 'bank' => $bank, 'wallet' => $wallet] as $type => $service) {
            $id = 'USR-REBUY-'.bin2hex(random_bytes(6));
            DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
                'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
                'plan' => 'free', 'mockups_used' => 2, 'created_at' => now(), 'updated_at' => now()]);
            $provider = $type === 'bank' ? 'bca' : ($type === 'wallet' ? 'gopay' : null);
            Illuminate\Support\Carbon::setTestNow($clock->copy()->subDays(30));
            $first = $service->create($id, [...$data($provider), 'bank' => $provider]);
            $remote[$first->reference]['transaction_status'] = 'settlement'; $remote[$first->reference]['status_code'] = '200';
            $service->refresh($first->reference, $id);
            Illuminate\Support\Carbon::setTestNow($clock);
            $beforeOld = $calls;
            $service->refresh($first->reference, $id);
            managementCheck(!$policy->current($id) && $calls === $beforeOld, $type.' old success cannot reactivate');
            $second = $service->create($id, [...$data($provider), 'bank' => $provider]);
            $remote[$second->reference]['transaction_status'] = 'settlement'; $remote[$second->reference]['status_code'] = '200';
            $service->refresh($second->reference, $id);
            managementCheck($first->reference !== $second->reference && $policy->current($id)
                && DB::table('subscriptions')->where('user_id', $id)->count() === 2
                && (int) DB::table('users')->where('id', $id)->value('mockups_used') === 2, $type.' repurchase preserves history and quota');
        }
        foreach (['qris' => $qris, 'bank' => $bank, 'wallet' => $wallet] as $type => $service) {
            // Each stale order uses a separate test user and a simulated clock.
            $id = 'USR-STALE-'.bin2hex(random_bytes(6));
            DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
                'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
                'plan' => 'free', 'mockups_used' => 2, 'created_at' => now(), 'updated_at' => now()]);
            Illuminate\Support\Carbon::setTestNow($clock->copy()->subMinutes(31));
            $provider = $type === 'bank' ? 'bca' : ($type === 'wallet' ? 'gopay' : null);
            $order = $service->create($id, [...$data($provider), 'bank' => $provider]);
            Illuminate\Support\Carbon::setTestNow($clock);
            $remote[$order->reference]['transaction_status'] = 'settlement'; $remote[$order->reference]['status_code'] = '200';
            try { $service->refresh($order->reference, $id); throw new LogicException('Stale order activated'); }
            catch (RuntimeException $e) { managementCheck(!DB::table('subscriptions')->where('user_id', $id)->exists(), $type.' stale order blocked'); }
        }
    } finally { Illuminate\Support\Carbon::setTestNow(); }
    config(['midtrans.is_production' => true]);
    managementCheck(!$qris->enabled() && !$bank->enabled() && !$wallet->enabled(), 'Production is rejected');
    config(['midtrans.is_production' => false]);
    $before = $calls;
    managementCheck($history->subscription($account('free'))['plan'] === 'Gratis', 'Free plan');
    managementCheck($history->subscription($account('active'))['plan'] === 'Pro' && $history->subscription($account('active'))['remaining'] === 30, 'Active Pro');
    managementCheck($history->subscription($account('expired'))['plan'] === 'Gratis' && $history->subscription($account('expired'))['previous_expired'], 'Expired Pro');
    $rows = $history->history($users['free'])->items();
    managementCheck(count($rows) === 5 && count(array_unique(array_column($rows, 'source'))) === 4, 'All payment sources');
    $statuses = array_column($rows, 'status');
    managementCheck(!array_diff(['failed', 'cancelled', 'expired', 'pending'], $statuses), 'Stored payment statuses');
    $success = $history->history($users['active'])->items()[0];
    managementCheck($success->status === 'success' && $history->statusLabel($success->status) === 'Pembayaran berhasil', 'Verified success');
    try { $history->find($success->source, $success->reference, $users['free']); throw new LogicException('Ownership bypass'); }
    catch (HttpExceptionInterface $e) { managementCheck($e->getStatusCode() === 404, 'Cross-account detail denied'); }
    foreach ($rows as $row) managementCheck($history->find($row->source, $row->reference, $users['free'])->reference === $row->reference, 'Owned detail '.$row->source);
    managementCheck($calls === $before, 'History performs no provider calls');
    managementCheck((int) $account('active')->mockups_used === 2, 'AI quota unchanged');
    file_put_contents(getenv('DRAFT_TEST_DIR').'/subscription-management-fixtures.json', json_encode($users, JSON_THROW_ON_ERROR));
} catch (Throwable $e) {
    if ($e instanceof Illuminate\Database\UniqueConstraintViolationException) {
        preg_match('/(?:insert into|update) [`"]?([a-z_]+)/i', $e->getSql(), $table);
        preg_match('/for key [\'`]([a-zA-Z0-9_.]+)[\'`]/i', $e->errorInfo[2] ?? '', $key);
        fwrite(STDERR, 'Unique constraint: '.($table[1] ?? '?').' '.($key[1] ?? '?')."\n");
    }
    fwrite(STDERR, 'FAIL '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine()."\n"); exit(1);
}
