<?php

namespace Tests\Support;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use PDO;
use RuntimeException;

final class IsolatedPlanDatabase
{
    public static function boot(): void
    {
        $dir = realpath(getenv('DRAFT_TEST_DIR') ?: '');
        $base = realpath(dirname(__DIR__, 2).'/storage/app/private');
        $token = getenv('DRAFT_BROWSER_TOKEN') ?: '';
        $password = getenv('PLAN_TEST_PASSWORD') ?: '';
        if (!$dir || dirname($dir) !== $base || !preg_match('/^draft-backend-test-[a-f0-9]{32}$/D', basename($dir))
            || !preg_match('/^[a-f0-9]{32}$/D', $token) || strlen($password) < 32) throw new RuntimeException('Invalid isolated plan test.');
        $port = (int) json_decode(file_get_contents($dir.'/instance.json'), true)['port'];
        if ($port < 1024 || $port === 3306) throw new RuntimeException('Invalid isolated port.');
        $db = 'uigplan'.substr($token, 0, 12); $user = 'up'.substr($token, 0, 12);
        $app = require dirname(__DIR__, 2).'/bootstrap/app.php';
        $app->useStoragePath($dir.'/plan-browser-'.$token);
        $app->make(Kernel::class)->bootstrap();
        $main = config('database.connections.'.config('database.default').'.database');
        if ($main === $db) throw new RuntimeException('Invalid database separation.');
        $app->detectEnvironment(fn () => 'testing');
        config(['database.default' => 'plan_test', 'database.connections' => ['plan_test' => [
            'driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $port, 'database' => $db, 'username' => $user,
            'password' => $password, 'charset' => 'utf8mb4', 'collation' => 'utf8mb4_unicode_ci', 'prefix' => '', 'strict' => true,
        ]], 'session.driver' => 'array', 'cache.default' => 'array', 'logging.default' => 'stderr']);
        $connection = DB::connection('plan_test');
        $guard = static function (PDO $pdo) use ($dir, $port, $db, $user): void {
            $row = $pdo->query('SELECT DATABASE() db, @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
            if ($row['db'] !== $db || $row['account'] !== $user.'@localhost' || (int) $row['port'] !== $port
                || realpath($row['dir']) !== realpath($dir.'/data')) throw new RuntimeException('Isolated connection mismatch.');
        };
        $guard($connection->getPdo());
        foreach ($connection->getPdo()->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
            if (!str_starts_with($grant, 'GRANT USAGE ON *.* TO ') && !str_starts_with($grant, "GRANT ALL PRIVILEGES ON `{$db}`.* TO ")) {
                throw new RuntimeException('Unexpected isolated privileges.');
            }
        }
        $connection->beforeExecuting(function ($sql, $bindings, $c) use ($guard) {
            if (DB::getDefaultConnection() !== 'plan_test' || $c->getName() !== 'plan_test') throw new RuntimeException('Connection changed.');
            $guard($c->getPdo());
        });
        Http::preventStrayRequests();
        Http::fake(fn () => throw new RuntimeException('External HTTP disabled.'));
    }
}
