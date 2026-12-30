<?php
// Menangani pembayaran QRIS melalui Midtrans.

namespace App\Http\Controllers;

use App\Support\MidtransQrisPayments;
use App\Support\MidtransBankPayments;
use App\Support\MidtransWalletPayments;
use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use RuntimeException;

final class MidtransPaymentController
{
    public function notification(Request $request, MidtransQrisPayments $payments)
    {
        $reference = $request->input('order_id');
        $code = $request->input('status_code');
        $amount = $request->input('gross_amount');
        $signature = $request->input('signature_key');
        abort_unless(is_string($reference) && preg_match('/^(MID|MVA|MEW)-[A-Z0-9]{26}$/D', $reference, $match), 403);
        [$table, $service] = match ($match[1]) {
            'MID' => ['midtrans_qris_orders', $payments],
            'MVA' => ['midtrans_bank_orders', app(MidtransBankPayments::class)],
            'MEW' => ['midtrans_wallet_orders', app(MidtransWalletPayments::class)],
        };
        $key = config('midtrans.signature_secret_key');
        abort_unless(is_string($code) && preg_match('/^\d{3}$/D', $code)
            && is_string($amount) && preg_match('/^\d{1,12}(?:\.0{1,2})?$/D', $amount)
            && is_string($signature) && preg_match('/^[a-f0-9]{128}$/D', $signature)
            && is_string($key) && $key !== '', 403);
        abort_unless(hash_equals(hash('sha512', $reference.$code.$amount.$key), $signature), 403);
        abort_unless($service->enabled(), 404);
        $order = DB::table($table)->where('reference', $reference)->first();
        abort_unless($order, 404);
        abort_unless((int) $amount === (int) $order->amount && $order->currency === 'IDR'
            && (!$request->has('currency') || $request->input('currency') === 'IDR'), 403);
        try {
            // The authenticated status response is authoritative, including for delayed notifications.
            $service->refresh($reference, (string) $order->user_id, true);
        } catch (\Throwable) {
            return response()->json(['message' => 'Status belum dapat diverifikasi.'], 503);
        }
        return response()->json(['received' => true]);
    }

    // Memvalidasi dan menyimpan data baru.
    public function store(Request $request, MidtransQrisPayments $payments)
    {
        abort_unless($payments->enabled(), 404);
        $data = $request->validate([
            'request_id' => ['required', 'uuid'],
            'billing_name' => ['required', 'string', 'min:2', 'max:120'],
            'billing_email' => ['required', 'email:rfc', 'max:254'],
        ]);
        $order = $payments->create((string) $request->attributes->get('uigUser')->id, $data);
        return redirect()->route('subscription.midtrans.show', ['reference' => $order->reference], 303);
    }

    // Mengambil data yang dipilih pengguna.
    public function show(Request $request, string $reference, MidtransQrisPayments $payments, SimulatedSubscriptions $subscriptions)
    {
        abort_unless($payments->enabled(), 404);
        $userId = (string) $request->attributes->get('uigUser')->id;
        $order = $payments->owned($reference, $userId);
        $subscription = $order->status === 'success'
            ? $subscriptions->summary($this->subscription($reference, $userId)) : null;
        $order->method = 'qris';
        $order->provider = null;
        $order->duration_days = config('plans.pro.duration_days');
        return response()->view('subscription-payment', [
            'order' => $order,
            'methods' => SimulatedPayments::METHODS,
            'providers' => SimulatedPayments::PROVIDERS,
            'statuses' => SimulatedPayments::STATUSES, 'subscription' => $subscription,
            'hasActiveSubscription' => $subscriptions->current($userId) !== null, 'isMidtrans' => true,
        ])->header('Cache-Control', 'private, no-store');
    }

    public function status(Request $request, string $reference, MidtransQrisPayments $payments, SimulatedSubscriptions $subscriptions)
    {
        abort_unless($payments->enabled(), 404);
        $userId = (string) $request->attributes->get('uigUser')->id;
        try {
            $order = $payments->refresh($reference, $userId);
        } catch (RuntimeException) {
            return $request->expectsJson()
                ? response()->json(['message' => 'Status belum dapat diverifikasi. Coba kembali.'], 503)
                : redirect()->route('subscription.midtrans.show', $reference)->with('paymentError', 'Status belum dapat diverifikasi. Coba kembali.');
        }
        $url = route('subscription.midtrans.show', ['reference' => $reference]);
        return $request->expectsJson()
            ? response()->json(['status' => $order->status, 'url' => $url,
                'subscription' => $order->status === 'success' ? $subscriptions->summary($this->subscription($reference, $userId)) : null])
                ->header('Cache-Control', 'private, no-store')
            : redirect()->to($url);
    }

    // Membatalkan perubahan yang masih dapat dibatalkan.
    public function cancel(Request $request, string $reference, MidtransQrisPayments $payments)
    {
        abort_unless($payments->enabled(), 404);
        try {
            $payments->cancel($reference, (string) $request->attributes->get('uigUser')->id);
        } catch (RuntimeException) {
            return redirect()->route('subscription.midtrans.show', $reference)
                ->with('paymentError', 'Pembatalan belum dapat dikonfirmasi. Periksa status pembayaran.');
        }
        return redirect()->route('subscription.midtrans.show', $reference, 303);
    }

    private function subscription(string $reference, string $userId): ?object
    {
        return \Illuminate\Support\Facades\DB::table('subscriptions')
            ->where('midtrans_qris_reference', $reference)->where('user_id', $userId)->first();
    }
}
