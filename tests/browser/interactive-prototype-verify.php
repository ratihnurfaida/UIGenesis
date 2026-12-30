<?php
// Menguji prototype dan ekspor desain.

// Read-only assertions for the synthetic browser account.
require getcwd().'/vendor/autoload.php';
require_once getcwd().'/tests/Support/IsolatedPrototypeDatabase.php';

use Illuminate\Support\Facades\DB;
use Tests\Support\IsolatedPrototypeDatabase;

try {
IsolatedPrototypeDatabase::boot();
$id = getenv('DRAFT_BROWSER_USER') ?: '';
if (getenv('SECTION_TEST_SIMULATION') !== '1' || !preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)) exit(1);
$user = DB::table('users')->where('id', $id)->where('email', $id.'@example.invalid')->first();
if (!$user || (int) $user->mockups_used !== 0
    || DB::table('mockup_quota_reservations')->where('user_id', $id)->exists()
    || DB::table('ai_requests')->where('user_id', $id)->exists()) {
    fwrite(STDERR, "FAIL synthetic prototype account AI usage\n");
    exit(1);
}
echo "PASS synthetic prototype account: no AI requests or quota consumption\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Prototype quota verification failed: '.get_class($e)."\n");
    exit(1);
}
