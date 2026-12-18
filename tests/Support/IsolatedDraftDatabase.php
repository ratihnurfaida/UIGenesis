<?php

namespace Tests\Support;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use PDO;
use RuntimeException;

final class IsolatedDraftDatabase
{
    private const DATABASE = 'uig_r2_restore';
    private const ACCOUNT = 'uig_r2@localhost';
    private string $directory;
    private int $port;

    public static function boot(): self
    {
        $directory = getenv('DRAFT_TEST_DIR') ?: '';
        $password = getenv('DRAFT_TEST_PASSWORD') ?: '';
        $base = realpath(dirname(__DIR__, 2).'/storage/app/private');
        $resolved = realpath($directory);
        if (!$base || !$resolved || dirname($resolved) !== $base
            || !preg_match('/^draft-backend-test-[a-f0-9]{32}$/D', basename($resolved)) || !$password) {
            throw new RuntimeException('Explicit isolated test instance required.');
        }
        $instance = json_decode(file_get_contents($resolved.'/instance.json'), true, 512, JSON_THROW_ON_ERROR);
        $port = (int) ($instance['port'] ?? 0);
        if ($port < 1024 || $port === 3306) throw new RuntimeException('Invalid isolated port.');

        $app = require dirname(__DIR__, 2).'/bootstrap/app.php';
        $app->make(Kernel::class)->bootstrap();
        $main = config('database.connections.'.config('database.default').'.database');
        if (!is_string($main) || !preg_match('/^[A-Za-z0-9_]+$/D', $main) || $main === self::DATABASE) {
            throw new RuntimeException('Cannot establish main database denial check.');
        }
        config([
            'database.default' => 'draft_test',
            'database.connections' => ['draft_test' => [
                'driver' => 'mysql', 'host' => '127.0.0.1', 'port' => $port,
                'database' => self::DATABASE, 'username' => 'uig_r2', 'password' => $password,
                'charset' => 'utf8mb4', 'collation' => 'utf8mb4_unicode_ci',
                'prefix' => '', 'strict' => true, 'engine' => null,
            ]],
            'session.driver' => 'array', 'cache.default' => 'array',
        ]);
        $self = new self;
        $self->directory = $resolved;
        $self->port = $port;
        $connection = DB::connection('draft_test');
        if (DB::getDefaultConnection() !== 'draft_test' || $connection->getName() !== 'draft_test') {
            throw new RuntimeException('Unexpected Laravel connection.');
        }
        $pdo = $connection->getPdo();
        $self->guard($pdo);
        foreach ($pdo->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
            if (!str_starts_with($grant, 'GRANT USAGE ON *.* TO ')
                && !str_starts_with($grant, 'GRANT ALL PRIVILEGES ON `uig_r2_restore`.* TO ')) {
                throw new RuntimeException('Unexpected test account privileges.');
            }
        }
        $denied = false;
        try {
            $pdo->query("SELECT 1 FROM `{$main}`.user_drafts LIMIT 0");
        } catch (\PDOException $e) {
            $denied = in_array((int) ($e->errorInfo[1] ?? 0), [1044, 1142], true);
        }
        if (!$denied) throw new RuntimeException('Main database access denial was not proven.');
        // The same PDO and Laravel connection are checked before every query.
        $connection->beforeExecuting(function ($sql, $bindings, $connection) use ($self) {
            if (DB::getDefaultConnection() !== 'draft_test' || $connection->getName() !== 'draft_test') {
                throw new RuntimeException('Connection changed during test.');
            }
            $self->guard($connection->getPdo());
        });
        Http::preventStrayRequests();
        Http::fake(fn () => throw new RuntimeException('External HTTP is disabled in draft tests.'));
        return $self;
    }

    private function guard(PDO $pdo): void
    {
        $row = $pdo->query('SELECT DATABASE() db, @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
        if ($row['db'] !== self::DATABASE || $row['account'] !== self::ACCOUNT
            || (int) $row['port'] !== $this->port
            || realpath($row['dir']) !== realpath($this->directory.'/data')) {
            throw new RuntimeException('Isolated database identity mismatch.');
        }
    }
}
