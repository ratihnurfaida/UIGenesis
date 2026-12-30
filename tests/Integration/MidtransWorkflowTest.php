<?php
// Menguji alur pembayaran Midtrans.

namespace Tests\Integration;

use App\Support\MidtransBankPayments;
use App\Support\MidtransCoreApi;
use App\Support\MidtransQrisPayments;
use App\Support\MidtransWalletPayments;
use Illuminate\Http\Client\Factory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\IsolatedMySqlTestCase;

require_once __DIR__.'/../Support/IsolatedMySqlTestCase.php';

final class MidtransWorkflowTest extends IsolatedMySqlTestCase
{
    private string $status = 'pending';
    private array $orders = [];
    private int $charges = 0;
    private bool $reject = false;
    private bool $mismatch = false;

    // Menyiapkan lingkungan pengujian.
    protected function setUp(): void
    {
        parent::setUp();
        config(['midtrans' => ['is_production' => false, 'core_api_base_url' => 'https://api.sandbox.midtrans.com',
            'server_key' => 'fixture-key', 'signature_secret_key' => 'fixture-secret',
            'qris_enabled' => true, 'bank_enabled' => true, 'wallet_enabled' => true]]);
        DB::table('users')->insert([['id' => 'USR-A',
            'email_verified_at' => now()], ['id' => 'USR-B',
            'email_verified_at' => now()]]);
        DB::table('plans')->insert(['id' => 'PLN-000001', 'code' => 'pro', 'price' => 49000, 'is_active' => true]);
        DB::table('id_sequences')->insert(['prefix' => 'SUB', 'next_value' => 0]);
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(function ($request) {
            $path = parse_url($request->url(), PHP_URL_PATH);
            if ($path === '/v2/charge') {
                $this->charges++;
                if ($this->reject) return Http::response(['status_code' => '400'], 400);
                $data = $request->data();
                $ref = $data['transaction_details']['order_id'];
                $this->orders[$ref] = ['order_id' => $ref, 'payment_type' => $data['payment_type'],
                    'gross_amount' => '49000.00', 'currency' => 'IDR',
                    'va_numbers' => isset($data['bank_transfer']) ? [['bank' => $data['bank_transfer']['bank'],
                    'va_number' => '1234567890']] : []];
            } elseif (preg_match('~^/v2/([^/]+)/(status|cancel)$~', $path, $match)) {
                $ref = $match[1];
                if ($match[2] === 'cancel') $this->status = 'cancel';
            } else throw new \RuntimeException('Permintaan HTTP tidak dikenal.');
            $payload = $this->orders[$ref] ?? throw new \RuntimeException('Pesanan fixture tidak ditemukan.');
            $status = $path === '/v2/charge' ? 'pending' : $this->status;
            $payload['transaction_status'] = $status;
            $payload['status_code'] = $status === 'pending' ? '201' : '200';
            if ($this->mismatch) $payload['gross_amount'] = '1';
            return Http::response($payload);
        });
    }

    // Memulihkan lingkungan setelah pengujian.
    protected function tearDown(): void
    {
        Http::swap(new Factory());
        Http::preventStrayRequests();
        Http::fake(fn () => throw new \RuntimeException('HTTP eksternal dilarang.'));
        parent::tearDown();
    }

    private function service(string $method): object
    {
        return match ($method) {
            'qris' => new MidtransQrisPayments(new MidtransCoreApi()),
            'bank' => new MidtransBankPayments(new MidtransCoreApi()),
            'wallet' => new MidtransWalletPayments(new MidtransCoreApi()),
        };
    }

    private function data(string $method): array
    {
        return ['request_id' => 'fixture-request',
            'billing_name' => 'Fixture',
            'billing_email' => 'fixture@example.invalid',
            'bank' => 'bca', 'provider' => 'gopay'];
    }

    // Verifikasi status provider, kepemilikan dan aktivasi tepat sekali.
    #[DataProvider('methods')]
    public function test_payment_lifecycle_and_idempotency(string $method): void
    {
        $service = $this->service($method);
        self::assertTrue($service->enabled());
        $order = $service->create('USR-A', $this->data($method));
        self::assertSame('pending', $order->status);
        self::assertSame($order->reference, $service->create('USR-A', $this->data($method))->reference);
        self::assertSame(1, $this->charges);
        try { $service->owned($order->reference, 'USR-B');
        self::fail('Akses lintas akun diterima.'); }
        catch (\Symfony\Component\HttpKernel\Exception\NotFoundHttpException $e) { self::assertSame(404, $e->getStatusCode()); }
        self::assertSame('pending', $service->refresh($order->reference, 'USR-A', true)->status);
        $this->status = 'settlement';
        self::assertSame('success', $service->refresh($order->reference, 'USR-A', true)->status);
        self::assertSame('success', $service->refresh($order->reference, 'USR-A', true)->status);
        self::assertSame(1, DB::table('subscriptions')->count());
    }

    #[DataProvider('methods')]
    public function test_failed_expired_and_cancelled_orders_do_not_activate(string $method): void
    {
        $service = $this->service($method);
        $order = $service->create('USR-A', $this->data($method));
        $this->status = 'deny';
        self::assertSame('failed', $service->refresh($order->reference, 'USR-A', true)->status);
        $data = $this->data($method);
        $data['request_id'] = 'second';
        $order = $service->create('USR-A', $data);
        $this->status = 'expire';
        self::assertSame('expired', $service->refresh($order->reference, 'USR-A', true)->status);
        $data['request_id'] = 'third';
        $order = $service->create('USR-A', $data);
        $this->status = 'pending';
        self::assertSame('cancelled', $service->cancel($order->reference, 'USR-A')->status);
        self::assertSame(0, DB::table('subscriptions')->count());
    }

    #[DataProvider('methods')]
    public function test_mismatched_status_never_activates(string $method): void
    {
        $service = $this->service($method);
        $order = $service->create('USR-A', $this->data($method));
        $this->status = 'settlement';
        $this->mismatch = true;
        try { $service->refresh($order->reference, 'USR-A', true);
        self::fail('Nominal salah diterima.'); }
        catch (\RuntimeException $e) { self::assertStringContainsString('tidak sesuai', $e->getMessage()); }
        self::assertSame('pending', $service->owned($order->reference, 'USR-A')->status);
        self::assertSame(0, DB::table('subscriptions')->count());
    }

    public static function methods(): array { return [['qris'], ['bank'], ['wallet']]; }
}
