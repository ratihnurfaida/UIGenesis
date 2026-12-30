<?php
// Mengelola langganan dari pembayaran simulasi.

namespace App\Support;

use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

final class SimulatedSubscriptions
{
    private const REFERENCES = [
        'simulated_payment_reference' => ['simulated_payment_orders', 'local'],
        'midtrans_qris_reference' => ['midtrans_qris_orders', 'sandbox'],
        'midtrans_bank_reference' => ['midtrans_bank_orders', 'sandbox'],
        'midtrans_wallet_reference' => ['midtrans_wallet_orders', 'sandbox'],
    ];

    public function enabled(): bool
    {
        return app()->environment(['local', 'testing'])
            && Schema::hasColumn('subscriptions', 'simulated_payment_reference');
    }

    // Called only inside the locked payment-resolution transaction.
    public function activate(object $order, CarbonInterface $verifiedAt): void
    {
        if (!$this->enabled() || DB::transactionLevel() < 1 || $order->status !== 'pending'
            || $order->plan_code !== 'pro' || (int) $order->amount !== config('plans.pro.price')
            || (int) $order->duration_days !== config('plans.pro.duration_days')
            || $verifiedAt->gte(\Illuminate\Support\Carbon::parse($order->expires_at))) {
            throw new RuntimeException('Aktivasi simulasi tidak tersedia untuk pesanan ini.');
        }
        $user = DB::table('users')->where('id', $order->user_id)->lockForUpdate()->first();
        if (!$user || !$user->email_verified_at) {
            throw new RuntimeException('Aktivasi simulasi memerlukan akun terverifikasi.');
        }
        if ($this->current($order->user_id)) {
            throw new RuntimeException('Langganan simulasi masih aktif.');
        }
        $plan = DB::table('plans')->where('code', 'pro')->where('is_active', true)->first();
        if (!$plan || (float) $plan->price !== (float) config('plans.pro.price')) {
            throw new RuntimeException('Paket Pro belum disiapkan atau harganya tidak sesuai.');
        }
        $existing = DB::table('subscriptions')->where('user_id', $order->user_id)
            ->whereNotNull('simulated_payment_reference')->where('status', 'active')
            ->where('ends_at', '>', $verifiedAt)->exists();
        if ($existing) throw new RuntimeException('Langganan simulasi masih aktif.');
        if (DB::table('subscriptions')->where('simulated_payment_reference', $order->reference)->exists()) {
            throw new RuntimeException('Pesanan ini sudah digunakan untuk langganan.');
        }

        DB::table('subscriptions')->insert([
            'id' => ReadableCode::nextId('subscriptions'), 'user_id' => $order->user_id,
            'plan_id' => $plan->id, 'simulated_payment_reference' => $order->reference,
            'status' => 'active', 'starts_at' => $verifiedAt,
            'ends_at' => $verifiedAt->copy()->addDays(config('plans.pro.duration_days')),
            'created_at' => $verifiedAt, 'updated_at' => $verifiedAt,
        ]);
        // Entitlement is derived from the active subscription; preserve the free counter.
    }

    // Called only after the provider response has been validated under the order lock.
    public function activateSandboxOrder(object $order, string $referenceColumn): void
    {
        if (!$this->enabled() || DB::transactionLevel() < 1 || !isset(self::REFERENCES[$referenceColumn])
            || self::REFERENCES[$referenceColumn][1] !== 'sandbox') throw new RuntimeException('Aktivasi Sandbox tidak tersedia.');
        MidtransSandboxConfig::coreApiBaseUrl(config('midtrans'));
        $at = now();
        [$table] = self::REFERENCES[$referenceColumn];
        $stored = DB::table($table)->where('reference', $order->reference)->where('user_id', $order->user_id)->first();
        if (!$stored || $stored->status !== 'pending' || $stored->currency !== 'IDR'
            || (int) $stored->amount !== config('plans.pro.price')
            || !$stored->expires_at || $at->gte(\Illuminate\Support\Carbon::parse($stored->expires_at))) {
            throw new RuntimeException('Pesanan tidak dapat diaktifkan. Periksa status pembayaran.');
        }
        $user = DB::table('users')->where('id', $stored->user_id)->lockForUpdate()->first();
        if (!$user || !$user->email_verified_at || $this->current($stored->user_id)
            || DB::table('subscriptions')->where($referenceColumn, $stored->reference)->exists()) {
            throw new RuntimeException('Akun atau pesanan sudah memiliki langganan.');
        }
        $plan = DB::table('plans')->where('code', 'pro')->where('is_active', true)->first();
        if (!$plan || (float) $plan->price !== (float) config('plans.pro.price')) {
            throw new RuntimeException('Referensi paket Pro belum sesuai.');
        }
        DB::table('subscriptions')->insert([
            'id' => ReadableCode::nextId('subscriptions'), 'user_id' => $stored->user_id,
            'plan_id' => $plan->id, $referenceColumn => $stored->reference, 'status' => 'active',
            'starts_at' => $at, 'ends_at' => $at->copy()->addDays(config('plans.pro.duration_days')),
            'created_at' => $at, 'updated_at' => $at,
        ]);
        // Sandbox activation never changes the free counter.
    }

