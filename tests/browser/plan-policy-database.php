<?php
// Menguji tampilan dan akses pengguna.

// Provision only the uniquely named database on the verified isolated MySQL instance.
$dir = realpath(getenv('DRAFT_TEST_DIR') ?: '');
$base = realpath(dirname(__DIR__, 2).'/storage/app/private');
$token = getenv('DRAFT_BROWSER_TOKEN') ?: '';
$root = getenv('PLAN_TEST_ROOT') ?: '';
$password = getenv('PLAN_TEST_PASSWORD') ?: '';
if (!$dir || dirname($dir) !== $base || !preg_match('/^draft-backend-test-[a-f0-9]{32}$/D', basename($dir))
    || !preg_match('/^[a-f0-9]{32}$/D', $token) || !$root || strlen($password) < 32) exit(1);
$port = (int) json_decode(file_get_contents($dir.'/instance.json'), true)['port'];
if ($port < 1024 || $port === 3306) exit(1);
$db = 'uigplan'.substr($token, 0, 12);
$user = 'up'.substr($token, 0, 12);
$createdDb = false;
$createdUser = false;
try {
    $admin = new PDO("mysql:host=127.0.0.1;port=$port;dbname=mysql;charset=utf8mb4", 'root', $root, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $identity = $admin->query('SELECT @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
    if (realpath($identity['dir']) !== realpath($dir.'/data') || (int) $identity['port'] !== $port || $identity['account'] !== 'root@localhost') throw new RuntimeException('Server mismatch.');
    if (($argv[1] ?? '') === 'cleanup') {
        $admin->exec("DROP DATABASE IF EXISTS `$db`");
        $admin->exec("DROP USER IF EXISTS '$user'@'localhost'");
    } else {
        if ($admin->query("SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name='$db'")->fetchColumn()
            || $admin->query("SELECT COUNT(*) FROM mysql.user WHERE user='$user' AND host='localhost'")->fetchColumn()) throw new RuntimeException('Fixture already exists.');
        $admin->exec("CREATE DATABASE `$db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $createdDb = true;
        $admin->exec("CREATE USER '$user'@'localhost' IDENTIFIED BY ".$admin->quote($password));
        $createdUser = true;
        $admin->exec("GRANT ALL PRIVILEGES ON `$db`.* TO '$user'@'localhost'");
    }
    echo "Isolated plan database provisioned or cleaned.\n";
} catch (Throwable $e) {
    if ($createdDb) $admin->exec("DROP DATABASE IF EXISTS `$db`");
    if ($createdUser) $admin->exec("DROP USER IF EXISTS '$user'@'localhost'");
    fwrite(STDERR, 'Plan database setup failed at '.basename($e->getFile()).':'.$e->getLine()."\n");
    exit(1);
}
