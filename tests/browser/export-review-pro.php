<?php
// Menguji prototype dan ekspor desain.

// Activate a synthetic subscription only on the guarded, disposable MySQL database.
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedPlanDatabase.php';

use App\Support\SimulatedPayments;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Support\IsolatedPlanDatabase;

try {
    if (getenv('UIG_EXPORT_REVIEW_PRO') !== '1') throw new RuntimeException('Review mode required.');
    IsolatedPlanDatabase::boot();
    $id = getenv('DRAFT_BROWSER_USER') ?: '';
    if (!preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)
        || !DB::table('users')->where('id', $id)->where('email', $id.'@example.invalid')->exists()) {
        throw new RuntimeException('Synthetic account required.');
    }
    if (Artisan::call('subscription:prepare-simulated-pro') !== 0) throw new RuntimeException('Plan setup failed.');
    $payments = app(SimulatedPayments::class);
    $order = $payments->create($id, ['request_id' => (string) Str::uuid(), 'payment_method' => 'qris',
        'billing_name' => 'Export fixture', 'billing_email' => $id.'@example.invalid']);
    if ($payments->resolve($order->reference, 'success')->status !== 'success') throw new RuntimeException('Activation failed.');
    echo "Synthetic Pro enabled on isolated database.\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Synthetic Pro setup failed: '.get_class($e)."\n");
    exit(1);
}
