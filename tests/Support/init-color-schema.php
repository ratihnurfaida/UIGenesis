<?php
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once __DIR__.'/IsolatedDraftDatabase.php';
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    // The guard has verified the dedicated server, account and denied main access.
    Illuminate\Support\Facades\Artisan::call('migrate', ['--database' => 'draft_test', '--force' => true]);
    echo "Isolated schema initialized.\n";
} catch (Throwable $e) {
    fwrite(STDERR, "Isolated schema initialization failed: ".get_class($e)."\n");
    exit(1);
}
