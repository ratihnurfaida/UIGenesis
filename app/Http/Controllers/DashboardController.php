<?php
// Menyiapkan data untuk dashboard pengguna.

namespace App\Http\Controllers;

use Illuminate\View\View;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Support\MultipleDraftManager as Drafts;
use App\Support\SimulatedSubscriptions;
use App\Support\MockupQuota;

class DashboardController
{
    /** Tampilkan dashboard untuk pengguna yang sudah masuk. */
    public function index(Request $request): View
    {
        $account = $request->attributes->get('uigUser');
        $userId = (string) $account->id;
        $latestVersions = DB::table('project_versions')
            ->select('project_id', DB::raw('MAX(version_number) as version_number'))
            ->groupBy('project_id');
        $projects = DB::table('projects')
            ->leftJoinSub($latestVersions, 'latest', function ($join): void {
                $join->on('projects.id', '=', 'latest.project_id');
            })
            ->leftJoin('project_versions', function ($join): void {
                $join->on('projects.id', '=', 'project_versions.project_id')
                    ->on('latest.version_number', '=', 'project_versions.version_number');
            })
            ->leftJoin('app_categories', 'projects.app_category_id', '=', 'app_categories.id')
            ->where('projects.user_id', $userId)
            ->where('projects.flow_status', 'completed')
            ->select('projects.id', 'projects.name', 'projects.created_at', 'projects.updated_at', 'projects.app_category_id', 'app_categories.code as category_code', 'project_versions.snapshot')
            ->orderByDesc('projects.updated_at')
            ->get()
            ->map(function ($row): array {
                $snapshot = $row->snapshot ? json_decode($row->snapshot, true) : [];
                $snapshot = is_array($snapshot) ? $snapshot : [];
                $snapshot['application'] = is_array($snapshot['application'] ?? null) ? $snapshot['application'] : [];
                $snapshot['application']['category'] = $snapshot['application']['category'] ?? $row->category_code;
                $snapshot['id'] = (string) $row->id;
                $snapshot['name'] = $row->name;
                $snapshot['brand'] = $snapshot['brand'] ?? $row->name;
                $snapshot['type'] = $snapshot['type'] ?? 'landing';
                $snapshot['font'] = $snapshot['font'] ?? 'Inter';
                $snapshot['radius'] = $snapshot['radius'] ?? 'rounded';
                $snapshot['mode'] = $snapshot['mode'] ?? 'light';
                $snapshot['colors'] = $snapshot['colors'] ?? ['primary' => '#456B78',
                    'secondary' => '#A8C0BF',
                    'accent' => '#D28D6E',
                    'background' => '#F6F7F5',
                    'text' => '#29373A'];
                $snapshot['created'] = isset($snapshot['created']) ? (int) $snapshot['created'] : (strtotime($row->created_at) * 1000);
                $snapshot['updated'] = strtotime($row->updated_at) * 1000;
                return $snapshot;
            })
            ->values()
            ->all();

        $stats = DB::table('activity_logs')->where('user_id', $userId)
            ->selectRaw("SUM(action = 'palette_generated') as palettes, SUM(action = 'mockup_generated') as mockups, SUM(action = 'export_created') as exports")
            ->first();
        $drafts = DB::table('user_drafts')
            ->where('user_id', $userId)
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get(['id', 'project_id', 'revision', 'payload', 'created_at', 'updated_at'])
            ->map(function ($row): array {
                $draft = Drafts::format($row);
                return [...(is_array($draft['payload']) ? $draft['payload'] : []),
                    'draft_id' => $draft['draft_id'], 'project_id' => $draft['project_id'],
                    'revision' => $draft['revision'],
                    'created_at' => $draft['created_at'],
                    'updated_at' => $draft['updated_at']];
            })
            ->values()
            ->all();

        $subscriptions = app(SimulatedSubscriptions::class);
        $simulatedSubscription = $subscriptions->current($userId);
        $expiredSubscription = $simulatedSubscription ? null : $subscriptions->latestExpired($userId);
        return view('dashboard', [
            'user' => session('uig_user'),
            'userId' => $userId,
            'usage' => app(MockupQuota::class)->snapshot($account),
            'simulatedSubscription' => $simulatedSubscription,
            'expiredSubscription' => $expiredSubscription,
            'expiredSubscriptionSource' => $expiredSubscription ? $subscriptions->source($expiredSubscription) : null,
            'simulatedSubscriptionSummary' => $subscriptions->summary($simulatedSubscription),
            'projects' => $projects,
            'drafts' => $drafts,
            'stats' => ['palettes' => (int) ($stats->palettes ?? 0),
            'mockups' => (int) ($stats->mockups ?? 0),
            'exports' => (int) ($stats->exports ?? 0)],
        ]);
    }
}
