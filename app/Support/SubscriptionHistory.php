<?php
// Menyusun riwayat langganan pengguna.

namespace App\Support;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Read-only views of locally recorded subscription and payment data. */
final class SubscriptionHistory
{
    private const SOURCES = [
        'local' => ['simulated_payment_orders', 'method', 'provider', 'plan_code', 'subscription.payment.show'],
        'qris' => ['midtrans_qris_orders', null, null, null, 'subscription.midtrans.show'],
        'bank' => ['midtrans_bank_orders', null, 'bank', null, 'subscription.midtrans-bank.show'],
        'wallet' => ['midtrans_wallet_orders', null, 'provider', null, 'subscription.midtrans-wallet.show'],
    ];

    public function subscription(object $account): array
    {
        $policy = app(SimulatedSubscriptions::class);
        $rows = DB::table('subscriptions as s')->join('plans as p', 'p.id', '=', 's.plan_id')
            ->where('s.user_id', $account->id)
            ->where('p.code', 'pro')->where('p.price', config('plans.pro.price'))
            ->where(function ($query) {
                $query->whereNotNull('s.simulated_payment_reference')
                    ->orWhereNotNull('s.midtrans_qris_reference')
                    ->orWhereNotNull('s.midtrans_bank_reference')
                    ->orWhereNotNull('s.midtrans_wallet_reference');
            })->select('s.*', 'p.code')->orderByDesc('s.starts_at')->get();
        $at = now();
        $active = $policy->current((string) $account->id);
        $latest = $active ?? $rows->first();
        $expired = !$active && $latest && $policy->effectiveStatus($latest, $at) === 'expired';
        $quota = app(MockupQuota::class)->snapshot($account);
        $remaining = $active ? max(0, (int) ceil((\Illuminate\Support\Carbon::parse($active->ends_at)->timestamp - $at->timestamp) / 86400)) : 0;
        return [
            'plan' => $quota['plan'] === 'pro' ? 'Pro' : 'Gratis',
            'status' => $quota['plan'] === 'pro' ? 'Aktif' : 'Gratis',
            'previous_expired' => $expired ? $latest : null,
            'source' => $active ? $policy->source($active) : null,
            'previous_source' => $expired ? $policy->source($latest) : null,
            'start' => $active->starts_at ?? null, 'end' => $active->ends_at ?? null, 'remaining' => $remaining,
            'quota_limit' => $quota['limit'], 'quota_used' => $quota['used'],
        ];
    }

    private function query(string $source, string $userId): Builder
    {
        [$table, $method, $provider, $plan] = self::SOURCES[$source];
        $methodSql = $method ?? "'$source'";
        $providerSql = $provider ?? 'NULL';
        $planSql = $plan ?? "'pro'";
        return DB::table($table)->where('user_id', $userId)
            ->select('reference', 'amount', 'status', 'created_at', 'expires_at')
            ->selectRaw("? as source, $methodSql as method, $providerSql as provider, $planSql as plan_code", [$source]);
    }

    public function history(string $userId)
    {
        $union = null;
        foreach (self::SOURCES as $source => [$table]) {
            if (!Schema::hasTable($table)) continue;
            $query = $this->query($source, $userId);
            $union = $union ? $union->unionAll($query) : $query;
        }
        if (!$union) return null;
        return DB::query()->fromSub($union, 'payments')->orderByDesc('created_at')->orderByDesc('reference')->paginate(15);
    }

    public function find(string $source, string $reference, string $userId): object
    {
        abort_unless(isset(self::SOURCES[$source]) && Schema::hasTable(self::SOURCES[$source][0]), 404);
        $row = $this->query($source, $userId)->where('reference', $reference)->first();
        abort_unless($row, 404);
        return $row;
    }

    public function paymentUrl(object $row): string
    {
        return route(self::SOURCES[$row->source][4], ['reference' => $row->reference]);
    }

    public function displayStatus(object $row): string
    {
        // Local simulation expires by server time; provider status requires explicit verification.
        if ($row->source === 'local' && $row->status === 'pending'
            && \Illuminate\Support\Carbon::parse($row->expires_at)->lte(now())) return 'expired';
        return $row->status;
    }

    public function canContinue(object $row): bool
    {
        if ($this->displayStatus($row) !== 'pending') return false;
        return match ($row->source) {
            'local' => app()->environment(['local', 'testing']),
            'qris' => app(MidtransQrisPayments::class)->enabled(),
            'bank' => app(MidtransBankPayments::class)->enabled(),
            'wallet' => app(MidtransWalletPayments::class)->enabled(),
            default => false,
        };
    }

    public function methodLabel(object $row): string
    {
        return match ($row->method) {
            'qris' => 'QRIS',
            'bank' => 'Transfer Bank / Virtual Account'.($row->provider ? ' · '.strtoupper($row->provider) : ''),
            'wallet' => 'Dompet Digital'.($row->provider ? ' · '.(MidtransWalletPayments::PROVIDERS[$row->provider] ?? strtoupper($row->provider)) : ''),
            default => 'Metode lainnya',
        };
    }

    public function statusLabel(string $status): string
    {
        return SimulatedPayments::STATUSES[$status] ?? 'Status belum dikenal';
    }
}
