<?php
// Memeriksa izin dan batas permintaan AI.

namespace App\Http\Middleware;

use App\Support\AiCostGuard;
use App\Support\AiFeatureLimits;
use App\Support\MockupQuota;
use App\Support\PlanPolicy;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

final class GuardAiRequest
{
    public function handle(Request $request, Closure $next, string $operation)
    {
        $user = (string) $request->session()->get('uig_user_id', '');
        if ($user === '') return response()->json(['message' => 'Silakan masuk kembali.'], 401);
        if ($operation === 'mockup' && $request->filled('regenerate_page')) $operation = 'page_regenerate';
        if (AiCostGuard::cap($operation) === null || AiCostGuard::budgetLimit() === null) {
            return response()->json(['message' => 'Fitur AI belum tersedia. Batas biaya perlu disetujui administrator.'], 503);
        }
        if (!Schema::hasTable('ai_budget_accounts') || !Schema::hasColumn('ai_requests', 'max_provider_calls')
            || !Schema::hasColumn('ai_usage_events', 'budget_metadata')) {
            return response()->json(['message' => 'Pengamanan biaya AI belum siap. Hubungi administrator.'], 503);
        }
        if (!app(MockupQuota::class)->ready()) {
            return response()->json(['message' => 'Sistem kuota AI belum siap. Hubungi administrator.'], 503);
        }
        if (strlen($request->getContent()) > 65536) {
            return response()->json(['message' => 'Permintaan AI terlalu besar.'], 413);
        }
        $key = $request->header('X-AI-Request-ID') ?: (string) Str::uuid();
        if (!Str::isUuid($key)) return response()->json(['message' => 'Identitas permintaan tidak valid.'], 422);
        $hash = hash('sha256', $operation."\0".$request->getContent());
        $active = hash('sha256', $user."\0".$hash);
        $id = (string) Str::uuid();
        $pages = $request->input('pages', []);
        $maxCalls = $operation === 'mockup' ? 4 * max(1, min(5, is_array($pages) ? count($pages) : 1))
            : ($operation === 'page_regenerate' ? 4 : 1);

        // An abandoned request is never retried automatically. A new explicit action may proceed after expiry.
        DB::table('ai_requests')->where('active_key', $active)->where('expires_at', '<=', now())
            ->update(['active_key' => null, 'status' => 'unknown', 'updated_at' => now()]);
        try {
            $admitted = DB::transaction(function () use ($user, $operation, $id, $key, $hash, $active, $maxCalls) {
                $account = DB::table('users')->where('id', $user)->lockForUpdate()->first();
                if (!$account || !$account->email_verified_at) return 'unauthorized';
                if (AiFeatureLimits::reached($user, $operation)) return 'limited';
                DB::table('ai_requests')->insert([
                'id' => $id, 'user_id' => $user, 'client_key' => $key, 'operation' => $operation,
                'payload_hash' => $hash, 'active_key' => $active, 'status' => 'running',
                'max_provider_calls' => $maxCalls,
                'expires_at' => now()->addHours(2), 'created_at' => now(), 'updated_at' => now(),
                ]);
                return 'ok';
            });
            if ($admitted === 'unauthorized') return response()->json(['message' => 'Silakan masuk kembali.'], 401);
            if ($admitted === 'limited') {
                $plan = PlanPolicy::current($user);
                return response()->json(['message' => 'Batas penggunaan fitur ini hari ini telah tercapai. Reset pukul 00.00 WIB.',
                    'daily_limit' => PlanPolicy::get($plan, 'daily.'.$operation)], 429);
            }
        } catch (QueryException $e) {
            if (!in_array((string) $e->getCode(), ['23000', '23505'], true)) throw $e;
            $existing = DB::table('ai_requests')->where('user_id', $user)->where('client_key', $key)->first();
            if ($existing && !hash_equals($existing->payload_hash, $hash)) {
                return response()->json(['message' => 'Identitas permintaan sudah digunakan untuk tindakan lain.'], 409);
            }
            return response()->json(['message' => $existing && $existing->status !== 'running'
                ? 'Permintaan ini sudah diproses. Periksa hasil sebelum mencoba lagi.'
                : 'Permintaan AI yang sama sedang diproses.'], 409);
        }
        $request->attributes->set('ai_request_id', $id);
        $request->attributes->set('ai_operation', $operation);
        $finish = static function (string $status) use ($id): void {
            DB::table('ai_requests')->where('id', $id)->update([
                'status' => $status, 'active_key' => null, 'updated_at' => now(),
            ]);
        };
        try {
            $response = $next($request);
            if ($response instanceof StreamedResponse) {
                $callback = $response->getCallback();
                $response->setCallback(static function () use ($callback, $request, $finish): void {
                    try {
                        $callback();
                        $finish($request->attributes->get('ai_failed') ? 'failed' : 'completed');
                    } catch (Throwable $e) {
                        $finish('failed');
                        throw $e;
                    }
                });
            } else {
                $finish($response->getStatusCode() < 400 ? 'completed' : 'failed');
            }
            return $response;
        } catch (Throwable $e) {
            $finish('failed');
            throw $e;
        }
    }
}
