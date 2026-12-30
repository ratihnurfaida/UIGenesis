<?php
// Menguji validasi tindakan Midtrans.

namespace Tests\Unit;

use App\Support\MidtransCoreApi;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class MidtransActionValidationTest extends TestCase
{
    // URL dari respons pembayaran harus memenuhi daftar host dan jalur sandbox.
    #[DataProvider('qrUrls')]
    public function test_qr_url_accepts_only_safe_sandbox_actions(string $url, bool $accepted): void
    {
        $payload = ['actions' => [['name' => 'generate-qr-code', 'method' => 'GET', 'url' => $url]]];
        self::assertSame($accepted ? $url : null, (new MidtransCoreApi())->qrUrl($payload));
    }

    public static function qrUrls(): array
    {
        return [
            ['https://api.sandbox.midtrans.com/v2/qris/ABC-123/qr-code', true],
            ['https://api.sandbox.midtrans.com/v4/qris/ABC-123/qr-code', true],
            ['http://api.sandbox.midtrans.com/v2/qris/ABC/qr-code', false],
            ['https://api.sandbox.midtrans.com.evil.test/v2/qris/ABC/qr-code', false],
            ['https://user@api.sandbox.midtrans.com/v2/qris/ABC/qr-code', false],
            ['https://api.sandbox.midtrans.com:443/v2/qris/ABC/qr-code', false],
            ['https://api.sandbox.midtrans.com/v2/qris/ABC/qr-code?token=x', false],
            ['https://api.sandbox.midtrans.com/v2/qris/ABC/qr-code#fragment', false],
        ];
    }

    public function test_wallet_actions_are_scoped_to_provider(): void
    {
        $api = new MidtransCoreApi();
        $qr = 'https://api.sandbox.midtrans.com/v2/gopay/ABC/qr-code';
        $redirect = 'https://simulator.sandbox.midtrans.com/gopay/ABC';
        $payload = ['actions' => [
            ['name' => 'generate-qr-code', 'method' => 'GET', 'url' => $qr],
            ['name' => 'deeplink-redirect', 'method' => 'GET', 'url' => $redirect],
            ['name' => 'deeplink-redirect', 'method' => 'POST', 'url' => 'https://evil.test/'],
        ]];
        self::assertSame([$qr, $redirect], $api->walletActions($payload, 'gopay'));
        self::assertSame([$qr, null], $api->walletActions($payload, 'shopeepay'));
        self::assertNull($api->qrUrl(['actions' => 'invalid']));
    }
}
