<?php
// Menguji pencarian gambar Openverse.

namespace Tests\Unit;

use App\Services\OpenverseClient;
use Illuminate\Cache\CacheManager;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\Client\Factory;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\Support\IsolatedConfigTestCase;

require_once __DIR__.'/../Support/IsolatedConfigTestCase.php';

final class OpenverseClientTest extends IsolatedConfigTestCase
{
    // Menyiapkan lingkungan pengujian.
    protected function setUp(): void
    {
        parent::setUp();
        config(['cache.default' => 'array', 'cache.stores.array' => ['driver' => 'array'],
            'design_images.cache_store' => 'array', 'design_images.client_id' => null,
            'design_images.client_secret' => null, 'design_images.requests_per_minute' => 12,
            'design_images.requests_per_day' => 120]);
        Cache::swap(new CacheManager(app()));
        Http::swap(new Factory());
    }

    // Hasil dan pencarian kosong disimpan berdasarkan kata kunci yang dinormalisasi.
    public function test_search_caches_results_and_empty_results(): void
    {
        $calls = 0;
        Http::fake(function ($request) use (&$calls) {
            $calls++;
            return Http::response(['results' => $calls === 1 ? [['id' => 'image-1']] : []], 200);
        });
        $client = new OpenverseClient();
        self::assertSame([['id' => 'image-1']], $client->search('coffee  cafe', 'wide', 'cc0'));
        self::assertSame([['id' => 'image-1']], $client->search(' COFFEE cafe ', 'wide', 'cc0'));
        self::assertSame([], $client->search('fashion', 'square', 'by'));
        self::assertSame([], $client->search('fashion', 'square', 'by'));
        self::assertSame(2, $calls);
        self::assertSame(2, $client->metrics()['hits']);
        self::assertSame(2, $client->metrics()['misses']);
    }

    // OAuth dipakai ulang dan header nonbatas tidak masuk metrik.
    public function test_authenticated_search_reuses_token_without_exposing_it(): void
    {
        config(['design_images.client_id' => 'fixture-id', 'design_images.client_secret' => 'fixture-secret']);
        $auth = 0;
        $search = 0;
        Http::fake(function ($request) use (&$auth, &$search) {
            if (str_contains($request->url(), '/auth_tokens/token/')) {
                $auth++;
                return Http::response(['access_token' => 'fixture-token', 'expires_in' => 3600]);
            }
            $search++;
            self::assertTrue($request->hasHeader('Authorization', 'Bearer fixture-token'));
            return Http::response(['results' => []], 200, ['X-RateLimit-Remaining-Minute' => '9',
                'Secret' => 'hidden']);
        });
        $client = new OpenverseClient();
        self::assertSame([], $client->search('coffee', 'wide', 'cc0'));
        self::assertSame([], $client->search('fashion', 'wide', 'cc0'));
        self::assertSame(1, $auth);
        self::assertSame(2, $search);
        self::assertSame(2, $client->metrics()['authenticated_requests']);
        self::assertSame(['x-ratelimit-remaining-minute' => 9], $client->metrics()['rate_headers']);
    }

    public function test_rate_limit_blocks_following_search_without_another_request(): void
    {
        $calls = 0;
        Http::fake(function () use (&$calls) { $calls++; return Http::response([], 429, ['Retry-After' => '42']); });
        $client = new OpenverseClient();
        self::assertNull($client->search('coffee', 'wide', 'cc0'));
        self::assertNull($client->search('fashion', 'wide', 'cc0'));
        self::assertSame(1, $calls);
        self::assertSame(42, $client->metrics()['retry_seconds']);
        self::assertSame(1, $client->metrics()['blocked']);
    }

    public function test_exhausted_header_preserves_current_result_then_pauses(): void
    {
        Http::fake(fn () => Http::response(['results' => [['id' => 'one']]], 200,
            ['X-RateLimit-Remaining-Minute' => '0', 'X-RateLimit-Reset-Minute' => '60']));
        $client = new OpenverseClient();
        self::assertSame([['id' => 'one']], $client->search('coffee', 'wide', 'cc0'));
        self::assertNull($client->search('fashion', 'wide', 'cc0'));
        self::assertSame(1, $client->metrics()['requests']);
    }

