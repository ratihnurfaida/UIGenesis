<?php

namespace App\Console\Commands;

use App\Support\ReadableCode;
use App\Support\SimulatedPayments;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

final class PrepareSimulatedProPlan extends Command
{
    protected $signature = 'subscription:prepare-simulated-pro';
    protected $description = 'Prepare the Pro plan reference for local subscription simulations';

    public function handle(): int
    {
        if (!app()->environment(['local', 'testing'])) {
            $this->error('Hanya tersedia di lingkungan lokal atau pengujian.');
            return self::FAILURE;
        }
        try {
            DB::transaction(function (): void {
                $plan = DB::table('plans')->where('code', 'pro')->lockForUpdate()->first();
                if ($plan) {
                    if (!$plan->is_active || (float) $plan->price !== (float) SimulatedPayments::AMOUNT) {
                        throw new \RuntimeException('Referensi paket Pro yang ada tidak sesuai.');
                    }
                    return;
                }
                DB::table('plans')->insert(['id' => ReadableCode::nextId('plans'), 'code' => 'pro', 'name' => 'Pro',
                    'price' => SimulatedPayments::AMOUNT, 'quota_limit' => null, 'quota_period' => 'monthly',
                    'is_active' => true, 'created_at' => now(), 'updated_at' => now()]);
            }, 3);
            $this->info('Referensi Pro simulasi siap. Kuota AI tidak diaktifkan.');
            return self::SUCCESS;
        } catch (\RuntimeException $e) {
            $this->error($e->getMessage());
            return self::FAILURE;
        }
    }
}
