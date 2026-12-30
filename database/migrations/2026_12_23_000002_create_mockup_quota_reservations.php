<?php
// Membuat tabel reservasi kuota mockup.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Uuid;

return new class extends Migration {
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::create('mockup_quota_reservations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('ai_request_id')->nullable()->unique();
            $table->string('legacy_generation_id', 64)->nullable()->unique();
            $table->boolean('legacy_free_offset')->default(false);
            $table->string('user_id', 64);
            $table->string('subscription_id', 64)->nullable();
            $table->string('status', 16);
            $table->timestamps();
            $table->index(['user_id', 'subscription_id', 'status'], 'mockup_quota_account_period');
        });
        Schema::table('ai_usage_events', function (Blueprint $table) {
            $table->decimal('reserved_cost_usd', 18, 8)->nullable();
        });
        // Reclassify only historical successful, quota-consuming runs that match
        // exactly one verified Pro subscription period. Original rows stay intact.
        $references = array_values(array_filter([
            'simulated_payment_reference', 'midtrans_qris_reference',
            'midtrans_bank_reference', 'midtrans_wallet_reference',
        ], fn ($column) => Schema::hasColumn('subscriptions', $column)));
        if (!$references) return;
        $rows = DB::table('generation_runs as g')
            ->join('users as u', 'u.id', '=', 'g.user_id')
            ->join('subscriptions as s', 's.user_id', '=', 'g.user_id')
            ->join('plans as p', 'p.id', '=', 's.plan_id')
            ->where('p.code', 'pro')->where('p.price', 49000)
            ->whereIn('s.status', ['active', 'expired'])
            ->where('g.generation_type', 'mockup')->where('g.consumes_quota', true)
            ->whereIn('g.status', ['success', 'completed'])
            ->whereNotNull('s.starts_at')->whereNotNull('s.ends_at')
            ->whereRaw('COALESCE(g.started_at, g.created_at) >= s.starts_at')
            ->whereRaw('COALESCE(g.started_at, g.created_at) < s.ends_at')
            ->where(function ($q) use ($references) {
                foreach ($references as $column) $q->orWhereNotNull('s.'.$column);
            })
            ->groupBy('g.id', 'g.user_id', 'u.mockups_used')
            ->havingRaw('COUNT(s.id) = 1')
            ->selectRaw('g.id as generation_id, g.user_id, u.mockups_used, MIN(s.id) as subscription_id')
            ->get();
        foreach ($rows->groupBy('user_id') as $runs) {
            // An inconsistent legacy counter must never be reduced by inference.
            $offset = $runs->count() <= (int) $runs->first()->mockups_used;
            foreach ($runs as $run) {
                DB::table('mockup_quota_reservations')->insert([
                    'id' => (string) Uuid::uuid5(Uuid::NAMESPACE_URL, 'uigenesis:legacy-mockup:'.$run->generation_id),
                    'ai_request_id' => null, 'legacy_generation_id' => $run->generation_id,
                    'legacy_free_offset' => $offset, 'user_id' => $run->user_id,
                    'subscription_id' => $run->subscription_id, 'status' => 'consumed',
                    'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        Schema::table('ai_usage_events', function (Blueprint $table) {
            $table->dropColumn('reserved_cost_usd');
        });
        Schema::dropIfExists('mockup_quota_reservations');
    }
};
