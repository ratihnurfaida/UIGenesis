<?php
// Mengubah status pembayaran simulasi melalui terminal.

namespace App\Console\Commands;

use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use Illuminate\Console\Command;

final class SimulatePaymentStatus extends Command
{
    protected $signature = 'payment:simulate {reference} {status : success, failed, expired, or cancelled}';
    protected $description = 'Resolve a simulated payment order in a local or testing environment';

    public function handle(SimulatedPayments $payments, SimulatedSubscriptions $subscriptions): int
    {
        if (!app()->environment(['local', 'testing'])) {
            $this->error('Simulasi hanya tersedia di lingkungan lokal atau pengujian.');
            return self::FAILURE;
        }
        $status = (string) $this->argument('status');
        if (!in_array($status, ['success', 'failed', 'expired', 'cancelled'], true)) {
            $this->error('Status simulasi tidak valid.');
            return self::FAILURE;
        }
        try {
            $order = $payments->resolve((string) $this->argument('reference'), $status);
            if ($status === 'success' && $order->status === 'success'
                && !$subscriptions->forOrder($order->reference, $order->user_id)) {
                $this->error('Pesanan lama tidak diaktifkan secara otomatis.');
                return self::FAILURE;
            }
            $this->info('Status pesanan: '.$order->status);
            return $order->status === $status ? self::SUCCESS : self::FAILURE;
        } catch (\Symfony\Component\HttpKernel\Exception\NotFoundHttpException) {
            $this->error('Pesanan tidak ditemukan.');
            return self::FAILURE;
        } catch (\RuntimeException $e) {
            $this->error($e->getMessage());
            return self::FAILURE;
        }
    }
}
