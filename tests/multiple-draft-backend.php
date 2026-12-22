<?php

// Run through scripts/run-multiple-draft-tests.ps1 with a dedicated instance.
require dirname(__DIR__).'/vendor/autoload.php';
require_once __DIR__.'/Support/IsolatedDraftDatabase.php';

use App\Http\Controllers\ProjectController;
use App\Http\Controllers\UserDraftController;
use App\Support\DraftProjectManager;
use App\Support\ReadableCode;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Tests\Support\IsolatedDraftDatabase;

function checkDraftTest(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
}

function draftRequest(string $user, array $body = []): Request
{
    $request = Request::create('/', 'POST', $body);
    $session = new Store('draft-test', new ArraySessionHandler(120));
    $session->start();
    $session->put('uig_user_id', $user);
    $request->setLaravelSession($session);
    return $request;
}

function draftCall(callable $callback, int $expected = 200): array
{
    try {
        $response = $callback();
        checkDraftTest($response instanceof JsonResponse, 'Expected JSON response');
        $status = $response->getStatusCode();
        $body = $response->getData(true);
    } catch (HttpResponseException $e) {
        $status = $e->getResponse()->getStatusCode();
        $body = json_decode($e->getResponse()->getContent(), true) ?: [];
    } catch (ValidationException $e) {
        $status = $e->status;
        $body = [];
    } catch (HttpExceptionInterface $e) {
        $status = $e->getStatusCode();
        $body = [];
    }
    checkDraftTest($status === $expected, "Expected HTTP $expected, received $status");
    return $body;
}

function draftFixture(): array
{
    return [
        'name' => 'Proyek uji', 'brand' => 'Merek uji', 'type' => 'portfolio',
        'font' => 'Inter', 'radius' => 'rounded', 'mode' => 'light',
        'colors' => ['primary' => '#456B78', 'secondary' => '#A8C0BF', 'accent' => '#D28D6E',
            'background' => '#F6F7F5', 'text' => '#29373A'],
        'application' => ['generationMode' => 'template', 'category' => 'portfolio', 'style' => 'modern',
            'site_structure' => 'multi_page', 'pages' => ['Home', 'Portfolio'], 'features' => ['Search']],
    ];
}

