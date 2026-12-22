<?php

require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

try {
    Tests\Support\IsolatedDraftDatabase::boot();
    if (!app()->environment('testing') || getenv('PAYMENT_ACCOUNT_SETUP') !== '1') throw new RuntimeException();
    $methods = ['qris', 'bca', 'bni', 'bri', 'gopay', 'shopeepay'];
    $fixturePath = getenv('DRAFT_TEST_DIR').'/payment-test-accounts.json';
    $previous = is_file($fixturePath) ? json_decode(file_get_contents($fixturePath), true, 512, JSON_THROW_ON_ERROR) : [];
    $fixture = [];
    foreach ($methods as $method) {
        $existing = $previous[$method] ?? '';
        if (preg_match('/^USR-PAYTEST-[a-f0-9]{12}$/D', $existing)
            && Illuminate\Support\Facades\DB::table('users')->where('id', $existing)
                ->where('email', $existing.'@example.invalid')->where('plan', 'free')->exists()
            && !Illuminate\Support\Facades\DB::table('subscriptions')->where('user_id', $existing)->where('status', 'active')->exists()) {
            $fixture[$method] = $existing;
            continue;
        }
        $id = 'USR-PAYTEST-'.bin2hex(random_bytes(6));
        Illuminate\Support\Facades\DB::table('users')->insert([
            'id' => $id, 'username' => 'Uji '.strtoupper($method), 'email' => $id.'@example.invalid',
            'password' => password_hash(bin2hex(random_bytes(32)), PASSWORD_BCRYPT),
            'email_verified_at' => now(), 'plan' => 'free', 'mockups_used' => 5,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $fixture[$method] = $id;
    }
    file_put_contents($fixturePath, json_encode($fixture, JSON_THROW_ON_ERROR));
    echo "Six isolated payment test accounts prepared.\n";
} catch (Throwable) {
    fwrite(STDERR, "Isolated account setup failed.\n"); exit(1);
}
