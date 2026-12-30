<?php
// Mengakses pencarian gambar Openverse.

namespace App\Services;

use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

final class OpenverseClient
{
    private array $metrics = ['requests' => 0, 'auth_requests' => 0, 'authenticated_requests' => 0,
        'auth_status' => null, 'hits' => 0, 'misses' => 0, 'blocked' => 0, 'errors' => 0,
        'last_status' => null, 'retry_seconds' => null, 'rate_headers' => []];

    public function metrics(): array { return $this->metrics; }

    /** Null means unavailable. An empty array is a successful empty search. */
    public function search(string $query, string $shape, string $license): ?array
    {
        try {
            return $this->searchCached($query, $shape, $license);
        } catch (Throwable) {
            // A cache or transport outage must still allow the local image fallback.
            $this->metrics['errors']++;
            return null;
        }
    }

    // Mengambil hasil pencarian gambar dari cache.
    private function searchCached(string $query, string $shape, string $license): ?array
    {
        $cache = Cache::store(config('design_images.cache_store', 'file'));
        $key = 'openverse:search:v2:'.hash('sha256', strtolower(trim(preg_replace('/\s+/', ' ', $query))).'|'.$shape.'|'.$license);
        if (is_array($value = $cache->get($key))) {
            $this->metrics['hits']++;
            return $value;
        }
        $lock = $cache->lock($key.':lock', 20);
        try {
            $lock->block(8);
        } catch (LockTimeoutException) {
            $this->metrics['blocked']++;
            return null;
        }
        try {
            if (is_array($value = $cache->get($key))) {
                $this->metrics['hits']++;
                return $value;
            }
            $this->metrics['misses']++;
            if ($cache->has('openverse:cooldown')) {
                $this->metrics['blocked']++;
                return null;
            }
            $token = $this->token($cache);
            $id = config('design_images.client_id');
            $secret = config('design_images.client_secret');
            if (($id || $secret) && !$token) {
                $this->metrics['blocked']++;
                return null;
            }
            if (!$this->admit($cache)) {
                $this->metrics['blocked']++;
                return null;
            }
            $request = Http::acceptJson()->withUserAgent('UIGenesis/1.0')
                ->connectTimeout(3)->timeout(7)->withoutRedirecting();
            if ($token) {
                $request = $request->withToken($token);
                $this->metrics['authenticated_requests']++;
            }
            $this->metrics['requests']++;
            $response = $request->get('https://api.openverse.org/v1/images/', [
                'q' => $query, 'license' => $license, 'mature' => 'false',
                'filter_dead' => 'true', 'aspect_ratio' => $shape, 'size' => 'large', 'page_size' => 20,
            ]);
            $this->metrics['last_status'] = $response->status();
            $this->metrics['rate_headers'] = self::rateHeaders($response);
            if ($response->status() === 429) {
                $this->metrics['retry_seconds'] = self::retrySeconds($response->header('Retry-After'));
                $this->cooldown($cache, $this->metrics['retry_seconds']);
                $this->metrics['errors']++;
                return null;
            }
            // Preserve this response, but pause subsequent requests when a bucket is exhausted.
            foreach ($this->metrics['rate_headers'] as $name => $remaining) {
                if (!str_starts_with($name, 'x-ratelimit-remaining') || $remaining !== 0) continue;
                $reset = $this->metrics['rate_headers'][str_replace('remaining', 'reset', $name)] ?? null;
                $seconds = $reset && $reset > time() ? $reset - time() : ($reset && $reset <= 86400 ? $reset : 60);
                $this->cooldown($cache, max(1, $seconds));
            }
            if (!$response->successful() || !is_array($results = $response->json('results'))) {
                $this->metrics['errors']++;
                $this->cooldown($cache, 30);
                return null;
            }
            $cache->put($key, $results, $results ? config('design_images.cache_seconds', 86400) : config('design_images.failure_cache_seconds', 300));
            return $results;
        } catch (Throwable) {
            $this->metrics['errors']++;
            $this->cooldown($cache, 30);
            return null;
        } finally {
            $lock->release();
        }
    }

    public static function retrySeconds(?string $header, ?int $now = null): int
    {
        $now ??= time();
        if ($header !== null && ctype_digit(trim($header))) return max(1, (int) trim($header));
        $date = $header ? strtotime($header) : false;
        return $date !== false ? max(1, $date - $now) : 300;
    }

    /** Only numeric rate-limit metadata is exposed. Never include auth headers or bodies. */
    public static function rateHeaders($response): array
    {
        $headers = [];
        foreach ($response->headers() as $name => $values) {
            $name = strtolower($name);
            $value = trim((string) ($values[0] ?? ''));
            if (preg_match('/^x-ratelimit-(?:limit|remaining|reset)(?:-[a-z0-9_-]+)?$/D', $name)
                && preg_match('/^\d{1,12}$/D', $value)) $headers[$name] = (int) $value;
        }
        return $headers;
    }

    private function cooldown($cache, int $seconds): void
    {
        $until = time() + $seconds;
        $lock = $cache->lock('openverse:cooldown-lock', 5);
        try {
            $lock->block(3);
            $until = max($until, (int) $cache->get('openverse:cooldown', 0));
            $cache->put('openverse:cooldown', $until, max(1, $until - time()));
        } catch (Throwable) {
            $cache->add('openverse:cooldown', $until, $seconds);
        } finally {
            $lock->release();
        }
    }

    private function token($cache): ?string
    {
        $id = config('design_images.client_id');
        $secret = config('design_images.client_secret');
        if (!$id || !$secret) return null;
        $key = 'openverse:token:'.hash('sha256', $id.'|'.$secret);
        if (is_string($token = $cache->get($key))) return $token;
        $lock = $cache->lock($key.':lock', 15);
        try {
            $lock->block(5);
            if (is_string($token = $cache->get($key))) return $token;
            if ($cache->has('openverse:cooldown')) return null;
            $this->metrics['auth_requests']++;
            $response = Http::asForm()->acceptJson()
                ->connectTimeout(3)->timeout(7)->withoutRedirecting()
                ->post('https://api.openverse.org/v1/auth_tokens/token/', [
                    'grant_type' => 'client_credentials', 'client_id' => $id, 'client_secret' => $secret,
                ]);
            $this->metrics['auth_status'] = $response->status();
            if ($response->status() === 429) $this->cooldown($cache, self::retrySeconds($response->header('Retry-After')));
            $token = $response->json('access_token');
            if (!$response->successful() || !is_string($token) || $token === '') {
                $this->cooldown($cache, 60);
                return null;
            }
            $cache->put($key, $token, max(1, (int) $response->json('expires_in', 3600) - 60));
            return $token;
        } catch (Throwable) {
            $this->cooldown($cache, 60);
            return null;
        } finally { $lock->release(); }
    }

    private function admit($cache): bool
    {
        $lock = $cache->lock('openverse:traffic-lock', 5);
        try {
            $lock->block(2);
            if ($cache->has('openverse:cooldown')) return false;
            $minute = 'openverse:minute:'.gmdate('YmdHi');
            $day = 'openverse:day:'.gmdate('Ymd');
            $m = (int) $cache->get($minute, 0);
            $d = (int) $cache->get($day, 0);
            if ($m >= config('design_images.requests_per_minute', 12)
                || $d >= config('design_images.requests_per_day', 120)) return false;
            $cache->put($minute, $m + 1, 120);
            $cache->put($day, $d + 1, 172800);
            return true;
        } catch (LockTimeoutException) {
            return false;
        } finally { $lock->release(); }
    }
}