    public function source(object $subscription): ?string
    {
        foreach (self::REFERENCES as $column => [, $source]) {
            if (!empty($subscription->{$column})) return $source;
        }
        return null;
    }

    public function effectiveStatus(object $subscription, ?CarbonInterface $at = null): string
    {
        $at ??= now();
        if ($subscription->status === 'active' && $subscription->ends_at
            && \Illuminate\Support\Carbon::parse($subscription->ends_at)->lte($at)) return 'expired';
        return $subscription->status;
    }

    public function isActive(object $subscription, ?CarbonInterface $at = null): bool
    {
        $at ??= now();
        return $this->effectiveStatus($subscription, $at) === 'active' && $subscription->starts_at && $subscription->ends_at
            && \Illuminate\Support\Carbon::parse($subscription->starts_at)->lte($at)
            && \Illuminate\Support\Carbon::parse($subscription->ends_at)->gt($at);
    }

    public function forOrder(string $reference, string $userId): ?object
    {
        if (!$this->enabled()) return null;
        $query = DB::table('subscriptions')->where('simulated_payment_reference', $reference)->where('user_id', $userId);
        return $query->first();
    }

    // Mengambil keadaan yang berlaku saat ini.
    public function current(string $userId): ?object
    {
        if (!$this->enabled()) return null;
        $hasMidtrans = Schema::hasColumn('subscriptions', 'midtrans_qris_reference');
        $hasBank = Schema::hasColumn('subscriptions', 'midtrans_bank_reference');
        $hasWallet = Schema::hasColumn('subscriptions', 'midtrans_wallet_reference');
        $query = DB::table('subscriptions')->where('user_id', $userId)->where(function ($query) use ($hasMidtrans, $hasBank, $hasWallet) {
            $query->whereNotNull('simulated_payment_reference');
            if ($hasMidtrans) $query->orWhereNotNull('midtrans_qris_reference');
            if ($hasBank) $query->orWhereNotNull('midtrans_bank_reference');
            if ($hasWallet) $query->orWhereNotNull('midtrans_wallet_reference');
        });
        return $query
            ->whereIn('plan_id', DB::table('plans')->where('code', 'pro')->where('price', config('plans.pro.price'))->select('id'))
            ->where('status', 'active')->where('starts_at', '<=', now())->where('ends_at', '>', now())
            ->orderByDesc('ends_at')->first();
    }

    public function latestExpired(string $userId): ?object
    {
        if (!$this->enabled()) return null;
        return DB::table('subscriptions')->where('user_id', $userId)
            ->where(function ($q) {
                $q->whereNotNull('simulated_payment_reference');
                foreach (array_keys(self::REFERENCES) as $column) {
                    if ($column !== 'simulated_payment_reference' && Schema::hasColumn('subscriptions', $column)) $q->orWhereNotNull($column);
                }
            })->where(function ($q) {
                $q->where('status', 'expired')->orWhere(function ($q) {
                    $q->where('status', 'active')->where('ends_at', '<=', now());
                });
            })->orderByDesc('ends_at')->first();
    }

    public function summary(?object $subscription): ?array
    {
        if (!$subscription) return null;
        $end = \Illuminate\Support\Carbon::parse($subscription->ends_at);
        return ['status' => $this->effectiveStatus($subscription), 'source' => $this->source($subscription),
            'starts_at' => $subscription->starts_at, 'ends_at' => $subscription->ends_at,
            'remaining_days' => max(0, (int) ceil(($end->getTimestamp() - now()->getTimestamp()) / 86400))];
    }

    public function paymentUrl(object $subscription): string
    {
        foreach ([
            'midtrans_wallet_reference' => 'subscription.midtrans-wallet.show',
            'midtrans_bank_reference' => 'subscription.midtrans-bank.show',
            'midtrans_qris_reference' => 'subscription.midtrans.show',
            'simulated_payment_reference' => 'subscription.payment.show',
        ] as $column => $route) {
            if (!empty($subscription->{$column})) return route($route, ['reference' => $subscription->{$column}]);
        }
        return route('subscription.checkout.pro');
    }
}
