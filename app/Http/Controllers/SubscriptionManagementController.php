<?php
// Menampilkan dan mengelola langganan pengguna.

namespace App\Http\Controllers;

use App\Support\SubscriptionHistory;
use Illuminate\Http\Request;

final class SubscriptionManagementController
{
    /** Read local state only. Provider verification is handled by the webhook or manual check. */
    public function localStatus(Request $request, string $source, string $reference, SubscriptionHistory $history)
    {
        $account = $request->attributes->get('uigUser');
        $payment = $history->find($source, $reference, (string) $account->id);
        return response()->json(['status' => $history->displayStatus($payment)])
            ->header('Cache-Control', 'private, no-store');
    }

    // Menyiapkan daftar data untuk ditampilkan.
    public function index(Request $request, SubscriptionHistory $history)
    {
        $account = $request->attributes->get('uigUser');
        return response()->view('subscription-management', [
            'subscription' => $history->subscription($account),
            'payments' => $history->history((string) $account->id), 'history' => $history,
        ])->header('Cache-Control', 'private, no-store');
    }

    public function detail(Request $request, string $source, string $reference, SubscriptionHistory $history)
    {
        $account = $request->attributes->get('uigUser');
        $payment = $history->find($source, $reference, (string) $account->id);
        return response()->view('subscription-payment-detail', compact('payment', 'history'))
            ->header('Cache-Control', 'private, no-store');
    }
}
