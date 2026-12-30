<?php
// Mengirim dan memeriksa permintaan ke Midtrans.

namespace App\Support;

use Illuminate\Support\Facades\Http;
use RuntimeException;

final class MidtransCoreApi
{
    private function request(bool $notification = false)
    {
        $settings = config('midtrans');
        $base = MidtransSandboxConfig::coreApiBaseUrl($settings);
        $key = $settings['server_key'] ?? null;
        if (!is_string($key) || trim($key) === '') {
            throw new RuntimeException('Konfigurasi Midtrans Sandbox belum tersedia.');
        }

        $request = Http::baseUrl($base)->withBasicAuth($key, '')
            ->acceptJson()->asJson()->withoutRedirecting()->connectTimeout($notification ? 2 : 5)->timeout($notification ? 4 : 15);
        $ca = $settings['ca_bundle'] ?? null;
        if ($ca !== null && $ca !== '') {
            if (!is_string($ca) || !is_file($ca) || !is_readable($ca)) {
                throw new RuntimeException('Berkas sertifikat Midtrans tidak tersedia.');
            }
            $request = $request->withOptions(['verify' => $ca]);
        }
        return $request;
    }

    public function charge(string $reference, string $name, string $email): array
    {
        return $this->send('post', '/v2/charge', [
            'payment_type' => 'qris',
            'qris' => ['acquirer' => 'gopay'],
            'transaction_details' => ['order_id' => $this->reference($reference),
                'gross_amount' => config('plans.pro.price')],
            'custom_expiry' => ['expiry_duration' => 30, 'unit' => 'minute'],
            'customer_details' => ['first_name' => $name, 'email' => $email],
        ]);
    }

    public function status(string $reference, bool $notification = false): array
    {
        $path = '/v2/'.$this->reference($reference).'/status';
        // Let Midtrans retry a notification if verification times out.
        if ($notification) return $this->send('get', $path, notification: true);
        for ($attempt = 0; ; $attempt++) {
            try { return $this->send('get', $path); }
            catch (RuntimeException $e) {
                if ($attempt >= 2) throw $e;
                usleep(250000 * ($attempt + 1));
            }
        }
    }

    public function chargeBank(string $reference, string $bank, string $name, string $email): array
    {
        if (!in_array($bank, ['bca', 'bni', 'bri'], true) || !str_starts_with($reference, 'MVA-')) {
            throw new RuntimeException('Bank atau referensi tidak valid.');
        }
        return $this->send('post', '/v2/charge', [
            'payment_type' => 'bank_transfer', 'bank_transfer' => ['bank' => $bank],
            'transaction_details' => ['order_id' => $this->reference($reference),
            'gross_amount' => config('plans.pro.price')],
            'custom_expiry' => ['expiry_duration' => 30, 'unit' => 'minute'],
            'customer_details' => ['first_name' => $name, 'email' => $email],
        ], true);
    }

    // Membatalkan perubahan yang masih dapat dibatalkan.
    public function cancel(string $reference): array
    {
        return $this->send('post', '/v2/'.$this->reference($reference).'/cancel');
    }

    public function chargeWallet(string $reference, string $provider, string $name, string $email): array
    {
        if (!in_array($provider, ['gopay', 'shopeepay'], true) || !str_starts_with($reference, 'MEW-')) {
            throw new RuntimeException('Dompet atau referensi tidak valid.');
        }
        $body = [
            'payment_type' => $provider,
            'transaction_details' => ['order_id' => $this->reference($reference),
            'gross_amount' => config('plans.pro.price')],
            'custom_expiry' => ['expiry_duration' => 30, 'unit' => 'minute'],
            'customer_details' => ['first_name' => $name, 'email' => $email],
        ];
        if ($provider === 'gopay') $body['gopay'] = ['enable_callback' => false];
        if ($provider === 'shopeepay') {
            $body['shopeepay'] = ['callback_url' => route('subscription.midtrans-wallet.show', ['reference' => $reference])];
        }
        return $this->send('post', '/v2/charge', $body, true);
    }

