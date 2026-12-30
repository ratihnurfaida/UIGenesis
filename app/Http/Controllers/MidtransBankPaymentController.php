<?php
// Menangani pembayaran Virtual Account melalui Midtrans.

namespace App\Http\Controllers;

use App\Support\MidtransBankPayments;
use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use RuntimeException;

final class MidtransBankPaymentController
{
    // Memvalidasi dan menyimpan data baru.
    public function store(Request $request, MidtransBankPayments $payments)
    {
        abort_unless($payments->enabled(), 404);
        $data = $request->validate([
            'request_id' => ['required', 'uuid'], 'billing_name' => ['required', 'string', 'min:2', 'max:120'],
            'billing_email' => ['required', 'email:rfc', 'max:254'],
            'provider' => ['required', Rule::in(array_keys(MidtransBankPayments::BANKS))],
        ]);
        $data['bank'] = $data['provider'];
        $order = $payments->create((string) $request->attributes->get('uigUser')->id, $data);
        return redirect()->route('subscription.midtrans-bank.show', ['reference' => $order->reference], 303);
    }

    // Mengambil data yang dipilih pengguna.
    public function show(Request $request, string $reference, MidtransBankPayments $payments, SimulatedSubscriptions $subscriptions)
    {
        abort_unless($payments->enabled(), 404);
        $user = (string) $request->attributes->get('uigUser')->id;
        $order = $payments->owned($reference, $user);
        $subscription = $order->status === 'success' ? $subscriptions->summary(DB::table('subscriptions')
            ->where('midtrans_bank_reference', $reference)->where('user_id', $user)->first()) : null;
        $order->method = 'bank';
        $order->provider = $order->bank;
        $order->duration_days = config('plans.pro.duration_days');
        return response()->view('subscription-payment', ['order' => $order,
            'methods' => SimulatedPayments::METHODS,
            'providers' => SimulatedPayments::PROVIDERS, 'statuses' => SimulatedPayments::STATUSES,
            'subscription' => $subscription, 'hasActiveSubscription' => $subscriptions->current($user) !== null,
            'isMidtrans' => true, 'isMidtransBank' => true])->header('Cache-Control', 'private, no-store');
    }

    public function status(Request $request, string $reference, MidtransBankPayments $payments)
    {
        abort_unless($payments->enabled(), 404);
        $user = (string) $request->attributes->get('uigUser')->id;
        $payments->owned($reference, $user);
        try {
            $order = $payments->refresh($reference, $user);
        } catch (RuntimeException) {
            return $request->expectsJson() ? response()->json(['message' => 'Status belum dapat diverifikasi.'], 503)
                : redirect()->route('subscription.midtrans-bank.show', $reference)->with('paymentError', 'Status belum dapat diverifikasi. Coba kembali.');
        }
        $url = route('subscription.midtrans-bank.show', $reference);
        return $request->expectsJson() ? response()->json(['status' => $order->status,
            'url' => $url])->header('Cache-Control', 'private, no-store')
            : redirect()->to($url);
    }

    // Membatalkan perubahan yang masih dapat dibatalkan.
    public function cancel(Request $request, string $reference, MidtransBankPayments $payments)
    {
        abort_unless($payments->enabled(), 404);
        $user = (string) $request->attributes->get('uigUser')->id;
        $payments->owned($reference, $user);
        try { $payments->cancel($reference, $user); }
        catch (RuntimeException) {
            return redirect()->route('subscription.midtrans-bank.show', $reference)
                ->with('paymentError', 'Pembatalan belum dapat dikonfirmasi. Periksa status pembayaran.');
        }
        return redirect()->route('subscription.midtrans-bank.show', $reference, 303);
    }
}
