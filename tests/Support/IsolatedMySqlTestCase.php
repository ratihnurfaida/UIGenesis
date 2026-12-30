<?php

namespace Tests\Support;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Bootstrap\LoadConfiguration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Facade;
use Illuminate\Support\Facades\Http;
use PDO;
use PHPUnit\Framework\TestCase;
use RuntimeException;

require_once __DIR__.'/DisposableMySql.php';
require_once __DIR__.'/IntegrationSchema.php';

abstract class IsolatedMySqlTestCase extends TestCase
{
    private static ?DisposableMySql $server = null;
    private static $oldContainer;
    private static $oldFacade;
    private static bool $booted = false;
    private array $configBeforeTest;
    private $requestBeforeTest;

    // Hanya kredensial akun terbatas yang dikirim ke worker melalui stdin.
    protected function workerSettings(): array
    {
        $server = self::$server;
        return ['directory' => dirname($server->storagePath()), 'port' => $server->port,
            'database' => $server->database, 'username' => $server->username, 'password' => $server->password];
    }

    protected function setUp(): void
    {
        parent::setUp();
        if (!self::$booted) {
            try { self::bootDatabase(); }
            catch (MySqlUnavailable $e) { $this->markTestSkipped($e->getMessage()); }
        }
        $this->configBeforeTest = app('config')->all();
        $this->requestBeforeTest = app('request');
        DB::beginTransaction();
    }

    protected function tearDown(): void
    {
        if (self::$booted) {
            while (DB::transactionLevel() > 0) DB::rollBack();
            app('config')->set($this->configBeforeTest);
            app()->instance('request', $this->requestBeforeTest);
        }
        parent::tearDown();
    }

    public static function tearDownAfterClass(): void
    {
        if (self::$booted) {
            DB::disconnect('integration_test');
            Facade::clearResolvedInstances();
            Facade::setFacadeApplication(self::$oldFacade);
            \Illuminate\Container\Container::setInstance(self::$oldContainer);
            self::$booted = false;
        }
        self::$server?->close();
        self::$server = null;
        parent::tearDownAfterClass();
    }

    private static function bootDatabase(): void
    {
        self::$server = $server = new DisposableMySql();
        self::$oldContainer = \Illuminate\Container\Container::getInstance();
        self::$oldFacade = Facade::getFacadeApplication();
        $root = dirname(__DIR__, 2);
        $app = require $root.'/bootstrap/app.php';
        $app->useStoragePath($server->storagePath());
        foreach (['framework/cache/data', 'framework/sessions', 'framework/views', 'logs', 'app'] as $dir) {
            mkdir($server->storagePath().'/'.$dir, 0777, true);
        }
        // Ganti konfigurasi sebelum provider aplikasi dijalankan. Tidak ada koneksi cadangan.
        $app->afterBootstrapping(LoadConfiguration::class, static function ($app) use ($server) {
            $app['config']->set('database', [
                'default' => 'integration_test', 'connections' => ['integration_test' => [
                    'driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $server->port,
                    'database' => $server->database, 'username' => $server->username, 'password' => $server->password,
                    'charset' => 'utf8mb4', 'collation' => 'utf8mb4_unicode_ci', 'prefix' => '', 'strict' => true,
                ]],
            ]);
            $app['config']->set(['session.driver' => 'array', 'cache.default' => 'array', 'logging.default' => 'errorlog']);
        });
        $previous = [getenv('APP_ENV'), $_ENV['APP_ENV'] ?? null, $_SERVER['APP_ENV'] ?? null];
        $errorReporting = error_reporting();
        $displayErrors = ini_get('display_errors');
        putenv('APP_ENV=testing'); $_ENV['APP_ENV'] = $_SERVER['APP_ENV'] = 'testing';
        try { $app->make(Kernel::class)->bootstrap(); }
        finally {
            // Laravel memasang handler sendiri saat bootstrap; pulihkan handler PHPUnit.
            restore_error_handler(); restore_exception_handler();
            error_reporting($errorReporting); ini_set('display_errors', $displayErrors);
            $previous[0] === false ? putenv('APP_ENV') : putenv('APP_ENV='.$previous[0]);
            if ($previous[1] === null) unset($_ENV['APP_ENV']); else $_ENV['APP_ENV'] = $previous[1];
            if ($previous[2] === null) unset($_SERVER['APP_ENV']); else $_SERVER['APP_ENV'] = $previous[2];
        }
        $connection = DB::connection('integration_test');
        $guard = static function (PDO $pdo) use ($server): void {
            $row = $pdo->query('SELECT DATABASE() db, @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
            if ($row['db'] !== $server->database || $row['account'] !== $server->username.'@localhost'
                || (int) $row['port'] !== $server->port || realpath($row['dir']) !== realpath(dirname($server->storagePath()).'/data')) {
                throw new RuntimeException('Identitas database integrasi berubah.');
            }
        };
        $pdo = $connection->getPdo();
        $guard($pdo);
        foreach ($pdo->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
            if (!str_starts_with($grant, 'GRANT USAGE ON *.* TO ')
                && !str_starts_with($grant, "GRANT ALL PRIVILEGES ON `{$server->database}`.* TO ")) {
                throw new RuntimeException('Hak akun integrasi terlalu luas.');
            }
        }
        $connection->beforeExecuting(static function ($sql, $bindings, $connection) use ($guard) {
            if (DB::getDefaultConnection() !== 'integration_test' || $connection->getName() !== 'integration_test') {
                throw new RuntimeException('Koneksi integrasi berubah.');
            }
            $guard($connection->getPdo());
        });
        Http::preventStrayRequests();
        Http::fake(fn () => throw new RuntimeException('HTTP eksternal dilarang dalam pengujian.'));
        self::$booted = true;
        IntegrationSchema::create();
    }
}
