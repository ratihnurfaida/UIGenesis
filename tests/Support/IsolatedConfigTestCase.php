<?php

namespace Tests\Support;

use Illuminate\Config\Repository;
use Illuminate\Container\Container;
use Illuminate\Support\Facades\Facade;
use PHPUnit\Framework\TestCase;

abstract class IsolatedConfigTestCase extends TestCase
{
    private Container $previousContainer;
    private $previousFacadeApplication;

    // Konfigurasi lokal tanpa bootstrap aplikasi atau koneksi database.
    protected function setUp(): void
    {
        parent::setUp();
        $this->previousContainer = Container::getInstance();
        $this->previousFacadeApplication = Facade::getFacadeApplication();
        $container = new Container();
        $container->instance('config', new Repository([
            'plans' => require __DIR__.'/../../config/plans.php',
            'ai_benchmark' => require __DIR__.'/../../config/ai_benchmark.php',
            'cloudflare' => ['account_id' => 'fixture-account'],
            'ai_quota' => [
                'application_budget_usd' => 1,
                'budget_scope' => 'unit-test',
                'request_cost_usd' => ['mockup' => 0.1],
            ],
        ]));
        Container::setInstance($container);
        Facade::setFacadeApplication($container);
    }

    // Pulihkan container dan facade agar tes lain tetap independen.
    protected function tearDown(): void
    {
        Facade::clearResolvedInstances();
        Facade::setFacadeApplication($this->previousFacadeApplication);
        Container::setInstance($this->previousContainer);
        parent::tearDown();
    }
}
