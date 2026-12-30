<?php
// Memeriksa batas harian fitur AI.

namespace App\Support;

use Illuminate\Support\Facades\DB;

final class AiFeatureLimits
{
    // The caller holds the user row lock while admitting the request.
    public static function reached(string $userId, string $operation): bool
    {
        if (!in_array($operation, ['element_edit', 'section_edit', 'palette'], true)) return false;
        $limit = PlanPolicy::get(PlanPolicy::current($userId), 'daily.'.$operation);
        if (!is_numeric($limit) || (int) $limit < 1) return true;
        $start = now('Asia/Jakarta')->startOfDay()->setTimezone(config('app.timezone', 'UTC'));
        return DB::table('ai_requests')->where('user_id', $userId)->where('operation', $operation)
            ->where('created_at', '>=', $start)
            ->whereIn('status', ['running', 'completed', 'unknown'])->count() >= (int) $limit;
    }

    public static function message(string $operation, string $plan = 'free'): ?string
    {
        $limit = PlanPolicy::get($plan, 'daily.'.$operation);
        return is_numeric($limit) && (int) $limit > 0 ? 'Batas penggunaan hari ini: '.$limit.' kali.' : null;
    }
}
