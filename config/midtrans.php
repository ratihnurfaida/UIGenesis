<?php
// Mengatur koneksi pembayaran Midtrans.

return [
    'server_key' => env('MIDTRANS_SERVER_KEY'),
    'signature_secret_key' => env('MIDTRANS_SIGNATURE_SECRET_KEY'),
    'is_production' => env('MIDTRANS_IS_PRODUCTION', false),
    'core_api_base_url' => 'https://api.sandbox.midtrans.com',
    'qris_enabled' => env('MIDTRANS_QRIS_ENABLED', false),
    'ca_bundle' => env('MIDTRANS_CA_BUNDLE'),
    'bank_enabled' => env('MIDTRANS_BANK_ENABLED', false),
    'wallet_enabled' => env('MIDTRANS_WALLET_ENABLED', false),
];
