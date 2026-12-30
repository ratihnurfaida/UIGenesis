<?php
// Mengelola pembayaran bank dan status Virtual Account.

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

final class MidtransBankPayments
{
    public const BANKS = ['bca' => 'BCA', 'bni' => 'BNI', 'bri' => 'BRI'];

    // Menyiapkan dependensi yang diperlukan.
    public function __construct(private MidtransCoreApi $api) {}

    public function enabled(): bool
    {
        if (!app()->environment(['local', 'testing']) || !filter_var(config('midtrans.bank_enabled'), FILTER_VALIDATE_BOOLEAN)) return false;
        try { MidtransSandboxConfig::coreApiBaseUrl(config('midtrans')); } catch (\LogicException) { return false; }
        return is_string(config('midtrans.server_key')) && trim(config('midtrans.server_key')) !== ''
            && is_string(config('midtrans.signature_secret_key')) && trim(config('midtrans.signature_secret_key')) !== ''
            && Schema::hasTable('midtrans_bank_orders') && Schema::hasColumn('subscriptions', 'midtrans_bank_reference');
    }

    public function owned(string $reference, string $userId): object
    {
        $order = DB::table('midtrans_bank_orders')->where('reference', $reference)->where('user_id', $userId)->first();
        abort_unless($order, 404);
        return $order;
    }

