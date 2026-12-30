<?php

// Only the explicitly identified isolated MySQL instance may receive writes.
try {
    $dir = getenv('RELEASE_TEST_DIR') ?: '';
    $base = realpath(dirname(__DIR__).'/storage/app/private');
    $resolved = realpath($dir);
    $db = getenv('RELEASE_TEST_DB') ?: '';
    $user = getenv('RELEASE_TEST_USER') ?: '';
    $password = getenv('RELEASE_TEST_PASSWORD') ?: '';
    $port = (int) getenv('RELEASE_TEST_PORT');
    if (!$base || !$resolved || dirname($resolved) !== $base
        || !preg_match('/^draft-backend-test-[a-f0-9]{32}$/D', basename($resolved))
        || !preg_match('/^uig_release_[a-f0-9]{12}$/D', $db)
        || !preg_match('/^uig_rel_[a-f0-9]{12}$/D', $user) || !$password || $port < 1024 || $port === 3306) {
        throw new RuntimeException('Invalid isolated target');
    }
    $instance = json_decode(file_get_contents($resolved.'/instance.json'), true, 512, JSON_THROW_ON_ERROR);
    if ((int) $instance['port'] !== $port) throw new RuntimeException('Port mismatch');
    $mode = $argv[1] ?? '';
    $scope = chr(96).str_replace('_', '\\_', $db).chr(96);
    $root = $mode === 'create';
    $pdo = new PDO("mysql:host=127.0.0.1;port=$port;dbname=".($root ? 'mysql' : $db).';charset=utf8mb4',
        $root ? 'root' : $user, $root ? getenv('RELEASE_TEST_ROOT') : $password,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $identity = $pdo->query('SELECT DATABASE() db,@@datadir dir,@@port port,CURRENT_USER() account')->fetch(PDO::FETCH_ASSOC);
    if ((int) $identity['port'] !== $port || realpath($identity['dir']) !== realpath($resolved.'/data')
        || $identity['db'] !== ($root ? 'mysql' : $db)
        || $identity['account'] !== ($root ? 'root' : $user).'@localhost') {
        throw new RuntimeException('Isolated identity mismatch');
    }
    if ($root) {
        if ($pdo->query('SELECT 1 FROM information_schema.SCHEMATA WHERE SCHEMA_NAME='.$pdo->quote($db))->fetchColumn()
            || $pdo->query('SELECT 1 FROM mysql.user WHERE User='.$pdo->quote($user))->fetchColumn()) {
            throw new RuntimeException('Target already exists');
        }
        $pdo->exec("CREATE DATABASE $db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $pdo->exec('CREATE USER '.$pdo->quote($user)."@'localhost' IDENTIFIED BY ".$pdo->quote($password));
        $pdo->exec("GRANT ALL PRIVILEGES ON ".$scope.".* TO ".$pdo->quote($user)."@'localhost'");
        echo 'created';
    } elseif ($mode === 'verify') {
        foreach ($pdo->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
            if (!str_starts_with($grant, 'GRANT USAGE ON *.* TO ')
                && !str_starts_with($grant, "GRANT ALL PRIVILEGES ON ".$scope.".* TO ")) {
                throw new RuntimeException('Unexpected privileges');
            }
        }
        require __DIR__.'/recovery-3c2-inspection.php';
        echo json_encode(recoveryFingerprint($pdo), JSON_THROW_ON_ERROR);
    } else throw new RuntimeException('Unknown mode');
} catch (Throwable $e) {
    fwrite(STDERR, "Isolated restore verification failed.\n");
    exit(1);
}