    /** Only accept provider actions with known sandbox hosts and safe URL schemes. */
    public function walletActions(array $payload, string $provider): array
    {
        $qr = $redirect = null;
        foreach (is_array($payload['actions'] ?? null) ? $payload['actions'] : [] as $action) {
            if (!is_array($action) || ($action['method'] ?? '') !== 'GET' || !is_string($action['url'] ?? null)) continue;
            $url = $action['url'];
            $parts = parse_url($url);
            if (!$parts || ($parts['scheme'] ?? '') !== 'https' || isset($parts['user']) || isset($parts['pass'])
                || isset($parts['port']) || isset($parts['fragment'])) continue;
            $host = strtolower($parts['host'] ?? '');
            $path = $parts['path'] ?? '';
            if (in_array($action['name'] ?? '', ['generate-qr-code', 'generate-qr-code-v2'], true)
                && in_array($host, ['api.sandbox.midtrans.com', 'api.sandbox.veritrans.co.id'], true)
                && !isset($parts['query'])
                && preg_match('~^/v(?:2|4)/(?:gopay|qris/(?:gopay|shopeepay)|shopeepay)/[A-Za-z0-9-]+/qr-code$~D', $path)) {
                $qr = $url;
            }
            if (($action['name'] ?? '') === 'deeplink-redirect'
                && (($host === 'simulator.sandbox.midtrans.com' && str_starts_with($path, '/'.$provider.'/'))
                    || ($provider === 'shopeepay' && $host === 'wsa.uat.wallet.airpay.co.id' && str_starts_with($path, '/universal-link/')))) {
                $redirect = $url;
            }
        }
        return [$qr, $redirect];
    }

    private function reference(string $reference): string
    {
        if (!preg_match('/^(?:MID|MVA|MEW)-[A-Z0-9]{26}$/D', $reference)) {
            throw new RuntimeException('Referensi pembayaran tidak valid.');
        }
        return $reference;
    }

    private function send(string $method, string $path, array $data = [], bool $bankCharge = false, bool $notification = false): array
    {
        // Transport exceptions and provider response bodies can contain sensitive data.
        try {
            $response = $this->request($notification)->{$method}($path, $data);
            $code = (int) ($response->json('status_code') ?? $response->status());
            if ($bankCharge && $code >= 400 && $code < 500) {
                throw new MidtransChargeRejected('Metode pembayaran ditolak oleh Midtrans Sandbox.');
            }
            if (!$response->successful() || !is_array($response->json())) {
                throw new RuntimeException();
            }
            return $response->json();
        } catch (MidtransChargeRejected $e) {
            throw $e;
        } catch (\Throwable) {
            throw new RuntimeException('Midtrans Sandbox belum dapat dihubungi. Periksa status sebelum mencoba lagi.');
        }
    }

    public function qrUrl(array $payload): ?string
    {
        $actions = $payload['actions'] ?? [];
        if (!is_array($actions)) return null;
        foreach ($actions as $action) {
            if (!is_array($action)) continue;
            if (!in_array($action['name'] ?? '', ['generate-qr-code', 'generate-qr-code-v2'], true)
                || ($action['method'] ?? '') !== 'GET') continue;
            $url = $action['url'] ?? '';
            $parts = is_string($url) ? parse_url($url) : false;
            if ($parts && ($parts['scheme'] ?? '') === 'https'
                && ($parts['host'] ?? '') === 'api.sandbox.midtrans.com'
                && !isset($parts['user']) && !isset($parts['pass']) && !isset($parts['port'])
                && !isset($parts['query']) && !isset($parts['fragment'])
                && preg_match('~^/v[24]/qris/[A-Za-z0-9-]+/qr-code$~D', $parts['path'] ?? '')) {
                return $url;
            }
        }
        return null;
    }
}
