<?php
// Menyiapkan data dan skema untuk pengujian terisolasi.

// Provision the current schema only in the independently guarded plan test database.
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedPlanDatabase.php';

try {
    if (getenv('UIG_PROTOTYPE_PLAN_TEST') !== '1') throw new RuntimeException('Isolated test required.');
    Tests\Support\IsolatedPlanDatabase::boot();
    if (Illuminate\Support\Facades\Artisan::call('migrate', ['--database' => 'plan_test',
        '--force' => true]) !== 0) {
        throw new RuntimeException('Isolated schema setup failed.');
    }
    echo "Isolated prototype schema ready.\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Isolated schema setup failed: '.get_class($e)."\n");
    exit(1);
}
