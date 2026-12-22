<?php
// Called only by the isolated instance provisioner with a fresh datadir.
try {
    $dir = getenv('COLOR_TEST_DIR');
    $port = (int) getenv('COLOR_TEST_PORT');
    if (!$dir || $port < 1024 || $port === 3306 || !is_dir($dir.'/data')
        || !getenv('COLOR_TEST_ROOT') || !getenv('COLOR_TEST_PASSWORD')) throw new RuntimeException();
    $pdo = new PDO("mysql:host=127.0.0.1;port=$port;dbname=mysql", 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $identity = $pdo->query('SELECT DATABASE() db, @@datadir dir, @@port port, CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
    if ($identity['db'] !== 'mysql' || $identity['account'] !== 'root@localhost'
        || (int) $identity['port'] !== $port || realpath($identity['dir']) !== realpath($dir.'/data')) throw new RuntimeException();
    $password = $pdo->quote(getenv('COLOR_TEST_PASSWORD'));
    $root = $pdo->quote(getenv('COLOR_TEST_ROOT'));
    $pdo->exec('CREATE DATABASE uig_r2_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    $pdo->exec("CREATE USER 'uig_r2'@'localhost' IDENTIFIED BY $password");
    $pdo->exec("GRANT ALL PRIVILEGES ON uig_r2_restore.* TO 'uig_r2'@'localhost'");
    $pdo->exec("ALTER USER 'root'@'localhost' IDENTIFIED BY $root");
    echo "Isolated MySQL identity and grants provisioned.\n";
} catch (Throwable $e) {
    fwrite(STDERR, "Isolated MySQL provisioning failed.\n");
    exit(1);
}
