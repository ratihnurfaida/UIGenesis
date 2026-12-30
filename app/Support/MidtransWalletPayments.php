<?php
// Mengelola pembayaran dompet digital melalui Midtrans.

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

final class MidtransWalletPayments
{
    public const PROVIDERS = ['gopay' => 'GoPay', 'shopeepay' => 'ShopeePay'];

    // Menyiapkan dependensi yang diperlukan.
    public function __construct(private MidtransCoreApi $api) {}

    public function enabled(): bool
    {
        if (!app()->environment(['local', 'testing']) || !filter_var(config('midtrans.wallet_enabled'), FILTER_VALIDATE_BOOLEAN)) return false;
        try { MidtransSandboxConfig::coreApiBaseUrl(config('midtrans')); } catch (\LogicException) { return false; }
        return is_string(config('midtrans.server_key')) && trim(config('midtrans.server_key')) !== ''
            && is_string(config('midtrans.signature_secret_key')) && trim(config('midtrans.signature_secret_key')) !== ''
            && Schema::hasTable('midtrans_wallet_orders') && Schema::hasColumn('subscriptions', 'midtrans_wallet_reference');
    }

    public function owned(string $reference, string $userId): object
    {
        $order = DB::table('midtrans_wallet_orders')->where('reference', $reference)->where('user_id', $userId)->first();
        abort_unless($order, 404);
        return $order;
    }

    // Membuat data baru setelah validasi.
    public function create(string $userId, array $data): object
    {
        abort_unless($this->enabled() && isset(self::PROVIDERS[$data['provider'] ?? '']), 404);
        [$order, $created] = DB::transaction(function () use ($userId, $data): array {
            $user = DB::table('users')->where('id', $userId)->lockForUpdate()->first();
            if (!$user || !$user->email_verified_at
                || app(SimulatedSubscriptions::class)->current($userId)) throw new ConflictHttpException('Akun belum memenuhi syarat pembayaran.');
            $existing = DB::table('midtrans_wallet_orders')->where('user_id', $userId)->where('request_id', $data['request_id'])->first();
            if ($existing && ($existing->provider !== $data['provider'] || $existing->billing_name !== trim($data['billing_name'])
                || $existing->billing_email !== trim($data['billing_email']))) throw new ConflictHttpException('Pilihan checkout telah berubah.');
            if ($existing) return [$existing, false];
            $pending = DB::table('midtrans_wallet_orders')->where('user_id', $userId)->where('status', 'pending')->first();
            if ($pending) {
                if ($pending->provider !== $data['provider'] || $pending->billing_name !== trim($data['billing_name'])
                    || $pending->billing_email !== trim($data['billing_email'])) throw new ConflictHttpException('Periksa atau batalkan pesanan yang masih menunggu.');
                return [$pending, false];
            }
            foreach (['midtrans_qris_orders', 'midtrans_bank_orders'] as $table) {
                if (Schema::hasTable($table) && DB::table($table)->where('user_id', $userId)->where('status', 'pending')->exists()) {
                    throw new ConflictHttpException('Periksa atau batalkan pesanan yang masih menunggu.');
                }
            }
            $reference = 'MEW-'.strtoupper((string) Str::ulid());
            DB::table('midtrans_wallet_orders')->insert(['reference' => $reference, 'user_id' => $userId,
                'request_id' => $data['request_id'], 'billing_name' => trim($data['billing_name']),
                'billing_email' => trim($data['billing_email']), 'provider' => $data['provider'],
                'amount' => config('plans.pro.price'), 'currency' => 'IDR', 'status' => 'pending',
                'expires_at' => now()->addMinutes(30), 'created_at' => now(), 'updated_at' => now()]);
            return [$this->owned($reference, $userId), true];
        }, 3);
        if (!$created) return $order;
        try {
            $payload = $this->api->chargeWallet($order->reference, $order->provider, $order->billing_name, $order->billing_email);
            $this->validate($order, $payload, true);
            [$qr, $redirect] = $this->api->walletActions($payload, $order->provider);
            DB::table('midtrans_wallet_orders')->where('reference', $order->reference)->update(['qr_url' => $qr,
                'redirect_url' => $redirect,
                'updated_at' => now()]);
        } catch (MidtransChargeRejected) {
            DB::table('midtrans_wallet_orders')->where('reference', $order->reference)->where('status', 'pending')
                ->update(['status' => 'failed', 'resolved_at' => now(), 'updated_at' => now()]);
        } catch (RuntimeException) {
            // Reconcile an ambiguous charge using the same reference.
        }
        return $this->owned($order->reference, $userId);
    }

    private function validate(object $order, array $payload, bool $charge = false): void
    {
        $status = $payload['transaction_status'] ?? '';
        $code = (string) ($payload['status_code'] ?? '');
        $valid = match ($status) {
            'settlement' => $code === '200', 'pending' => in_array($code, ['200', '201'], true),
            'cancel', 'expire' => in_array($code, ['200', '202'], true),
            'deny', 'failure' => in_array($code, ['200', '202', '403', '407'], true), default => false,
        };
        if (!$valid || ($charge && $status !== 'pending') || ($payload['order_id'] ?? null) !== $order->reference
            || ($payload['payment_type'] ?? null) !== $order->provider || !isset(self::PROVIDERS[$order->provider])
            || ($payload['currency'] ?? null) !== 'IDR' || $order->currency !== 'IDR'
            || (int) $order->amount !== config('plans.pro.price')
            || !PlanPolicy::matchesProPrice($payload['gross_amount'] ?? null)) {
            throw new RuntimeException('Data transaksi tidak sesuai.');
        }
    }

    public function refresh(string $reference, string $userId, bool $notification = false): object
    {
        abort_unless($this->enabled(), 404);
        $order = $this->owned($reference, $userId);
        if ($order->status !== 'pending') return $order;
        $payload = $this->api->status($reference, $notification);
        $this->validate($order, $payload);
        DB::transaction(function () use ($reference, $payload): void {
            $locked = DB::table('midtrans_wallet_orders')->where('reference', $reference)->lockForUpdate()->first();
            if (!$locked) throw new RuntimeException('Pesanan tidak ditemukan.');
            $this->validate($locked, $payload);
            if ($locked->status !== 'pending') return;
            $status = match ($payload['transaction_status']) {
                'settlement' => ($payload['fraud_status'] ?? 'accept') === 'accept' ? 'success' : 'pending',
                'deny',
                'failure' => 'failed',
                'expire' => 'expired',
                'cancel' => 'cancelled', default => 'pending',
            };
            if ($status === 'success') $this->activate($locked);
            [$qr, $redirect] = $this->api->walletActions($payload, $locked->provider);
            $values = ['status' => $status, 'updated_at' => now()];
            if ($qr) $values['qr_url'] = $qr;
            if ($redirect) $values['redirect_url'] = $redirect;
            if ($status !== 'pending') $values['resolved_at'] = now();
            DB::table('midtrans_wallet_orders')->where('reference', $reference)->update($values);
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

    private function activate(object $order): void
    {
        app(SimulatedSubscriptions::class)->activateSandboxOrder($order, 'midtrans_wallet_reference');
    }
}