    public function test_missing_or_failed_auth_never_falls_back_to_anonymous(): void
    {
        config(['design_images.client_id' => 'fixture-id']);
        Http::fake(fn () => Http::response([], 401));
        $client = new OpenverseClient();
        self::assertNull($client->search('coffee', 'wide', 'cc0'));
        self::assertSame(0, $client->metrics()['requests']);
        config(['design_images.client_secret' => 'fixture-secret']);
        self::assertNull($client->search('fashion', 'wide', 'cc0'));
        self::assertSame(1, $client->metrics()['auth_requests']);
        self::assertSame(401, $client->metrics()['auth_status']);
        self::assertSame(0, $client->metrics()['requests']);
    }

    public function test_invalid_response_and_local_limit_fail_closed(): void
    {
        config(['design_images.requests_per_minute' => 1]);
        Http::fake(fn () => Http::response(['unexpected' => true], 200));
        $client = new OpenverseClient();
        self::assertNull($client->search('coffee', 'wide', 'cc0'));
        self::assertNull($client->search('fashion', 'wide', 'cc0'));
        self::assertSame(1, $client->metrics()['errors']);
        self::assertSame(1, $client->metrics()['blocked']);
        Cache::store('array')->forget('openverse:cooldown');
        self::assertNull($client->search('travel', 'wide', 'cc0'));
        self::assertSame(1, $client->metrics()['requests']);
    }

    public function test_transport_exception_returns_null_and_starts_cooldown(): void
    {
        Http::fake(fn () => throw new \RuntimeException('fixture timeout'));
        $client = new OpenverseClient();
        self::assertNull($client->search('coffee', 'wide', 'cc0'));
        self::assertTrue(Cache::store('array')->has('openverse:cooldown'));
        self::assertSame(1, $client->metrics()['errors']);
    }

    public function test_auth_transport_failure_blocks_search(): void
    {
        config(['design_images.client_id' => 'fixture-id', 'design_images.client_secret' => 'fixture-secret']);
        Http::fake(fn () => throw new \RuntimeException('fixture timeout'));
        $client = new OpenverseClient();
        self::assertNull($client->search('coffee', 'wide', 'cc0'));
        self::assertSame(1, $client->metrics()['auth_requests']);
        self::assertSame(0, $client->metrics()['requests']);
        self::assertTrue(Cache::store('array')->has('openverse:cooldown'));
    }

    public function test_unavailable_cache_fails_closed(): void
    {
        Cache::swap(new class {
            // Memvalidasi dan menyimpan data baru.
            public function store(string $name): never { throw new \RuntimeException('fixture cache unavailable'); }
        });
        $client = new OpenverseClient();
        self::assertNull($client->search('coffee', 'wide', 'cc0'));
        self::assertSame(1, $client->metrics()['errors']);
        self::assertSame(0, $client->metrics()['requests']);
    }

    public function test_contended_search_lock_does_not_call_provider(): void
    {
        Cache::swap(new class {
            // Memvalidasi dan menyimpan data baru.
            public function store(string $name): object
            {
                return new class {
                    public function get(string $key): mixed { return null; }
                    public function lock(string $key, int $seconds): object
                    {
                        return new class {
                            public function block(int $seconds): never { throw new LockTimeoutException(); }
                        };
                    }
                };
            }
        });
        $client = new OpenverseClient();
        self::assertNull($client->search('coffee', 'wide', 'cc0'));
        self::assertSame(1, $client->metrics()['blocked']);
        self::assertSame(0, $client->metrics()['requests']);
    }

    public function test_retry_after_parses_seconds_dates_and_invalid_headers(): void
    {
        self::assertSame(1, OpenverseClient::retrySeconds('0', 1000));
        self::assertSame(25, OpenverseClient::retrySeconds('25', 1000));
        self::assertSame(30, OpenverseClient::retrySeconds(gmdate(DATE_RFC7231, 1030), 1000));
        self::assertSame(300, OpenverseClient::retrySeconds('invalid', 1000));
        self::assertSame(300, OpenverseClient::retrySeconds(null, 1000));
    }
}
