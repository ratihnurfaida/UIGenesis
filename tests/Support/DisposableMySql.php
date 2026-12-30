<?php

namespace Tests\Support;

use PDO;
use RuntimeException;
use Throwable;

/** Server terpisah dengan datadir baru. Tidak pernah menghubungi server aplikasi. */
final class DisposableMySql
{
    private string $directory;
    private $process = null;
    private ?PDO $admin = null;
    private string $rootPassword = '';
    private bool $closed = false;
    public int $port;
    public string $database;
    public string $username;
    public string $password;

    public function __construct()
    {
        $binary = $this->findBinary();
        if (!$binary) throw new MySqlUnavailable('mysqld tidak ditemukan. Atur UIGENESIS_TEST_MYSQLD.');
        $suffix = bin2hex(random_bytes(12));
        $this->directory = rtrim(sys_get_temp_dir(), '\\/').DIRECTORY_SEPARATOR.'uig11b-'.$suffix;
        if (!mkdir($this->directory, 0700)) throw new RuntimeException('Direktori MySQL uji gagal dibuat.');
        register_shutdown_function(fn () => $this->close());
        $this->database = 'uig11b_'.$suffix;
        $this->username = 'uig11b_'.substr($suffix, 0, 12);
        $this->password = bin2hex(random_bytes(24));
        $this->rootPassword = bin2hex(random_bytes(24));
        try {
            $basedir = dirname(dirname($binary));
            $data = $this->directory.'/data';
            $options = [$binary, '--no-defaults', '--basedir='.$basedir, '--datadir='.$data,
                '--log-error='.$this->directory.'/mysql.log'];
            $init = $this->start([...$options, '--initialize-insecure']);
            if (proc_close($init) !== 0) throw new RuntimeException('Inisialisasi MySQL uji gagal.');
            $socket = stream_socket_server('tcp://127.0.0.1:0', $errno, $error);
            if (!$socket) throw new RuntimeException('Port MySQL uji tidak tersedia.');
            $address = stream_socket_get_name($socket, false);
            $this->port = (int) substr(strrchr($address, ':'), 1);
            fclose($socket);
            if ($this->port === 3306) throw new RuntimeException('Port default tidak diizinkan.');
            $this->process = $this->start([...$options, '--bind-address=127.0.0.1', '--port='.$this->port,
                '--mysqlx=0', '--skip-log-bin', '--pid-file='.$this->directory.'/mysql.pid']);
            $dsn = 'mysql:host=127.0.0.1;port='.$this->port.';charset=utf8mb4';
            for ($i = 0; $i < 120; $i++) {
                try { $this->admin = new PDO($dsn, 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]); break; }
                catch (Throwable) { usleep(250000); }
            }
            if (!$this->admin) throw new RuntimeException('Server MySQL uji gagal dimulai.');
            $this->verifyServer($this->admin);
            // Semua DDL administrasi hanya terjadi pada datadir baru yang telah diverifikasi.
            $this->admin->exec("ALTER USER 'root'@'localhost' IDENTIFIED BY ".$this->admin->quote($this->rootPassword));
            $this->admin->exec("CREATE DATABASE `{$this->database}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
            $this->admin->exec("CREATE USER '{$this->username}'@'localhost' IDENTIFIED BY ".$this->admin->quote($this->password));
            $this->admin->exec("GRANT ALL PRIVILEGES ON `{$this->database}`.* TO '{$this->username}'@'localhost'");
        } catch (Throwable $e) {
            $this->close();
            throw $e;
        }
    }

    public function verifyServer(PDO $pdo): void
    {
        $row = $pdo->query('SELECT @@datadir AS dir, @@port AS port, CURRENT_USER() AS account')->fetch(PDO::FETCH_ASSOC);
        if ((int) $row['port'] !== $this->port || realpath($row['dir']) !== realpath($this->directory.'/data')
            || $row['account'] !== 'root@localhost') throw new RuntimeException('Identitas server uji tidak cocok.');
    }

    public function storagePath(): string { return $this->directory.'/laravel'; }

    private function findBinary(): ?string
    {
        $candidates = array_filter([getenv('UIGENESIS_TEST_MYSQLD') ?: null]);
        foreach (['C:/laragon/bin/mysql/*/bin/mysqld.exe', '/usr/sbin/mysqld', '/usr/local/mysql/bin/mysqld'] as $pattern) {
            $candidates = [...$candidates, ...(glob($pattern) ?: [])];
        }
        foreach ($candidates as $path) if (is_file($path)) return realpath($path) ?: $path;
        return null;
    }

    private function start(array $command)
    {
        $process = proc_open($command, [0 => ['file', PHP_OS_FAMILY === 'Windows' ? 'NUL' : '/dev/null', 'r'],
            1 => ['file', $this->directory.'/stdout.log', 'a'], 2 => ['file', $this->directory.'/stderr.log', 'a']],
            $pipes, null, null, ['bypass_shell' => true]);
        if (!is_resource($process)) throw new RuntimeException('Proses MySQL uji gagal dibuat.');
        return $process;
    }

    public function close(): void
    {
        if ($this->closed) return;
        $this->closed = true;
        if (is_resource($this->process)) {
            try { if ($this->admin) { $this->verifyServer($this->admin); $this->admin->exec('SHUTDOWN'); } } catch (Throwable) {}
            for ($i = 0; $i < 40 && proc_get_status($this->process)['running']; $i++) usleep(100000);
            if (proc_get_status($this->process)['running']) proc_terminate($this->process);
            proc_close($this->process);
        }
        $this->admin = null;
        if (!isset($this->directory)) return;
        $dir = realpath($this->directory);
        if (!$dir || dirname($dir) !== realpath(sys_get_temp_dir()) || !preg_match('/^uig11b-[a-f0-9]{24}$/D', basename($dir))) return;
        $this->removeTree($dir);
    }

    private function removeTree(string $dir): void
    {
        foreach (new \FilesystemIterator($dir) as $entry) {
            $path = $entry->getPathname();
            if ($entry->isDir() && !$entry->isLink()) $this->removeTree($path);
            else @unlink($path);
        }
        @rmdir($dir);
    }
}

final class MySqlUnavailable extends RuntimeException {}
