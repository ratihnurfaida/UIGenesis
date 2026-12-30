<?php
// Menangani pembayaran simulasi lokal.

namespace App\Http\Controllers;

use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class SimulatedPaymentController
{
    private function sandbox(): void
    {
        abort_unless(app()->environment(['local', 'testing']), 404);
    }

    // Memvalidasi dan menyimpan data baru.
    public function store(Request $request, SimulatedPayments $payments)
    {
        $this->sandbox();
        if ($request->input('payment_method') === 'midtrans_qris') {
            return app(MidtransPaymentController::class)->store($request, app(\App\Support\MidtransQrisPayments::class));
        }
        if ($request->input('payment_method') === 'midtrans_bank') {
            return app(MidtransBankPaymentController::class)->store($request, app(\App\Support\MidtransBankPayments::class));
        }
        if ($request->input('payment_method') === 'midtrans_wallet') {
            return app(MidtransWalletPaymentController::class)->store($request, app(\App\Support\MidtransWalletPayments::class));
        }
        // Local simulations remain available to automated tests and their service methods.
        abort_unless(app()->environment('testing'), 404);
        $method = $request->input('payment_method');
        $method = is_string($method) ? $method : '';
        $data = $request->validate([
            'request_id' => ['required', 'uuid'],
            'billing_name' => ['required', 'string', 'min:2', 'max:120'],
            'billing_email' => ['required', 'email:rfc', 'max:254'],
            'payment_method' => ['required', Rule::in(array_keys(SimulatedPayments::METHODS))],
            'provider' => ['nullable', 'required_if:payment_method,bank,wallet', 'string',
                Rule::in(array_keys(SimulatedPayments::PROVIDERS[$method] ?? []))],
        ]);
        if ($data['payment_method'] === 'qris') $data['provider'] = null;
        $order = $payments->create((string) $request->attributes->get('uigUser')->id, $data);
        return redirect()->route('subscription.payment.show', ['reference' => $order->reference], 303);
    }

    // Mengambil data yang dipilih pengguna.
    public function show(Request $request, string $reference, SimulatedPayments $payments, SimulatedSubscriptions $subscriptions)
    {
        $this->sandbox();
        $userId = (string) $request->attributes->get('uigUser')->id;
        $order = $payments->owned($reference, $userId);
        $subscription = $order->status === 'success'
            ? $subscriptions->summary($subscriptions->forOrder($reference, $userId)) : null;
        $hasActiveSubscription = $subscriptions->current($userId) !== null;
        return response()->view('subscription-payment', ['order' => $order,
            'methods' => SimulatedPayments::METHODS,
            'providers' => SimulatedPayments::PROVIDERS,
            'statuses' => SimulatedPayments::STATUSES,
            'subscription' => $subscription,
            'hasActiveSubscription' => $hasActiveSubscription])
            ->header('Cache-Control', 'private, no-store');
    }

    public function status(Request $request, string $reference, SimulatedPayments $payments, SimulatedSubscriptions $subscriptions)
    {
        $this->sandbox();
        $userId = (string) $request->attributes->get('uigUser')->id;
        $order = $payments->owned($reference, $userId);
        $subscription = $order->status === 'success'
            ? $subscriptions->summary($subscriptions->forOrder($reference, $userId)) : null;
        if (!$request->expectsJson()) return redirect()->route('subscription.payment.show', ['reference' => $reference]);
        return response()->json(['status' => $order->status, 'subscription' => $subscription,
            'url' => route('subscription.payment.show', ['reference' => $reference])])
            ->header('Cache-Control', 'private, no-store');
    }

    // Membatalkan perubahan yang masih dapat dibatalkan.
    public function cancel(Request $request, string $reference, SimulatedPayments $payments)
    {
        $this->sandbox();
        $payments->resolve($reference, 'cancelled', (string) $request->attributes->get('uigUser')->id);
        return redirect()->route('subscription.payment.show', ['reference' => $reference], 303);
    }
}

