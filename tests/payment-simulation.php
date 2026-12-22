<?php

// All writes are guarded by the isolated MySQL identity and privilege checks.
require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use App\Support\SimulatedPayments;

try {
    Tests\Support\IsolatedDraftDatabase::boot();
    if (!app()->environment(['local', 'testing'])) throw new RuntimeException('Environment not allowed.');
    $action = $argv[1] ?? '';
    if ($action === 'setup') {
        if (!Schema::hasTable('simulated_payment_orders')) {
            (require dirname(__DIR__).'/database/migrations/2026_12_21_000000_create_simulated_payment_orders_table.php')->up();
        }
        if (!Schema::hasColumn('subscriptions', 'simulated_payment_reference')) {
            (require dirname(__DIR__).'/database/migrations/2026_12_22_000000_link_simulated_payments_to_subscriptions.php')->up();
        }
        if (Illuminate\Support\Facades\Artisan::call('subscription:prepare-simulated-pro') !== 0) throw new RuntimeException();
        $id = getenv('DRAFT_BROWSER_USER');
        if (!is_string($id) || !preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)) throw new RuntimeException();
        $other = 'USR-BROWSER-'.bin2hex(random_bytes(6));
        foreach ([$id, $other] as $user) {
            DB::table('users')->insert(['id' => $user, 'username' => $user, 'email' => $user.'@example.invalid',
                'password' => password_hash(bin2hex(random_bytes(24)), PASSWORD_BCRYPT),
                'email_verified_at' => now(), 'mockups_used' => 0, 'created_at' => now(), 'updated_at' => now()]);
        }
        $foreign = (new SimulatedPayments)->create($other, ['request_id' => (string) Str::uuid(),
            'billing_name' => 'Pengguna Uji', 'billing_email' => 'uji@example.invalid', 'payment_method' => 'qris']);
        file_put_contents(getenv('DRAFT_TEST_DIR').'/payment-fixture.json', json_encode(['foreign' => $foreign->reference], JSON_THROW_ON_ERROR));
        echo "Isolated payment schema and synthetic accounts ready.\n";
    } elseif ($action === 'resolve') {
        $reference = $argv[2] ?? ''; $status = $argv[3] ?? '';
        $user = getenv('DRAFT_BROWSER_USER');
        $order = (new SimulatedPayments)->owned($reference, $user);
        $exit = Illuminate\Support\Facades\Artisan::call('payment:simulate', ['reference' => $reference, 'status' => $status]);
        if ($exit !== 0) throw new RuntimeException('Simulation command failed.');
        $resolved = (new SimulatedPayments)->owned($reference, $user);
        if ($resolved->status !== $status) throw new RuntimeException('Unexpected transition.');
        echo "Resolved.\n";
    } elseif ($action === 'expire') {
        $user = getenv('DRAFT_BROWSER_USER');
        $reference = $argv[2] ?? '';
        (new SimulatedPayments)->owned($reference, $user);
        DB::table('simulated_payment_orders')->where('reference', $reference)->where('user_id', $user)
            ->where('status', 'pending')->update(['expires_at' => now()->subMinute()]);
        echo "Expiry prepared.\n";
    } elseif ($action === 'inspect') {
        $user = getenv('DRAFT_BROWSER_USER');
        $account = DB::table('users')->where('id', $user)->first();
        $orders = DB::table('simulated_payment_orders')->where('user_id', $user)->get();
        $subscriptions = DB::table('subscriptions')->where('user_id', $user)->get();
        echo json_encode(['account' => hash('sha256', json_encode($account)), 'subscriptions' => $subscriptions,
            'orders' => $orders], JSON_THROW_ON_ERROR);
    } else throw new RuntimeException('Unknown action.');
} catch (Throwable $e) {
    fwrite(STDERR, 'Payment integration test failed: '.get_class($e)."\n");
    exit(1);
}
