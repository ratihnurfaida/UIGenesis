<?php
// Mengelola transaksi pembayaran simulasi.

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

final class SimulatedPayments
{
    public const METHODS = ['qris' => 'QRIS',
        'bank' => 'Transfer bank / virtual account',
        'wallet' => 'Dompet digital'];
    public const PROVIDERS = [
        'bank' => ['bca' => 'BCA', 'bni' => 'BNI', 'bri' => 'BRI', 'mandiri' => 'Mandiri'],
        'wallet' => ['gopay' => 'GoPay', 'ovo' => 'OVO', 'dana' => 'DANA', 'shopeepay' => 'ShopeePay'],
    ];
    public const STATUSES = ['pending' => 'Menunggu pembayaran', 'success' => 'Pembayaran berhasil',
        'failed' => 'Pembayaran gagal',
        'expired' => 'Pembayaran kedaluwarsa',
        'cancelled' => 'Pembayaran dibatalkan'];

    // Membuat data baru setelah validasi.
    public function create(string $userId, array $data): object
    {
        return DB::transaction(function () use ($userId, $data): object {
            // Serialize checkout creation with activation for this account.
            $user = DB::table('users')->where('id', $userId)->lockForUpdate()->first();
            abort_unless($user, 404);
            $subscription = app(SimulatedSubscriptions::class)->current($userId);
            if ($subscription) {
                if (empty($subscription->simulated_payment_reference)) {
                    throw new ConflictHttpException('Langganan masih aktif.');
                }
                return $this->owned($subscription->simulated_payment_reference, $userId);
            }
            return $this->insertOrder($userId, $data);
        }, 3);
    }

    private function insertOrder(string $userId, array $data): object
    {
        $provider = $data['provider'] ?? null;
        $values = ['plan_code' => 'pro',
            'amount' => config('plans.pro.price'),
            'duration_days' => config('plans.pro.duration_days'),
            'billing_name' => trim($data['billing_name']), 'billing_email' => trim($data['billing_email']),
            'method' => $data['payment_method'], 'provider' => $provider];
        $reference = 'SIM-'.strtoupper((string) Str::ulid());
        // MySQL's unique key makes concurrent submissions with the same request ID safe.
        DB::table('simulated_payment_orders')->insertOrIgnore([
            'reference' => $reference, 'user_id' => $userId, 'request_id' => $data['request_id'],
            ...$values, 'status' => 'pending', 'expires_at' => now()->addMinutes(30),
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $order = DB::table('simulated_payment_orders')->where('user_id', $userId)
            ->where('request_id', $data['request_id'])->first();
        if (!$order) throw new ConflictHttpException('Pesanan belum dapat dibuat. Silakan ulangi checkout.');
        foreach ($values as $key => $value) {
            if ((string) ($order->$key ?? '') !== (string) ($value ?? '')) {
                throw new ConflictHttpException('Pilihan checkout telah berubah. Mulai checkout baru.');
            }
        }
        return $this->expire($order);
    }

    public function owned(string $reference, string $userId): object
    {
        $order = DB::table('simulated_payment_orders')->where('reference', $reference)->where('user_id', $userId)->first();
        abort_unless($order, 404);
        return $this->expire($order);
    }

    public function expire(object $order): object
    {
        if ($order->status === 'pending') {
            DB::table('simulated_payment_orders')->where('reference', $order->reference)
                ->where('status', 'pending')->where('expires_at', '<=', now())
                ->update(['status' => 'expired', 'resolved_at' => now(), 'updated_at' => now()]);
        }
        return DB::table('simulated_payment_orders')->where('reference', $order->reference)->first();
    }

    public function resolve(string $reference, string $status, ?string $userId = null): object
    {
        abort_unless(in_array($status, ['success', 'failed', 'expired', 'cancelled'], true), 422);
        if ($status === 'success') {
            abort_unless($userId === null && app()->environment(['local', 'testing']), 403);
        }
        return DB::transaction(function () use ($reference, $status, $userId): object {
            $query = DB::table('simulated_payment_orders')->where('reference', $reference);
            if ($userId !== null) $query->where('user_id', $userId);
            $order = $query->lockForUpdate()->first();
            abort_unless($order, 404);
            $verifiedAt = now();
            if ($order->status !== 'pending') return $order;
            $next = $verifiedAt->gte(\Illuminate\Support\Carbon::parse($order->expires_at)) ? 'expired' : $status;
            if ($next === 'success') {
                app(SimulatedSubscriptions::class)->activate($order, $verifiedAt);
            }
            DB::table('simulated_payment_orders')->where('reference', $reference)->update([
                'status' => $next, 'resolved_at' => $verifiedAt, 'updated_at' => $verifiedAt,
            ]);
            return DB::table('simulated_payment_orders')->where('reference', $reference)->first();
        }, 3);
    }
}
