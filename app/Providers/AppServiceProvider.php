<?php
// Menyiapkan layanan aplikasi Laravel.

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    // Menyiapkan layanan saat aplikasi dimulai.
    public function boot(): void
    {
        RateLimiter::for('ai-actions', fn (Request $request) =>
            Limit::perMinute(12)->by('ai-actions:'.($request->session()->get('uig_user_id') ?? $request->ip()))
                ->response(fn () => response()->json(['message' => 'Terlalu banyak permintaan AI. Tunggu sebentar sebelum mencoba lagi.'], 429)));
        RateLimiter::for('ai-element-preview', fn (Request $request) =>
            Limit::perMinute(6)->by('ai-element-preview:'.($request->session()->get('uig_user_id') ?? $request->ip()))
                ->response(fn () => response()->json(['message' => 'Terlalu banyak permintaan edit AI. Tunggu sebentar sebelum mencoba lagi.'], 429)));
        RateLimiter::for('ai-element-confirm', fn (Request $request) =>
            Limit::perMinute(30)->by('ai-element-confirm:'.($request->session()->get('uig_user_id') ?? $request->ip())));
    }
}
