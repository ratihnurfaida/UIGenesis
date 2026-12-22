<?php

require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

use App\Support\MidtransSandboxConfig;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

try {
    Tests\Support\IsolatedDraftDatabase::boot();
    if (!app()->environment('testing')) throw new RuntimeException('Testing environment required.');
    foreach (['users', 'plans', 'subscriptions', 'midtrans_qris_orders', 'midtrans_bank_orders', 'midtrans_wallet_orders'] as $table) {
        if (!Schema::hasTable($table)) throw new RuntimeException('Missing isolated schema: '.$table);
    }
    foreach (['midtrans_qris_reference', 'midtrans_bank_reference', 'midtrans_wallet_reference'] as $column) {
        if (!Schema::hasColumn('subscriptions', $column)) throw new RuntimeException('Missing isolated subscription schema.');
    }
    $plans = DB::table('plans')->where('code', 'pro')->where('is_active', true)->get();
    if ($plans->count() !== 1 || (int) $plans[0]->price !== 49000) throw new RuntimeException('Pro reference mismatch.');
    MidtransSandboxConfig::coreApiBaseUrl(config('midtrans'));
    if (!extension_loaded('openssl') || !extension_loaded('curl')) throw new RuntimeException('TLS support unavailable.');
    // MidtransCoreApi explicitly overrides the cURL CA when a bundle is configured.
    $ca = config('midtrans.ca_bundle') ?: (ini_get('curl.cainfo') ?: ini_get('openssl.cafile'));
    if ($ca && (!is_string($ca) || !is_file($ca) || !is_readable($ca))) throw new RuntimeException('CA file unavailable.');
    $keyReady = is_string(config('midtrans.server_key')) && trim(config('midtrans.server_key')) !== '';
    $signatureReady = is_string(config('midtrans.signature_secret_key')) && trim(config('midtrans.signature_secret_key')) !== '';
    $file = getenv('DRAFT_TEST_DIR').'/webhook-test-accounts.json';
    $serving = in_array('--serve', $argv, true);
    if ($serving && !is_file($file)) throw new RuntimeException('Prepare accounts first.');
    $methods = ['qris', 'bca', 'bni', 'bri', 'gopay', 'shopeepay'];
    if (is_file($file)) {
        $accounts = json_decode(file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);
        foreach ($methods as $method) {
            $id = $accounts[$method] ?? '';
            $user = DB::table('users')->where('id', $id)->first();
            if (!preg_match('/^USR-WHP-[a-f0-9]{16}$/D', $id) || !$user
                || !str_ends_with($user->email, '@example.invalid') || $user->plan !== 'free'
                || !$user->email_verified_at || (!$serving && DB::table('subscriptions')->where('user_id', $id)->exists())) {
                throw new RuntimeException('Existing test account is not ready; preserve it for review.');
            }
            foreach (['midtrans_qris_orders', 'midtrans_bank_orders', 'midtrans_wallet_orders'] as $table) {
                if (!$serving && DB::table($table)->where('user_id', $id)->where('status', 'pending')->exists()) {
                    throw new RuntimeException('Existing test account has a pending order.');
                }
            }
        }
    } else {
        $accounts = DB::transaction(function () use ($methods) {
            $accounts = [];
            foreach ($methods as $method) {
                $id = 'USR-WHP-'.bin2hex(random_bytes(8));
                DB::table('users')->insert(['id' => $id, 'username' => 'Uji '.$method.' '.substr($id, -8),
                    'email' => strtolower($id).'@example.invalid', 'password' => password_hash(bin2hex(random_bytes(32)), PASSWORD_BCRYPT),
                    'email_verified_at' => now(), 'plan' => 'free', 'mockups_used' => 0,
                    'created_at' => now(), 'updated_at' => now()]);
                $accounts[$method] = $id;
            }
            return $accounts;
        });
        if (file_put_contents($file, json_encode($accounts, JSON_THROW_ON_ERROR), LOCK_EX) === false) {
            throw new RuntimeException('Cannot save isolated account mapping.');
        }
    }
    echo 'PASS isolated schema and six free test accounts'.PHP_EOL;
    echo 'Sandbox configuration: '.($keyReady && $signatureReady ? 'keys present' : 'keys incomplete').PHP_EOL;
    echo 'PASS local TLS support and configured CA paths'.PHP_EOL;
} catch (Throwable $e) {
    fwrite(STDERR, 'Preparation failed: '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine().PHP_EOL);
    exit(1);
}
