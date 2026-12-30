<?php
// Mengelola pembayaran QRIS melalui Midtrans.

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

final class MidtransQrisPayments
{
    // Menyiapkan dependensi yang diperlukan.
    public function __construct(private MidtransCoreApi $api) {}

    public function enabled(): bool
    {
        if (!app()->environment(['local', 'testing'])
            || !filter_var(config('midtrans.qris_enabled'), FILTER_VALIDATE_BOOLEAN)) return false;
        try {
            MidtransSandboxConfig::coreApiBaseUrl(config('midtrans'));
        } catch (\LogicException) {
            return false;
        }
        return is_string(config('midtrans.server_key')) && trim(config('midtrans.server_key')) !== ''
            && is_string(config('midtrans.signature_secret_key')) && trim(config('midtrans.signature_secret_key')) !== ''
            && Schema::hasTable('midtrans_qris_orders')
            && Schema::hasColumn('subscriptions', 'midtrans_qris_reference');
    }

    public function owned(string $reference, string $userId): object
    {
        $order = DB::table('midtrans_qris_orders')->where('reference', $reference)->where('user_id', $userId)->first();
        abort_unless($order, 404);
        return $order;
    }

    // Membuat data baru setelah validasi.
    public function create(string $userId, array $data): object
    {
        abort_unless($this->enabled(), 404);
        // Validate the sandbox configuration before reserving an order.
        MidtransSandboxConfig::coreApiBaseUrl(config('midtrans'));
        if (!is_string(config('midtrans.server_key')) || trim(config('midtrans.server_key')) === '') {
            throw new RuntimeException('Konfigurasi Midtrans Sandbox belum tersedia.');
        }
        [$order, $created] = DB::transaction(function () use ($userId, $data): array {
            $user = DB::table('users')->where('id', $userId)->lockForUpdate()->first();
            abort_unless($user, 404);
            if (!$user->email_verified_at) {
                throw new ConflictHttpException('Akun belum memenuhi syarat pembayaran.');
            }
            $active = app(SimulatedSubscriptions::class)->current($userId);
            if ($active) throw new ConflictHttpException('Langganan masih aktif.');
            $existing = DB::table('midtrans_qris_orders')->where('user_id', $userId)
                ->where('request_id', $data['request_id'])->first();
            if ($existing) {
                if ($existing->billing_name !== trim($data['billing_name']) || $existing->billing_email !== trim($data['billing_email'])) {
                    throw new ConflictHttpException('Pilihan checkout telah berubah.');
                }
                return [$existing, false];
            }
            $pending = DB::table('midtrans_qris_orders')->where('user_id', $userId)
                ->where('status', 'pending')->first();
            if ($pending) return [$pending, false];
            if (Schema::hasTable('midtrans_bank_orders') && DB::table('midtrans_bank_orders')->where('user_id', $userId)->where('status', 'pending')->exists()) {
                throw new ConflictHttpException('Periksa atau batalkan pesanan bank yang masih menunggu.');
            }
            if (Schema::hasTable('midtrans_wallet_orders') && DB::table('midtrans_wallet_orders')->where('user_id', $userId)->where('status', 'pending')->exists()) {
                throw new ConflictHttpException('Periksa atau batalkan pesanan dompet digital yang masih menunggu.');
            }
            $reference = 'MID-'.strtoupper((string) Str::ulid());
            DB::table('midtrans_qris_orders')->insert([
                'reference' => $reference, 'user_id' => $userId, 'request_id' => $data['request_id'],
                'billing_name' => trim($data['billing_name']), 'billing_email' => trim($data['billing_email']),
                'amount' => config('plans.pro.price'), 'currency' => 'IDR', 'status' => 'pending',
                'expires_at' => now()->addMinutes(30), 'created_at' => now(), 'updated_at' => now(),
            ]);
            return [$this->owned($reference, $userId), true];
        }, 3);
        if (!$created) return $order;

        // A timeout is ambiguous. Keep the same order ID and reconcile via Get Status.
        try {
            $payload = $this->api->charge($order->reference, $order->billing_name, $order->billing_email);
            $this->validatePayload($order, $payload);
            $qr = $this->api->qrUrl($payload);
            if ($qr) DB::table('midtrans_qris_orders')->where('reference', $order->reference)->update(['qr_url' => $qr,
                'updated_at' => now()]);
            // Activation is reserved for an authenticated Get Status response.
        } catch (RuntimeException) {
            // Do not create another charge when the provider may have received it.
        }
        return $this->owned($order->reference, $userId);
    }

    public function refresh(string $reference, string $userId, bool $notification = false): object
    {
        abort_unless($this->enabled(), 404);
        $order = $this->owned($reference, $userId);
        if ($order->status !== 'pending') return $order;
        $payload = $this->api->status($reference, $notification);
        $this->validatePayload($order, $payload);
        $this->applyStatus($reference, $payload);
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

    // Memvalidasi data sebelum diproses.
    private function validatePayload(object $order, array $payload): void
    {
        $amount = (string) ($payload['gross_amount'] ?? '');
        $code = (string) ($payload['status_code'] ?? '');
        $status = $payload['transaction_status'] ?? '';
        $validCode = match ($status) {
            'settlement' => $code === '200',
            'expire', 'cancel' => in_array($code, ['200', '202'], true),
            'deny', 'failure' => in_array($code, ['200', '202', '403', '407'], true),
            'pending' => in_array($code, ['200', '201'], true),
            default => false,
        };
        if (!$validCode
            || ($payload['order_id'] ?? null) !== $order->reference
            || ($payload['currency'] ?? null) !== 'IDR' || $order->currency !== 'IDR'
            || ($payload['payment_type'] ?? null) !== 'qris'
            || !PlanPolicy::matchesProPrice($amount)
            || (int) $order->amount !== config('plans.pro.price')) {
            throw new RuntimeException('Data transaksi tidak sesuai.');
        }
    }

    private function applyStatus(string $reference, array $payload): void
    {
        DB::transaction(function () use ($reference, $payload): void {
            $order = DB::table('midtrans_qris_orders')->where('reference', $reference)->lockForUpdate()->first();
            if (!$order) throw new RuntimeException('Pesanan tidak ditemukan.');
            $this->validatePayload($order, $payload);
            if ($order->status !== 'pending') return;
            $status = match ($payload['transaction_status'] ?? '') {
                'settlement' => ($payload['fraud_status'] ?? 'accept') === 'accept' ? 'success' : 'pending',
                'deny', 'failure' => 'failed',
                'expire' => 'expired',
                'cancel' => 'cancelled',
                default => 'pending',
            };
            if ($status === 'success') $this->activate($order);
            $qr = $this->api->qrUrl($payload);
            $values = ['status' => $status, 'updated_at' => now()];
            if ($qr) $values['qr_url'] = $qr;
            if ($status !== 'pending') $values['resolved_at'] = now();
            DB::table('midtrans_qris_orders')->where('reference', $reference)->update($values);
        }, 3);
    }

    private function activate(object $order): void
    {
        app(SimulatedSubscriptions::class)->activateSandboxOrder($order, 'midtrans_qris_reference');
    }
}
