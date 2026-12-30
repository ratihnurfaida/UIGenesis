<?php
// Menguji pembayaran dan langganan.

// Read-only snapshot of the synthetic account in the guarded test database.
require dirname(__DIR__, 2).'/vendor/autoload.php';
require_once dirname(__DIR__).'/Support/IsolatedDraftDatabase.php';
try {
    Tests\Support\IsolatedDraftDatabase::boot();
    $id = getenv('DRAFT_BROWSER_USER');
    if (!is_string($id) || !preg_match('/^USR-BROWSER-[a-f0-9]{12}$/D', $id)) throw new RuntimeException();
    $db = Illuminate\Support\Facades\DB::connection();
    $user = $db->table('users')->where('id', $id)->first();
    if (!$user || $user->email !== $id.'@example.invalid') throw new RuntimeException();
    $projects = $db->table('projects')->where('user_id', $id)->orderBy('id')->get();
    $drafts = $db->table('user_drafts')->where('user_id', $id)->orderBy('id')->get();
    $versions = $db->table('project_versions')->whereIn('project_id', $projects->pluck('id'))->orderBy('id')->get();
    echo hash('sha256', json_encode([$user, $projects, $drafts, $versions], JSON_THROW_ON_ERROR));
} catch (Throwable $e) {
    fwrite(STDERR, 'Synthetic state check failed.');
    exit(1);
}