function concurrentDraftUpdates(array $jobs): array
{
    $processes = [];
    foreach ($jobs as $job) {
        $pipes = [];
        $process = proc_open([PHP_BINARY, '-d', 'error_reporting=0', '-d', 'display_errors=0', __FILE__, '--worker'],
            [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, null, null, ['bypass_shell' => true]);
        checkDraftTest(is_resource($process), 'Cannot start concurrency worker');
        fwrite($pipes[0], json_encode($job, JSON_THROW_ON_ERROR));
        fclose($pipes[0]);
        $processes[] = [$process, $pipes];
    }
    $results = [];
    foreach ($processes as [$process, $pipes]) {
        $out = stream_get_contents($pipes[1]); fclose($pipes[1]);
        $err = stream_get_contents($pipes[2]); fclose($pipes[2]);
        $exit = proc_close($process);
        checkDraftTest($exit === 0 && $err === '', 'Concurrency worker failed');
        $results[] = $out;
    }
    sort($results);
    return $results;
}

try {
    IsolatedDraftDatabase::boot();
    if (($argv[1] ?? '') === '--inspect') {
        echo "Isolated connection, grants and main database denial verified.\n";
        foreach (DB::select("SELECT k.TABLE_NAME child, k.COLUMN_NAME child_column, k.REFERENCED_COLUMN_NAME parent_column, r.DELETE_RULE delete_rule FROM information_schema.KEY_COLUMN_USAGE k JOIN information_schema.REFERENTIAL_CONSTRAINTS r ON r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME AND r.TABLE_NAME=k.TABLE_NAME WHERE k.REFERENCED_TABLE_SCHEMA=DATABASE() AND k.REFERENCED_TABLE_NAME='projects' ORDER BY k.TABLE_NAME,k.ORDINAL_POSITION") as $fk) {
            echo "projects FK {$fk->child}.{$fk->child_column} -> {$fk->parent_column} ON DELETE {$fk->delete_rule}\n";
        }
        exit(0);
    }
    if (($argv[1] ?? '') === '--worker') {
        $job = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
        try {
            if (($job['operation'] ?? '') === 'save') {
                $response = (new ProjectController)->update(draftRequest($job['user'], $job['body']), $job['project']);
                echo $response->getData(true)['replayed'] ? 'replay' : 'saved';
            } else {
                (new UserDraftController)->update(draftRequest($job['user'], [
                    'revision' => $job['revision'], 'payload' => $job['payload'],
                ]), $job['id']);
                echo '200';
            }
        } catch (HttpResponseException $e) {
            echo (string) $e->getResponse()->getStatusCode();
        }
        exit(0);
    }

    $suffix = bin2hex(random_bytes(6));
    $user = 'USR-A'.$suffix;
    $other = 'USR-B'.$suffix;
    foreach ([$user, $other] as $id) {
        DB::table('users')->insert(['id' => $id, 'username' => $id, 'email' => $id.'@example.invalid',
            'password' => password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT),
            'mockups_used' => 2, 'created_at' => now(), 'updated_at' => now()]);
    }
    $drafts = new UserDraftController;
    $projects = new ProjectController;
    $payload = ['flowStep' => 'palette', 'editingId' => null,
        'state' => ['projectId' => null, 'brand' => 'Uji', 'legacyExtra' => ['keep' => true]]];
    $create = function ($owner, $body, $key, $project = null) use ($drafts) {
        return $drafts->store(draftRequest($owner, ['payload' => $body, 'request_id' => $key, 'project_id' => $project]));
    };
    $key = (string) Str::uuid();
    $first = draftCall(fn () => $create($user, $payload, $key), 201);
    $id = $first['draft_id'];
    checkDraftTest($first['revision'] === 1 && $first['draft']['payload'] == $payload, 'Legacy payload or initial revision changed');
    $replay = draftCall(fn () => $create($user, $payload, $key));
    checkDraftTest($replay['replayed'] && $replay['draft_id'] === $id, 'Create retry duplicated draft');
    draftCall(fn () => $create($user, ['different' => true], $key), 409);
    $second = draftCall(fn () => $create($user, ['state' => ['brand' => 'Kedua']], (string) Str::uuid()), 201);
    $secondId = $second['draft_id'];
    checkDraftTest($id !== $secondId, 'Draft identities must differ');
    $updated = draftCall(fn () => $drafts->update(draftRequest($user, [
        'revision' => 1, 'payload' => [...$payload, 'extra' => 'ubah'],
    ]), $id));
    checkDraftTest($updated['revision'] === 2, 'Revision did not advance');
    $untouched = draftCall(fn () => $drafts->show(draftRequest($user), $secondId));
    checkDraftTest($untouched['draft']['revision'] === 1 && $untouched['draft']['payload'] === ['state' => ['brand' => 'Kedua']], 'Other draft changed');
    draftCall(fn () => $drafts->show(draftRequest($other), $id), 404);
    draftCall(fn () => $drafts->update(draftRequest($other, ['revision' => 2, 'payload' => $payload]), $id), 404);
    draftCall(fn () => $drafts->destroy(draftRequest($other, ['revision' => 2]), $id), 404);
    draftCall(fn () => $drafts->show(draftRequest($user), PHP_INT_MAX), 404);
    draftCall(fn () => $drafts->show(draftRequest($user), '999999999999999999999999'), 404);
    draftCall(fn () => $drafts->update(draftRequest($user, ['revision' => 1, 'payload' => $payload]), PHP_INT_MAX), 404);
    draftCall(fn () => $drafts->update(draftRequest($user, ['revision' => 2, 'payload' => $payload])), 422);
    draftCall(fn () => $drafts->update(draftRequest($user, ['revision' => 1, 'payload' => $payload]), $id), 409);
    $jobs = [];
    foreach (['A', 'B'] as $label) $jobs[] = ['user' => $user, 'id' => $id, 'revision' => 2, 'payload' => ['state' => ['label' => $label]]];
    checkDraftTest(concurrentDraftUpdates($jobs) === ['200', '409'], 'Concurrent revision must have one winner');
    checkDraftTest((int) DB::table('user_drafts')->where('id', $id)->value('revision') === 3, 'Concurrent revision increment incorrect');
    $updateKey = (string) Str::uuid();
    $updateBody = ['request_id' => $updateKey, 'revision' => 1, 'payload' => ['state' => ['text' => 'Autosave uji']]];
    $ack = draftCall(fn () => $drafts->update(draftRequest($user, $updateBody), $secondId));
    $repeat = draftCall(fn () => $drafts->update(draftRequest($user, $updateBody), $secondId));
    checkDraftTest($ack['revision'] === 2 && $repeat['replayed'] && $repeat['revision'] === 2, 'Autosave retry incremented revision');
    draftCall(fn () => $drafts->update(draftRequest($user, [...$updateBody, 'payload' => ['state' => ['text' => 'Berbeda']]]), $secondId), 409);
    draftCall(fn () => $drafts->update(draftRequest($user, ['revision' => 2, 'payload' => ['state' => ['text' => 'Tab lain']]]), $secondId));
    $late = draftCall(fn () => $drafts->update(draftRequest($user, $updateBody), $secondId));
    checkDraftTest($late['revision'] === 2 && $late['current_revision'] === 3
        && (int) DB::table('user_drafts')->where('id', $secondId)->value('revision') === 3, 'Late replay overwrote a newer revision');
    draftCall(fn () => $drafts->update(draftRequest($other, $updateBody), $secondId), 404);
    echo "PASS multiple drafts, independent updates, legacy payload, ownership, invalid IDs, retry and concurrent revision\n";

    $saveKey = (string) Str::uuid();
    $save = [...draftFixture(), 'request_id' => $saveKey, 'draft_id' => $id, 'revision' => 3];
    $saved = draftCall(fn () => $projects->store(draftRequest($user, $save)), 201);
    $projectId = $saved['project']['id'];
    checkDraftTest(!DB::table('user_drafts')->where('id', $id)->exists(), 'Saved draft not removed');
    $replaySave = draftCall(fn () => $projects->store(draftRequest($user, $save)));
    checkDraftTest($replaySave['replayed'] && $replaySave['project'] == $saved['project'], 'Save retry changed snapshot');
    checkDraftTest(DB::table('project_versions')->where('project_id', $projectId)->count() === 1, 'Save retry duplicated version');
    draftCall(fn () => $projects->store(draftRequest($user, [...$save, 'name' => 'Berbeda'])), 409);
    draftCall(fn () => $create($other, $payload, (string) Str::uuid(), $projectId), 404);
    $linkedPayload = ['editingId' => $projectId, 'state' => ['projectId' => $projectId, 'brand' => 'Revisi']];
    $linked = draftCall(fn () => $create($user, $linkedPayload, (string) Str::uuid()), 201);
    $linkedId = $linked['draft_id'];
    checkDraftTest($linked['project_id'] === $projectId, 'Legacy link not resolved');
    $officialBefore = DB::table('project_versions')->where('project_id', $projectId)->value('snapshot');
    $autosaved = draftCall(fn () => $drafts->update(draftRequest($user, [
        'revision' => 1, 'payload' => [...$linkedPayload, 'extra' => 'autosave'],
    ]), $linkedId));
    checkDraftTest($autosaved['revision'] === 2
        && DB::table('project_versions')->where('project_id', $projectId)->value('snapshot') === $officialBefore,
        'Autosave changed official version');
    draftCall(fn () => $create($user, $linkedPayload, (string) Str::uuid()), 409);
    draftCall(fn () => $drafts->update(draftRequest($user, ['revision' => 1,
        'payload' => ['editingId' => $projectId, 'state' => ['projectId' => 'PRJ-999999']]]), $linkedId), 422);
    $change = [...draftFixture(), 'name' => 'Proyek revisi', 'request_id' => (string) Str::uuid(),
        'draft_id' => $linkedId, 'revision' => 2];
    draftCall(fn () => $projects->update(draftRequest($other, $change), $projectId), 404);
    draftCall(fn () => $projects->update(draftRequest($user, [...$change, 'revision' => 1]), $projectId), 409);

    // Fail after version insertion to verify the entire manual save rolls back.
    $fail = true;
    DB::connection()->beforeExecuting(function ($sql, $bindings) use (&$fail) {
        if ($fail && str_starts_with(strtolower($sql), 'insert into') && str_contains($sql, 'activity_logs')
            && in_array('project_updated', $bindings, true)) throw new RuntimeException('Injected save failure');
    });
    try {
        $projects->update(draftRequest($user, $change), $projectId);
        throw new RuntimeException('Failure injection did not execute');
    } catch (RuntimeException $e) {
        checkDraftTest($e->getMessage() === 'Injected save failure', 'Unexpected save failure');
    } finally { $fail = false; }
    checkDraftTest(DB::table('user_drafts')->where('id', $linkedId)->exists(), 'Failed save removed draft');
    checkDraftTest(DB::table('project_versions')->where('project_id', $projectId)->count() === 1, 'Failed save changed version history');
    checkDraftTest(DB::table('projects')->where('id', $projectId)->value('name') === 'Proyek uji', 'Failed save changed official project');
    $changed = draftCall(fn () => $projects->update(draftRequest($user, $change), $projectId));
    checkDraftTest($changed['project']['name'] === 'Proyek revisi', 'Project update failed');
    $again = draftCall(fn () => $projects->update(draftRequest($user, $change), $projectId));
    checkDraftTest($again['replayed'] && $again['project'] == $changed['project'], 'Update retry changed snapshot');
    checkDraftTest(DB::table('project_versions')->where('project_id', $projectId)->count() === 2, 'Version count incorrect');
    $raceDraft = draftCall(fn () => $create($user, $linkedPayload, (string) Str::uuid()), 201);
    $raceBody = [...draftFixture(), 'request_id' => (string) Str::uuid(), 'draft_id' => $raceDraft['draft_id'], 'revision' => 1];
    $raceJob = ['operation' => 'save', 'user' => $user, 'project' => $projectId, 'body' => $raceBody];
    checkDraftTest(concurrentDraftUpdates([$raceJob, $raceJob]) === ['replay', 'saved'], 'Concurrent save retry duplicated work');
    checkDraftTest(DB::table('project_versions')->where('project_id', $projectId)->count() === 3, 'Concurrent save duplicated version');
    $cancel = draftCall(fn () => $create($user, $linkedPayload, (string) Str::uuid()), 201);
    draftCall(fn () => $drafts->destroy(draftRequest($user, ['revision' => 2]), $cancel['draft_id']), 409);
    draftCall(fn () => $drafts->destroy(draftRequest($user, ['revision' => 1]), $cancel['draft_id']));
    checkDraftTest(DB::table('projects')->where('id', $projectId)->exists()
        && DB::table('project_versions')->where('project_id', $projectId)->count() === 3, 'Cancellation changed official project or history');
    $legacyId = DB::table('user_drafts')->insertGetId([
        'user_id' => $user, 'project_id' => null, 'revision' => 1,
        'payload' => json_encode($linkedPayload, JSON_THROW_ON_ERROR), 'created_at' => now(), 'updated_at' => now(),
    ]);
    draftCall(fn () => $projects->store(draftRequest($user, [
        ...draftFixture(), 'request_id' => (string) Str::uuid(), 'draft_id' => $legacyId, 'revision' => 1,
    ])), 409);
    $resolved = draftCall(fn () => $drafts->update(draftRequest($user, [
        'payload' => $linkedPayload, 'revision' => 1,
    ]), $legacyId));
    checkDraftTest($resolved['project_id'] === $projectId, 'Legacy draft link could not be resolved');
    draftCall(fn () => $drafts->destroy(draftRequest($user, ['revision' => 2]), $legacyId));
    $disposable = draftCall(fn () => $projects->store(draftRequest($user, [
        ...draftFixture(), 'request_id' => (string) Str::uuid(),
    ])), 201)['project']['id'];
    $disposableDraft = draftCall(fn () => $create($user, ['state' => ['projectId' => $disposable]], (string) Str::uuid()), 201)['draft_id'];
    draftCall(fn () => $projects->destroy(draftRequest($user), $disposable));
    checkDraftTest(!DB::table('user_drafts')->where('id', $disposableDraft)->exists()
        && !DB::table('project_versions')->where('project_id', $disposable)->exists(), 'Project cascade incorrect');
    echo "PASS project save/update, ownership, duplicate link, retry, rollback, version history and cancellation\n";

    $pending = DraftProjectManager::ensure($user, 'AI uji', 'portfolio', 'modern');
    $aiPayload = [...draftFixture(), 'request_id' => (string) Str::uuid(), 'project_id' => $pending];
    $aiPayload['application']['generationMode'] = 'ai';
    $aiPayload['application']['pages'] = ['Home'];
    $aiPayload['application']['aiMockup'] = ['generationComplete' => true, 'pages' => [['name' => 'Home']]];
    $aiDraft = draftCall(fn () => $create($user, ['state' => ['projectId' => $pending]], (string) Str::uuid()), 201);
    draftCall(fn () => $drafts->show(draftRequest($user), $aiDraft['draft_id']));
    checkDraftTest((int) DB::table('users')->where('id', $user)->value('mockups_used') === 2, 'Resume changed quota');
    $aiPayload['draft_id'] = $aiDraft['draft_id'];
    $aiPayload['revision'] = 1;
    $aiSaved = draftCall(fn () => $projects->update(draftRequest($user, $aiPayload), $pending));
    checkDraftTest($aiSaved['project']['id'] === $pending
        && DB::table('projects')->where('id', $pending)->value('flow_status') === 'completed', 'Non-completed project not finalized');
    checkDraftTest((int) DB::table('users')->where('id', $user)->value('mockups_used') === 2, 'Manual save changed quota');
    DB::table('generation_runs')->insert([
        'id' => ReadableCode::nextId('generation_runs'), 'user_id' => $user, 'project_id' => $pending,
        'generation_type' => 'mockup', 'status' => 'completed', 'consumes_quota' => true,
        'request_payload' => '{}', 'created_at' => now(), 'updated_at' => now(),
    ]);
    draftCall(fn () => $projects->destroy(draftRequest($user), $pending), 409);
    checkDraftTest(DB::table('projects')->where('id', $pending)->exists(), 'Generation history protection failed');
    $incomplete = $aiPayload;
    $incomplete['application']['aiMockup']['generationComplete'] = false;
    draftCall(fn () => $projects->store(draftRequest($user, $incomplete)), 422);
    echo "PASS non-completed AI project, resume without quota use and incomplete generation validation\n";
    echo "All isolated backend checks passed.\n";
} catch (Throwable $e) {
    // Do not print SQL bindings, credentials or database contents.
    fwrite(STDERR, 'FAIL '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine()
        .($e instanceof RuntimeException && !($e instanceof \PDOException) ? ' — '.$e->getMessage() : '').PHP_EOL);
    exit(1);
}
