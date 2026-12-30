<?php
// Menentukan hak akses berdasarkan paket pengguna.

namespace App\Support;

final class PlanPolicy
{
    // Mengambil keadaan yang berlaku saat ini.
    public static function current(string $userId): string
    {
        return app(SimulatedSubscriptions::class)->current($userId) ? 'pro' : 'free';
    }

    public static function get(string $plan, string $key): mixed
    {
        return config('plans.'.($plan === 'pro' ? 'pro' : 'free').'.'.$key);
    }

    public static function canExport(string $plan, string $format): bool
    {
        return in_array($format, self::get($plan, 'exports') ?? [], true);
    }

    public static function matchesProPrice(mixed $amount): bool
    {
        if (!is_string($amount) && !is_int($amount) && !is_float($amount)) return false;
        $price = preg_quote((string) self::get('pro', 'price'), '/');
        return preg_match('/^'.$price.'(?:\.0+)?$/D', (string) $amount) === 1;
    }

    public static function publicPolicies(): array
    {
        return config('plans');
    }
}
