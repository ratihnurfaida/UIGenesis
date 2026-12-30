<?php
// Mengelola reservasi dan penggunaan kuota mockup.

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

final class MockupQuota
{
    public function ready(): bool
    {
        return Schema::hasTable('mockup_quota_reservations') && Schema::hasColumn('ai_usage_events', 'reserved_cost_usd');
    }

    public function snapshot(object $user): array
    {
        $subscription = app(SimulatedSubscriptions::class)->current((string) $user->id);
        // The dashboard remains readable before the approved migration is deployed.
        if (!$this->ready()) {
            $limit = PlanPolicy::get($subscription ? 'pro' : 'free', 'generations');
            $used = $subscription ? $limit : max(0, (int) $user->mockups_used);
            return ['used' => $used, 'limit' => $limit, 'remaining' => max(0, $limit - $used),
                'plan' => $subscription ? 'pro' : 'free'];
        }
        return $this->snapshotFor($user, $subscription);
    }

    // Mengambil snapshot desain yang diperlukan.
    private function snapshotFor(object $user, ?object $subscription): array
    {
        $query = DB::table('mockup_quota_reservations')->where('user_id', $user->id);
        if ($subscription) {
            $query->where('subscription_id', $subscription->id);
            $used = (clone $query)->where('status', 'consumed')->count();
        } else {
            $query->whereNull('subscription_id');
            // Verified historical Pro usage remains in the original counter.
            $offset = DB::table('mockup_quota_reservations')->where('user_id', $user->id)
                ->where('legacy_free_offset', true)->count();
            $used = max(0, (int) $user->mockups_used - $offset);
        }
        $pending = $query->where('status', 'reserved')->count();
        $limit = PlanPolicy::get($subscription ? 'pro' : 'free', 'generations');
        return ['used' => $used + $pending, 'limit' => $limit,
            'remaining' => max(0, $limit - $used - $pending),
            'plan' => $subscription ? 'pro' : 'free'];
    }

    // Mereservasi kuota sebelum permintaan dijalankan.
    public function reserve(string $userId, string $requestId): array
    {
        return DB::transaction(function () use ($userId, $requestId) {
            $user = DB::table('users')->where('id', $userId)->lockForUpdate()->first();
            if (!$user || !$user->email_verified_at) return ['authorized' => false];
            $request = DB::table('ai_requests')->where('id', $requestId)->where('user_id', $userId)
                ->whereIn('operation', ['mockup', 'page_regenerate'])->where('status', 'running')->first();
            if (!$request) throw new RuntimeException('Permintaan kuota tidak valid.');
            $this->releaseAbandoned($userId);
            $subscription = app(SimulatedSubscriptions::class)->current($userId);
            $quota = $this->snapshotFor($user, $subscription);
            if (DB::table('mockup_quota_reservations')->where('ai_request_id', $requestId)->exists()
                || $quota['remaining'] === 0) return ['authorized' => true, 'allowed' => false, ...$quota];
            DB::table('mockup_quota_reservations')->insert([
                'id' => $requestId, 'ai_request_id' => $requestId, 'user_id' => $userId,
                'subscription_id' => $subscription->id ?? null, 'status' => 'reserved',
                'created_at' => now(), 'updated_at' => now(),
            ]);
            return ['authorized' => true, 'allowed' => true, ...$this->snapshotFor($user, $subscription)];
        });
    }

    public function finish(string $userId, string $requestId, bool $success): array
    {
        return DB::transaction(function () use ($userId, $requestId, $success) {
            $user = DB::table('users')->where('id', $userId)->lockForUpdate()->first();
            if (!$user) throw new RuntimeException('Akun tidak tersedia.');
            $reservation = DB::table('mockup_quota_reservations')->where('user_id', $userId)
                ->where('ai_request_id', $requestId)->lockForUpdate()->first();
            if ($success && (!$reservation || $reservation->status === 'released')) {
                throw new RuntimeException('Reservasi kuota telah berakhir.');
            }
            if ($reservation && $reservation->status === 'reserved') {
                if ($success && $reservation->subscription_id === null) {
                    DB::table('users')->where('id', $userId)->increment('mockups_used');
                    $user->mockups_used++;
                }
                DB::table('mockup_quota_reservations')->where('ai_request_id', $requestId)
                    ->update(['status' => $success ? 'consumed' : 'released', 'updated_at' => now()]);
            }
            return $this->snapshot($user);
        });
    }

    // Called under the user lock. An expired request cannot later consume a released reservation.
    private function releaseAbandoned(string $userId): void
    {
        $ids = DB::table('mockup_quota_reservations as q')->join('ai_requests as r', 'r.id', '=', 'q.ai_request_id')
            ->where('q.user_id', $userId)->where('q.status', 'reserved')
            ->where('r.expires_at', '<=', now())->whereIn('r.status', ['running', 'unknown', 'failed'])
            ->pluck('q.ai_request_id');
        if ($ids->isEmpty()) return;
        DB::table('ai_requests')->whereIn('id', $ids)->where('status', 'running')
            ->update(['status' => 'unknown', 'active_key' => null, 'updated_at' => now()]);
        DB::table('mockup_quota_reservations')->whereIn('ai_request_id', $ids)->where('status', 'reserved')
            ->update(['status' => 'released', 'updated_at' => now()]);
    }
}
