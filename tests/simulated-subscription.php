<?php

require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

function checkSubscription(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    checkSubscription(app()->environment('testing'), 'Testing environment required.');
    checkSubscription((bool) preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', getenv('DRAFT_BROWSER_USER') ?: ''), 'Synthetic user required.');
    $user = getenv('DRAFT_BROWSER_USER');
    $action = $argv[1] ?? '';
    $payments = app(SimulatedPayments::class);
    $subscriptions = app(SimulatedSubscriptions::class);
    $fixture = getenv('DRAFT_TEST_DIR').'/subscription-fixture.json';
    if ($action === 'resolve') {
        $reference = $argv[2] ?? '';
        checkSubscription((bool) preg_match('/^SIM-[A-Z0-9]{26}$/D', $reference), 'Invalid reference.');
        checkSubscription(Artisan::call('payment:simulate', ['reference' => $reference, 'status' => 'success']) === 0, 'Concurrent activation failed.');
        echo "PASS\n";
    } elseif ($action === 'setup') {
        if (!Schema::hasTable('simulated_payment_orders')) {
            (require dirname(__DIR__).'/database/migrations/2026_12_21_000000_create_simulated_payment_orders_table.php')->up();
        }
        if (!Schema::hasColumn('subscriptions', 'simulated_payment_reference')) {
            (require dirname(__DIR__).'/database/migrations/2026_12_22_000000_link_simulated_payments_to_subscriptions.php')->up();
        }
        checkSubscription(Artisan::call('subscription:prepare-simulated-pro') === 0, 'Plan preparation failed.');
        $plan = DB::table('plans')->where('code', 'pro')->first();
        checkSubscription($plan && $plan->quota_limit === null && (int) $plan->price === 49000, 'Unexpected Pro reference.');
        checkSubscription(Artisan::call('subscription:prepare-simulated-pro') === 0
            && DB::table('plans')->where('code', 'pro')->count() === 1, 'Plan preparation not idempotent.');
        $indexes = DB::select("SELECT INDEX_NAME, NON_UNIQUE, COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='subscriptions' AND COLUMN_NAME='simulated_payment_reference'");
        checkSubscription(count($indexes) === 1 && (int) $indexes[0]->NON_UNIQUE === 0, 'Missing unique reference.');
        $foreign = DB::select("SELECT REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='subscriptions' AND COLUMN_NAME='simulated_payment_reference' AND REFERENCED_TABLE_NAME IS NOT NULL");
        checkSubscription(count($foreign) === 1 && $foreign[0]->REFERENCED_TABLE_NAME === 'simulated_payment_orders' && $foreign[0]->REFERENCED_COLUMN_NAME === 'reference', 'Missing payment foreign key.');
        $other = 'USR-BROWSER-'.bin2hex(random_bytes(6));
        foreach ([$user, $other] as $id) {
            DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
                'password' => password_hash(bin2hex(random_bytes(24)), PASSWORD_BCRYPT), 'email_verified_at' => now(),
                'plan' => 'free', 'mockups_used' => 5, 'created_at' => now(), 'updated_at' => now()]);
        }
        $create = fn ($id) => $payments->create($id, ['request_id' => (string) Str::uuid(),
            'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid', 'payment_method' => 'qris']);
        $browser = $create($user);
        $pending = $create($other);
        $failed = $create($other); $payments->resolve($failed->reference, 'failed');
        $cancelled = $create($other); $payments->resolve($cancelled->reference, 'cancelled', $other);
        $expired = $create($other);
        DB::table('simulated_payment_orders')->where('reference', $expired->reference)->update(['expires_at' => now()->subMinute()]);
        checkSubscription($payments->resolve($expired->reference, 'success')->status === 'expired', 'Expired order activated.');
        $invalid = $create($other);
        DB::table('simulated_payment_orders')->where('reference', $invalid->reference)->update(['amount' => 1]);
        try { $payments->resolve($invalid->reference, 'success'); throw new LogicException('Invalid amount accepted.'); }
        catch (RuntimeException $e) { checkSubscription($e->getMessage() !== 'Invalid amount accepted.', 'Invalid amount accepted.'); }
        checkSubscription(DB::table('simulated_payment_orders')->where('reference', $invalid->reference)->value('status') === 'pending', 'Failed activation changed status.');
        $legacy = $create($other);
        DB::table('simulated_payment_orders')->where('reference', $legacy->reference)->update(['status' => 'success', 'resolved_at' => now()]);
        checkSubscription(Artisan::call('payment:simulate', ['reference' => $legacy->reference, 'status' => 'success']) !== 0, 'Legacy activation allowed.');
        checkSubscription(!$subscriptions->forOrder($legacy->reference, $other), 'Legacy order activated.');
        foreach ([$pending, $failed, $cancelled, $expired] as $order) {
            checkSubscription(!$subscriptions->forOrder($order->reference, $other), 'Unverified order activated.');
        }
        try { $payments->resolve($pending->reference, 'success', $other); throw new RuntimeException('Public success allowed.'); }
        catch (HttpExceptionInterface $e) { checkSubscription($e->getStatusCode() === 403, 'Wrong rejection.'); }
        try { $payments->owned($browser->reference, $other); throw new RuntimeException('Foreign order exposed.'); }
        catch (HttpExceptionInterface $e) { checkSubscription($e->getStatusCode() === 404, 'Wrong ownership rejection.'); }
        checkSubscription(Artisan::call('payment:simulate', ['reference' => $browser->reference, 'status' => 'success']) === 0, 'Activation failed.');
        $sub = $subscriptions->forOrder($browser->reference, $user);
        checkSubscription($sub && $sub->status === 'active', 'Subscription missing.');
        $repeatCheckout = $create($user);
        checkSubscription($repeatCheckout->reference === $browser->reference, 'Active subscription allowed a new order.');
        checkSubscription(DB::table('simulated_payment_orders')->where('user_id', $user)->count() === 1, 'Duplicate checkout order.');
        checkSubscription(\Illuminate\Support\Carbon::parse($sub->starts_at)->addDays(30)->eq(\Illuminate\Support\Carbon::parse($sub->ends_at)), 'Wrong duration.');
        checkSubscription(Artisan::call('payment:simulate', ['reference' => $browser->reference, 'status' => 'success']) === 0, 'Repeat failed.');
        checkSubscription(DB::table('subscriptions')->where('simulated_payment_reference', $browser->reference)->count() === 1, 'Duplicate subscription.');
        $otherOrder = $create($other);
        $workers = [];
        for ($i = 0; $i < 2; $i++) {
            $process = proc_open([PHP_BINARY, '-d', 'error_reporting=0', '-d', 'display_errors=0', __FILE__, 'resolve', $otherOrder->reference],
                [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, null, null, ['bypass_shell' => true]);
            checkSubscription(is_resource($process), 'Worker unavailable.');
            fclose($pipes[0]); $workers[] = [$process, $pipes];
        }
        foreach ($workers as [$process, $pipes]) {
            $output = stream_get_contents($pipes[1]); fclose($pipes[1]);
            $error = stream_get_contents($pipes[2]); fclose($pipes[2]);
            checkSubscription(proc_close($process) === 0 && trim($output) === 'PASS', 'Concurrent worker failed.');
        }
        checkSubscription(DB::table('subscriptions')->where('simulated_payment_reference', $otherOrder->reference)->count() === 1, 'Concurrent duplicate.');
        DB::table('subscriptions')->where('simulated_payment_reference', $otherOrder->reference)
            ->update(['starts_at' => now()->subDays(31), 'ends_at' => now()->subDay()]);
        checkSubscription($subscriptions->current($other) === null, 'Expired access retained.');
        checkSubscription($subscriptions->forOrder($otherOrder->reference, $other)->status === 'expired', 'Expiry not recorded.');
        $account = DB::table('users')->where('id', $user)->first();
        checkSubscription($account->plan === 'free' && (int) $account->mockups_used === 5, 'AI entitlement changed.');
        foreach ([\App\Http\Controllers\AiMockupController::class, \App\Http\Controllers\AiPaletteController::class] as $controller) {
            $request = \Illuminate\Http\Request::create('/', 'POST', ['app_name' => 'Uji', 'style' => 'modern',
                'category' => 'commerce', 'pages' => ['Home'], 'palette' => ['name' => 'Uji', 'colors' => [
                    'primary' => '#111111', 'secondary' => '#222222', 'accent' => '#333333',
                    'background' => '#FFFFFF', 'text' => '#000000']]]);
            $session = new \Illuminate\Session\Store('test', new \Illuminate\Session\ArraySessionHandler(120));
            $session->start(); $session->put('uig_user_id', $user); $request->setLaravelSession($session);
            checkSubscription(app($controller)($request)->getStatusCode() === 429, 'AI quota bypass.');
        }
        file_put_contents($fixture, json_encode(['reference' => $browser->reference, 'foreign' => $otherOrder->reference], JSON_THROW_ON_ERROR));
        echo "PASS: activation, duration, idempotency, ownership, expiry, unverified orders and AI limits.\n";
    } else throw new RuntimeException('Unknown action.');
} catch (Throwable $e) {
    fwrite(STDERR, 'Subscription test failed ('.get_class($e).'): '.$e->getMessage()."\n");
    exit(1);
}
