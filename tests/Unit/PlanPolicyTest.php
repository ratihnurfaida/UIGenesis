<?php
// Menguji hak akses berdasarkan paket pengguna.

namespace Tests\Unit;

use App\Support\PlanPolicy;
use Illuminate\Config\Repository;
use Illuminate\Container\Container;
use PHPUnit\Framework\TestCase;

class PlanPolicyTest extends TestCase
{
    private Container $previousContainer;

    // Menyiapkan konfigurasi paket untuk pengujian
    protected function setUp(): void
    {
        parent::setUp();

        $this->previousContainer = Container::getInstance();

        $container = new Container();

        $container->instance('config', new Repository([
            'plans' => require __DIR__ . '/../../config/plans.php',
        ]));

        Container::setInstance($container);
    }

    // Mengembalikan konfigurasi setelah pengujian
    protected function tearDown(): void
    {
        Container::setInstance($this->previousContainer);

        parent::tearDown();
    }

    // Menguji input tidak valid
    public function test_harga_pro_dengan_input_tidak_valid(): void
    {
        $hasil = PlanPolicy::matchesProPrice(null);

        $this->assertFalse($hasil);
    }

    // Menguji harga Pro yang benar
    public function test_harga_pro_benar(): void
    {
        $hasil = PlanPolicy::matchesProPrice(49000);

        $this->assertTrue($hasil);
    }

    // Menguji harga Pro yang salah
    public function test_harga_pro_salah(): void
    {
        $hasil = PlanPolicy::matchesProPrice(40000);

        $this->assertFalse($hasil);
    }

        // Menguji pengguna Gratis dapat mengekspor HTML
    public function test_gratis_bisa_export_html(): void
    {
        $this->assertTrue(PlanPolicy::canExport('free', 'html'));
    }

    // Menguji pengguna Gratis dapat mengekspor Laravel
    public function test_gratis_bisa_export_laravel(): void
    {
        $this->assertTrue(PlanPolicy::canExport('free', 'laravel'));
    }

    // Menguji pengguna Gratis tidak dapat mengekspor React
    public function test_gratis_tidak_bisa_export_react(): void
    {
        $this->assertFalse(PlanPolicy::canExport('free', 'react'));
    }

    // Menguji pengguna Gratis tidak dapat mengekspor Next.js
    public function test_gratis_tidak_bisa_export_next(): void
    {
        $this->assertFalse(PlanPolicy::canExport('free', 'next'));
    }

    // Menguji pengguna Pro dapat mengekspor semua format
    public function test_pro_bisa_export_semua_format(): void
    {
        foreach (['html', 'laravel', 'react', 'next'] as $format) {
            $this->assertTrue(PlanPolicy::canExport('pro', $format));
        }
    }

    // Menguji ketersediaan konfigurasi paket
    public function test_konfigurasi_paket_tersedia(): void
    {
        $hasil = PlanPolicy::publicPolicies();

        $this->assertArrayHasKey('free', $hasil);
        $this->assertArrayHasKey('pro', $hasil);
    }

        // Menguji status pengguna Gratis
    public function test_pengguna_gratis(): void
    {
        $subscription = new class {
            // Mengambil keadaan yang berlaku saat ini.
            public function current(string $userId): ?object
            {
                return null;
            }
        };

        Container::getInstance()->instance(
            \App\Support\SimulatedSubscriptions::class,
            $subscription
        );

        $this->assertSame('free', PlanPolicy::current('USR-001'));
    }

    // Menguji status pengguna Pro
    public function test_pengguna_pro(): void
    {
        $subscription = new class {
            // Mengambil keadaan yang berlaku saat ini.
            public function current(string $userId): ?object
            {
                return (object) ['status' => 'active'];
            }
        };

        Container::getInstance()->instance(
            \App\Support\SimulatedSubscriptions::class,
            $subscription
        );

        $this->assertSame('pro', PlanPolicy::current('USR-002'));
    }
}