<?php

namespace Tests\Support;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use PDO;
use RuntimeException;

final class IsolatedAiBenchmarkDatabase
{
    public const DATABASE = 'uig_ai_benchmark_6f1';
    public const CONNECTION = 'ai_benchmark';

    public static function boot(): void
    {
        $dir = realpath(getenv('AI_BENCH_INSTANCE_DIR') ?: '');
        $base = realpath(dirname(__DIR__, 2).'/storage/app/private');
        $password = getenv('AI_BENCH_DB_PASSWORD') ?: '';
        if (!$dir || dirname($dir) !== $base || !preg_match('/^draft-backend-test-[a-f0-9]{32}$/D', basename($dir)) || !$password) {
            throw new RuntimeException('Explicit benchmark instance required.');
        }
        $instance = json_decode(file_get_contents($dir.'/instance.json'), true, 512, JSON_THROW_ON_ERROR);
        $port = (int) $instance['port'];
        if ($port < 1024 || $port === 3306) throw new RuntimeException('Invalid benchmark port.');
        $app = require dirname(__DIR__, 2).'/bootstrap/app.php';
        $app->make(Kernel::class)->bootstrap();
        $main = config('database.connections.'.config('database.default').'.database');
        if (!is_string($main) || $main === self::DATABASE) throw new RuntimeException('Cannot establish separate database.');
        config(['database.default' => self::CONNECTION, 'database.connections' => [self::CONNECTION => [
            'driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $port, 'database' => self::DATABASE,
            'username' => 'uig_ai_bench', 'password' => $password, 'charset' => 'utf8mb4',
            'collation' => 'utf8mb4_unicode_ci', 'prefix' => '', 'strict' => true,
        ]], 'session.driver' => 'array', 'cache.default' => 'array']);
        $connection = DB::connection(self::CONNECTION);
        $guard = static function (PDO $pdo) use ($dir, $port): void {
            $row = $pdo->query('SELECT DATABASE() db, @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
            if ($row['db'] !== self::DATABASE || $row['account'] !== 'uig_ai_bench@localhost'
                || (int) $row['port'] !== $port || realpath($row['dir']) !== realpath($dir.'/data')) {
                throw new RuntimeException('Benchmark database identity mismatch.');
            }
        };
        $pdo = $connection->getPdo(); $guard($pdo);
        foreach ($pdo->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
            if (!str_starts_with($grant, 'GRANT USAGE ON *.* TO ')
                && !str_starts_with($grant, 'GRANT ALL PRIVILEGES ON `uig_ai_benchmark_6f1`.* TO ')) {
                throw new RuntimeException('Unexpected benchmark account privileges.');
            }
        }
        $connection->beforeExecuting(static function ($sql, $bindings, $connection) use ($guard): void {
            if (DB::getDefaultConnection() !== self::CONNECTION || $connection->getName() !== self::CONNECTION) {
                throw new RuntimeException('Benchmark connection changed.');
            }
            $guard($connection->getPdo());
        });
        Http::preventStrayRequests();
        Http::fake(fn () => throw new RuntimeException('External HTTP is disabled for 6F.1.'));
    }
}
