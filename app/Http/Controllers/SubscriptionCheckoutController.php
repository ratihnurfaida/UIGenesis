<?php
// Menyiapkan proses pembelian paket.

namespace App\Http\Controllers;

use App\Support\SimulatedPayments;
use App\Support\SimulatedSubscriptions;
use App\Support\MidtransQrisPayments;
use App\Support\MidtransBankPayments;
use App\Support\MidtransWalletPayments;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\View\View;

final class SubscriptionCheckoutController
{
    // Menangani permintaan utama.
    public function __invoke(Request $request, SimulatedPayments $payments, SimulatedSubscriptions $subscriptions): View|RedirectResponse
    {
        abort_unless(app()->environment(['local', 'testing']), 404);
        $account = $request->attributes->get('uigUser');
        $active = $subscriptions->current((string) $account->id);
        if ($active) {
            if (!empty($active->midtrans_wallet_reference)) {
                return redirect()->route('subscription.midtrans-wallet.show', ['reference' => $active->midtrans_wallet_reference]);
            }
            if (!empty($active->midtrans_bank_reference)) {
                return redirect()->route('subscription.midtrans-bank.show', ['reference' => $active->midtrans_bank_reference]);
            }
            return redirect()->route($active->midtrans_qris_reference ?? null
                ? 'subscription.midtrans.show' : 'subscription.payment.show',
                ['reference' => $active->midtrans_qris_reference ?? $active->simulated_payment_reference]);
        }
        $reference = (string) $request->query('order', '');
        $midtrans = app(MidtransQrisPayments::class);
        $bank = app(MidtransBankPayments::class);
        $wallet = app(MidtransWalletPayments::class);
        $isWallet = str_starts_with($reference, 'MEW-');
        $isBank = str_starts_with($reference, 'MVA-');
        $isMidtrans = str_starts_with($reference, 'MID-');
        if ($isWallet) {
            abort_unless($wallet->enabled(), 404);
            $order = $wallet->owned($reference, (string) $account->id);
        } elseif ($isBank) {
            abort_unless($bank->enabled(), 404);
            $order = $bank->owned($reference, (string) $account->id);
        } elseif ($isMidtrans) {
            abort_unless($midtrans->enabled(), 404);
            $order = $midtrans->owned($reference, (string) $account->id);
        } else {
            $order = $reference !== '' ? $payments->owned($reference, (string) $account->id) : null;
        }
        $selectedMethod = $isWallet ? 'midtrans_wallet' : ($isBank ? 'midtrans_bank' : ($isMidtrans ? 'midtrans_qris' : ($order->method ?? '')));
        if (in_array($selectedMethod, ['qris', 'bank', 'wallet'], true)) $selectedMethod = '';
        if ($selectedMethod === '' && !$reference && $midtrans->enabled()) $selectedMethod = 'midtrans_qris';
        return view('subscription-checkout', [
            'billingName' => $order->billing_name ?? $account->username ?? '',
            'billingEmail' => $order->billing_email ?? $account->email ?? '',
            'requestId' => $order->request_id ?? (string) Str::uuid(),
            'selectedMethod' => $selectedMethod,
            'selectedProvider' => $isBank ? $order->bank : ($order->provider ?? ''),
            'providers' => $bank->enabled() ? [...SimulatedPayments::PROVIDERS,
            'midtrans_bank' => MidtransBankPayments::BANKS] : SimulatedPayments::PROVIDERS,
            'midtransEnabled' => $midtrans->enabled(),
            'midtransBankEnabled' => $bank->enabled(),
            'midtransBanks' => MidtransBankPayments::BANKS,
            'midtransWalletEnabled' => $wallet->enabled(),
            'midtransWallets' => MidtransWalletPayments::PROVIDERS,
        ]);
    }
}
