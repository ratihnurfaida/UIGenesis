<?php

// Included only after the isolated MySQL harness has verified its connection and grants.
use App\Support\PlanPolicy;
use App\Support\AiFeatureLimits;
use App\Http\Controllers\AiMockupController;
use App\Http\Controllers\ProjectExportController;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

check9b(PlanPolicy::get('free', 'generations') === 5 && PlanPolicy::get('pro', 'generations') === 15
    && PlanPolicy::get('free', 'max_pages') === 3 && PlanPolicy::get('pro', 'max_pages') === 5
    && PlanPolicy::get('pro', 'price') === 49000 && PlanPolicy::get('pro', 'duration_days') === 30, 'Plan policy values.');
user9b('policy-free', 0); user9b('policy-pro', 0);
DB::table('subscriptions')->insert(['id' => 'SUB-POLICY', 'user_id' => 'policy-pro', 'plan_id' => 'PLN-000001',
    'simulated_payment_reference' => 'fixture-policy', 'status' => 'active', 'starts_at' => now()->subDay(),
    'ends_at' => now()->addDay(), 'created_at' => now(), 'updated_at' => now()]);
check9b(PlanPolicy::current('policy-free') === 'free' && PlanPolicy::current('policy-pro') === 'pro', 'Plan resolution.');
check9b(PlanPolicy::matchesProPrice('49000.00') && PlanPolicy::matchesProPrice(49000)
    && !PlanPolicy::matchesProPrice('49001') && !PlanPolicy::matchesProPrice('49000.01'), 'Payment price validation.');

foreach (['free' => [10, 4, 5], 'pro' => [30, 12, 15]] as $plan => $limits) {
    $user = 'policy-'.$plan;
    foreach (['element_edit', 'section_edit', 'palette'] as $index => $operation) {
        $limit = $limits[$index];
        check9b(!AiFeatureLimits::reached($user, $operation), 'Fresh daily allowance.');
        $rows = [];
        for ($i = 0; $i < $limit; $i++) {
            $rows[] = ['id' => uuid9b(), 'user_id' => $user, 'client_key' => uuid9b(), 'operation' => $operation,
                'payload_hash' => str_repeat('b', 64), 'active_key' => null, 'status' => 'completed',
                'expires_at' => now()->addHour(), 'created_at' => now(), 'updated_at' => now()];
        }
        DB::table('ai_requests')->insert($rows);
        check9b(AiFeatureLimits::reached($user, $operation), 'Daily limit not applied: '.$operation);
        DB::table('ai_requests')->where('id', $rows[0]['id'])->update(['status' => 'failed']);
        check9b(!AiFeatureLimits::reached($user, $operation), 'Failed request consumed daily allowance.');
        DB::table('ai_requests')->where('id', $rows[0]['id'])->update(['status' => 'completed']);
    }
}
// Crossing WIB midnight releases yesterday's usage without resetting lifetime generation.
Carbon::setTestNow(now('Asia/Jakarta')->addDay()->startOfDay());
try {
    check9b(!AiFeatureLimits::reached('policy-free', 'element_edit') && !AiFeatureLimits::reached('policy-pro', 'palette'), 'WIB reset.');
    check9b($q->snapshot(DB::table('users')->where('id', 'policy-free')->first())['remaining'] === 5, 'Lifetime quota reset.');
} finally { Carbon::setTestNow(); }

user9b('feature-race', 0);
$workers = [];
for ($i = 0; $i < 2; $i++) {
    $pipes = [];
    $process = proc_open([PHP_BINARY, __DIR__.'/quota-9b-mysql.php', 'feature-worker'], [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
    check9b(is_resource($process), 'Feature worker could not start.');
    $workers[] = [$process, $pipes];
}
$statuses = [];
foreach ($workers as [$process, $pipes]) {
    $out = trim(stream_get_contents($pipes[1])); $err = stream_get_contents($pipes[2]);
    fclose($pipes[1]); fclose($pipes[2]);
    check9b(proc_close($process) === 0 && $err === '', 'Feature worker failed.');
    $statuses[] = $out;
}
sort($statuses);
check9b($statuses === ['200', '429'], 'Concurrent daily limit exceeded.');

$brief = ['app_name' => 'Fixture', 'category' => 'portfolio', 'style' => 'modern',
    'palette' => ['name' => 'Fixture', 'colors' => ['primary' => '#112233', 'secondary' => '#223344',
        'accent' => '#334455', 'background' => '#ffffff', 'text' => '#000000']]];
foreach (['free' => 4, 'pro' => 6] as $plan => $count) {
    $body = [...$brief, 'pages' => array_map(fn ($i) => 'Page '.$i, range(1, $count))];
    $response = (new AiMockupController)(request9b('policy-'.$plan, uuid9b(), json_encode($body, JSON_THROW_ON_ERROR)));
    check9b($response->getStatusCode() === 422, 'Over-limit generation admitted: '.$plan);
}

DB::statement('CREATE TABLE projects (id varchar(32) primary key, user_id varchar(64), name varchar(100), flow_status varchar(24)) ENGINE=InnoDB');
DB::statement('CREATE TABLE project_versions (id int auto_increment primary key, project_id varchar(32), version_number int, snapshot longtext) ENGINE=InnoDB');
DB::table('projects')->insert(['id' => 'PRJ-999999', 'user_id' => 'policy-free', 'name' => 'Legacy', 'flow_status' => 'completed']);
DB::table('project_versions')->insert(['project_id' => 'PRJ-999999', 'version_number' => 1,
    'snapshot' => json_encode(['brand' => 'Legacy', 'application' => ['pages' => range(1, 7)]], JSON_THROW_ON_ERROR)]);
$export = new ProjectExportController;
foreach (['react', 'next'] as $format) {
    $response = $export(request9b('policy-free', uuid9b(), '{}'), 'PRJ-999999', $format);
    check9b($response->getStatusCode() === 403 && $response->getData(true)['pro_required'], 'Direct premium export not denied.');
    $response = $export->exportCurrent(request9b('policy-free', uuid9b(), '{"exportHtml":"<html><body>Fixture</body></html>"}'), 'PRJ-999999', $format);
    check9b($response->getStatusCode() === 403, 'Current premium export not denied.');
}
foreach (['html', 'laravel'] as $format) check9b(PlanPolicy::canExport('free', $format), 'Free export policy.');
foreach (['html', 'laravel', 'react', 'next'] as $format) check9b(PlanPolicy::canExport('pro', $format), 'Pro export policy.');
echo "PASS 9B.5: plan policy, daily limits, failed requests, WIB reset, page limits, direct export authorization.\n";