    // Membuat data baru setelah validasi.
    public function create(string $userId, array $data): object
    {
        abort_unless($this->enabled() && isset(self::BANKS[$data['bank'] ?? '']), 404);
        [$order, $created] = DB::transaction(function () use ($userId, $data): array {
            $user = DB::table('users')->where('id', $userId)->lockForUpdate()->first();
            if (!$user || !$user->email_verified_at
                || app(SimulatedSubscriptions::class)->current($userId)) throw new ConflictHttpException('Akun belum memenuhi syarat pembayaran.');
            $existing = DB::table('midtrans_bank_orders')->where('user_id', $userId)->where('request_id', $data['request_id'])->first();
            if ($existing) {
                if ($existing->bank !== $data['bank'] || $existing->billing_name !== trim($data['billing_name'])
                    || $existing->billing_email !== trim($data['billing_email'])) throw new ConflictHttpException('Pilihan checkout telah berubah.');
                return [$existing, false];
            }
            $pending = DB::table('midtrans_bank_orders')->where('user_id', $userId)->where('status', 'pending')->first();
            if ($pending) {
                if ($pending->bank !== $data['bank'] || $pending->billing_name !== trim($data['billing_name'])
                    || $pending->billing_email !== trim($data['billing_email'])) {
                    throw new ConflictHttpException('Periksa atau batalkan pesanan bank yang masih menunggu.');
                }
                return [$pending, false];
            }
            if (Schema::hasTable('midtrans_qris_orders') && DB::table('midtrans_qris_orders')->where('user_id', $userId)->where('status', 'pending')->exists()) {
                throw new ConflictHttpException('Periksa atau batalkan pesanan QRIS yang masih menunggu.');
            }
            if (Schema::hasTable('midtrans_wallet_orders') && DB::table('midtrans_wallet_orders')->where('user_id', $userId)->where('status', 'pending')->exists()) {
                throw new ConflictHttpException('Periksa atau batalkan pesanan dompet digital yang masih menunggu.');
            }
            $reference = 'MVA-'.strtoupper((string) Str::ulid());
            DB::table('midtrans_bank_orders')->insert([
                'reference' => $reference, 'user_id' => $userId, 'request_id' => $data['request_id'],
                'billing_name' => trim($data['billing_name']), 'billing_email' => trim($data['billing_email']),
                'bank' => $data['bank'], 'amount' => config('plans.pro.price'), 'currency' => 'IDR',
                'status' => 'pending',
                'expires_at' => now()->addMinutes(30),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            return [$this->owned($reference, $userId), true];
        }, 3);
        if (!$created) return $order;
        try {
            $payload = $this->api->chargeBank($order->reference, $order->bank, $order->billing_name, $order->billing_email);
            $va = $this->validate($order, $payload, true);
            if ($va !== null) DB::table('midtrans_bank_orders')->where('reference', $order->reference)->update(['va_number' => $va,
                'updated_at' => now()]);
        } catch (MidtransChargeRejected) {
            DB::table('midtrans_bank_orders')->where('reference', $order->reference)->where('status', 'pending')
                ->update(['status' => 'failed', 'resolved_at' => now(), 'updated_at' => now()]);
        } catch (RuntimeException) {
            // A timeout may have reached Midtrans. Reconcile this reference; never issue a second charge.
        }
        return $this->owned($order->reference, $userId);
    }

    public function refresh(string $reference, string $userId, bool $notification = false): object
    {
        abort_unless($this->enabled(), 404);
        $order = $this->owned($reference, $userId);
        if ($order->status !== 'pending') return $order;
        $payload = $this->api->status($reference, $notification);
        $this->validate($order, $payload);
        DB::transaction(function () use ($reference, $payload): void {
            $locked = DB::table('midtrans_bank_orders')->where('reference', $reference)->lockForUpdate()->first();
            if (!$locked) throw new RuntimeException('Pesanan tidak ditemukan.');
            $va = $this->validate($locked, $payload);
            if ($locked->status !== 'pending') return;
            $status = match ($payload['transaction_status']) {
                'settlement' => ($payload['fraud_status'] ?? 'accept') === 'accept' ? 'success' : 'pending',
                'deny',
                'failure' => 'failed',
                'expire' => 'expired',
                'cancel' => 'cancelled', default => 'pending',
            };
            if ($status === 'success') {
                if (!$va && !$locked->va_number) throw new RuntimeException('Bank belum dapat diverifikasi.');
                $this->activate($locked);
            }
            $values = ['status' => $status, 'updated_at' => now()];
            if ($va) $values['va_number'] = $va;
            if ($status !== 'pending') $values['resolved_at'] = now();
            DB::table('midtrans_bank_orders')->where('reference', $reference)->update($values);
        }, 3);
        return $this->owned($reference, $userId);
    }

    // Membatalkan perubahan yang masih dapat dibatalkan.
    public function cancel(string $reference, string $userId): object
    {
        $order = $this->refresh($reference, $userId);
        if ($order->status !== 'pending') return $order;
        $this->api->cancel($reference);
        return $this->refresh($reference, $userId);
    }

    private function validate(object $order, array $payload, bool $charge = false): ?string
    {
        $status = $payload['transaction_status'] ?? '';
        $code = (string) ($payload['status_code'] ?? '');
        $validCode = match ($status) {
            'settlement' => $code === '200', 'expire', 'cancel' => in_array($code, ['200', '202'], true),
            'deny', 'failure' => in_array($code, ['200', '202', '403', '407'], true),
            'pending' => in_array($code, ['200', '201'], true), default => false,
        };
        if (!$validCode || ($charge && $status !== 'pending') || ($payload['order_id'] ?? null) !== $order->reference
            || ($payload['payment_type'] ?? null) !== 'bank_transfer' || ($payload['currency'] ?? null) !== 'IDR'
            || $order->currency !== 'IDR' || (int) $order->amount !== config('plans.pro.price')
            || !PlanPolicy::matchesProPrice($payload['gross_amount'] ?? null)
            || !isset(self::BANKS[$order->bank])) throw new RuntimeException('Data transaksi tidak sesuai.');
        $numbers = $payload['va_numbers'] ?? [];
        if (!is_array($numbers) || count($numbers) > 1) throw new RuntimeException('Data bank tidak sesuai.');
        if (!$numbers) {
            if ($charge || $status === 'settlement') throw new RuntimeException('Nomor virtual account belum tersedia.');
            return null;
        }
        $entry = reset($numbers);
        $va = is_array($entry) ? ($entry['va_number'] ?? null) : null;
        if (!is_array($entry) || ($entry['bank'] ?? null) !== $order->bank || !is_string($va)
            || !preg_match('/^\d{6,32}$/D', $va) || ($order->va_number && $order->va_number !== $va)) {
            throw new RuntimeException('Data bank tidak sesuai.');
        }
        return $va;
    }

    private function activate(object $order): void
    {
        app(SimulatedSubscriptions::class)->activateSandboxOrder($order, 'midtrans_bank_reference');
    }
}
