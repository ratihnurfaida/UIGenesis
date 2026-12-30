<?php
// Mengelola gambar Openverse dan aset lokal.

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Throwable;

final class OpenverseImages
{
    private array $usedImages = [];
    private array $metrics = ['openverse' => 0, 'local' => 0, 'unresolved' => 0, 'not_needed' => 0];
    private OpenverseClient $client;

    // Menyiapkan dependensi yang diperlukan.
    public function __construct(?OpenverseClient $client = null)
    {
        $this->client = $client ?? new OpenverseClient();
    }

    public function metrics(): array { return $this->metrics; }
    public function searchMetrics(): array { return $this->client->metrics(); }

    /** Resolve a locally owned image first, then search, then configured local assets. */
    public function resolve(array $context, string $user, ?string $existing = null): ?array
    {
        if (!self::wantsImage($context)) { $this->metrics['not_needed']++;
        return null; }
        if ($existing && ($owned = $this->owned($existing, $user))) {
            $this->metrics[$owned['source']] = ($this->metrics[$owned['source']] ?? 0) + 1;
            return $owned;
        }
        $query = self::query($context);
        $shape = in_array($context['image_shape'] ?? null, ['wide', 'square', 'tall'], true)
            ? $context['image_shape'] : self::shape((string) ($context['page'] ?? ''));
        if (config('design_images.search_enabled', true) && $query !== '') {
            foreach (['cc0', 'by'] as $license) {
                $candidates = $this->search($query, $shape, $license);
                usort($candidates, fn ($a, $b) => (int) isset($this->usedImages[$a['id'] ?? ''])
                    <=> (int) isset($this->usedImages[$b['id'] ?? '']));
                foreach (array_slice($candidates, 0, 5) as $candidate) {
                    try { $asset = $this->store($candidate, $user, $shape); }
                    catch (Throwable) { $asset = null; }
                    if ($asset) {
                        $this->usedImages[$candidate['id'] ?? $candidate['url']] = true;
                        $this->metrics['openverse']++;
                        return $asset;
                    }
                }
            }
        }
        $topic = self::topic($context);
        $assets = config('design_images.local_assets', []);
        if ($topic) usort($assets, fn ($a, $b) =>
            $this->localScore($b, $topic, $context) <=> $this->localScore($a, $topic, $context));
        foreach ($assets as $asset) {
            if (!is_array($asset) || empty($asset['license']) || empty($asset['path'])
                || (!in_array($topic, $asset['categories'] ?? [], true)
                    && !in_array($context['category'] ?? '', $asset['categories'] ?? [], true))) continue;
            $relative = $asset['path'];
            if (!preg_match('~^assets/licensed-images/[a-zA-Z0-9_./-]+\.(?:jpg|jpeg|png|webp|svg)$~D', $relative)
                || str_contains($relative, '..') || !is_file(public_path($relative))) continue;
            $this->usedImages[$relative] = true;
            $this->metrics['local']++;
            return ['url' => url($relative), 'source' => 'local', 'metadata' => $asset];
        }
        $this->metrics['unresolved']++;
        return null;
    }

    private function localScore(array $asset, string $topic, array $context): int
    {
        $path = $asset['path'] ?? '';
        $specific = in_array($topic, $asset['categories'] ?? [], true);
        $category = in_array($context['category'] ?? '', $asset['categories'] ?? [], true);
        return ($specific ? 10 : ($category ? 3 : 0)) - (isset($this->usedImages[$path]) ? 5 : 0);
    }

    public static function needsImage(string $page): bool
    {
        return !preg_match('/\b(checkout|cart|keranjang|pembayaran|payment|login|register|sign.?in|sign.?up|password|dashboard|settings|pengaturan|form|konfirmasi|confirmation)\b/i', $page);
    }

    public static function wantsImage(array $context): bool
    {
        return self::needsImage((string) ($context['page'] ?? ''))
            && strtolower(trim((string) ($context['prompt'] ?? ''))) !== 'none'
            && !preg_match('/\b(dashboard|analytics|admin panel|panel admin)\b/i', (string) ($context['app_name'] ?? ''));
    }

    public static function topic(array $context): string
    {
        $name = strtolower((string) ($context['app_name'] ?? ''));
        foreach ([
            'coffee' => '/coffee|kopi|cafe|kafe|barista/',
            'fashion' => '/fashion|pakaian|clothing|boutique|butik/',
            'travel' => '/travel|wisata|tourism|destinasi|hotel/',
            'restaurant' => '/restaurant|restoran|kuliner|dining|food|makanan/',
            'education' => '/sekolah|school|education|pendidikan|kursus|belajar|learning/',
            'wellness' => '/fitness|yoga|gym|wellness|beauty|skincare|kosmetik|kecantikan/',
            'portfolio' => '/portfolio|portofolio|photograph|fotografi|kamera|camera/',
        ] as $topic => $pattern) if (preg_match($pattern, $name)) return $topic;
        return match ($context['category'] ?? '') {
            'food' => 'restaurant', 'commerce' => 'commerce', 'education' => 'education',
            'wellness' => 'wellness', 'portfolio' => 'portfolio', 'content' => 'content', default => '',
        };
    }

    public static function shape(string $page): string
    {
        return preg_match('/\b(product|produk|detail|gallery|galeri|card|katalog|catalog)\b/i', $page) ? 'square' : 'wide';
    }

    public static function shapeForPage(array $page): string
    {
        $default = self::shape((string) ($page['name'] ?? ''));
        if (!class_exists(\DOMDocument::class) || empty($page['html'])) return $default;
        $previous = libxml_use_internal_errors(true);
        try {
            $dom = new \DOMDocument();
            if (!$dom->loadHTML((string) $page['html'], LIBXML_NONET)) return $default;
            $image = $dom->getElementsByTagName('img')->item(0);
            for ($node = $image; $node instanceof \DOMElement; $node = $node->parentNode) {
                $class = strtolower($node->getAttribute('class'));
                if (preg_match('~(?:aspect-portrait|portrait-frame|vertical-frame|aspect-\[(?:3/4|4/5|2/3)\])~', $class)) return 'tall';
                if (preg_match('~(?:aspect-square|square-frame|aspect-\[1/1\])~', $class)) return 'square';
                if (preg_match('~(?:aspect-video|wide-frame|landscape-frame|aspect-\[16/9\])~', $class)) return 'wide';
            }
            return $default;
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }
    }

    private static function matchesShape(float $ratio, string $shape): bool
    {
        return match ($shape) {
            'wide' => $ratio >= 1.15,
            'square' => $ratio >= .65 && $ratio <= 1.65,
            'tall' => $ratio >= .45 && $ratio <= .9,
            default => false,
        };
    }

    public static function query(array $context): string
    {
        $name = strtolower((string) ($context['app_name'] ?? ''));
        $subjects = [
            '/coffee|kopi|cafe|kafe|barista/' => 'coffee cafe',
            '/fashion|pakaian|clothing|boutique|butik/' => 'fashion clothing',
            '/travel|wisata|tourism|destinasi|hotel/' => 'travel destination',
            '/sekolah|school|education|pendidikan|kursus|belajar|learning/' => 'classroom learning',
            '/beauty|skincare|kosmetik|kecantikan/' => 'skincare cosmetics',
            '/fitness|yoga|gym|wellness/' => 'fitness wellness',
            '/restaurant|restoran|kuliner|food|makanan/' => 'restaurant food',
            '/photograph|fotografi|kamera|camera/' => 'photography camera',
        ];
        foreach ($subjects as $pattern => $subject) {
            if (preg_match($pattern, $name)) {
                $prompt = strtolower((string) ($context['prompt'] ?? ''));
                $details = ['espresso', 'latte', 'barista', 'pastry', 'interior', 'jacket', 'dress',
                    'mountain', 'beach', 'classroom', 'students', 'pasta', 'salad', 'workspace'];
                $detail = '';
                foreach ($details as $word) {
                    if (preg_match('/\b'.preg_quote($word, '/').'\b/', $prompt) && !str_contains($subject, $word)) {
                        $detail = ' '.$word;
                        break;
                    }
                }
                $role = preg_match('/product|produk|detail|catalog|katalog/i', (string) ($context['page'] ?? ''))
                    ? ' product' : '';
                return $subject.$detail.$role;
            }
        }
        $prompt = preg_replace('/[^a-zA-Z0-9\s-]/', ' ', (string) ($context['prompt'] ?? ''));
        $words = preg_split('/\s+/', strtolower(trim($prompt)), -1, PREG_SPLIT_NO_EMPTY);
        $stop = ['a', 'an', 'the', 'of', 'in', 'on', 'with', 'and', 'for', 'to', 'high', 'quality', 'beautiful', 'professional', 'image', 'photo', 'photograph', 'photography', 'wide', 'angle', 'no', 'text', 'logo', 'logos', 'realistic', 'detailed', 'lighting', 'style', 'cinematic', 'showing', 'featuring', 'clean', 'modern', 'editorial', 'hero', 'scene', 'matching', 'app', 'category', 'soft', 'natural', 'uncluttered', 'composition', 'visual', 'none'];
        $words = array_values(array_unique(array_filter($words ?: [], static fn ($word) => strlen($word) > 2 && !in_array($word, $stop, true))));
        if ($words && $words !== ['none']) return implode(' ', array_slice($words, 0, 5));
        return match ($context['category'] ?? '') {
            'food' => 'food cafe dining', 'commerce' => 'retail product display',
            'education' => 'students learning classroom', 'wellness' => 'wellness studio',
            'portfolio' => 'creative studio workspace', 'content' => 'editorial workspace',
            default => '',
        };
    }

    private function search(string $query, string $shape, string $license): array
    {
        $raw = $this->client->search($query, $shape, $license);
        $results = [];
        foreach ($raw ?? [] as $rank => $item) {
            if (!is_array($item) || !self::validLicense($item, $license)
                || ($item['mature'] ?? null) !== false || !empty($item['unstable__sensitivity'])
                || !self::httpsUrl($item['url'] ?? null) || !self::httpsUrl($item['foreign_landing_url'] ?? null)
                || !self::relevant($query, $item)) continue;
            $w = (int) ($item['width'] ?? 0);
            $h = (int) ($item['height'] ?? 0);
            if ($w < 640 || $h < 480 || $w * $h > 80_000_000) continue;
            $ratio = $w / $h;
            if (!self::matchesShape($ratio, $shape)) continue;
            $targetRatio = match ($shape) { 'wide' => 1.6, 'tall' => .75, default => 1.0 };
            $results[] = ['item' => $item,
                'score' => $rank + abs(log($ratio / $targetRatio)) * 3 - min($w * $h / 2_000_000, 2)];
        }
        usort($results, static fn ($a, $b) => $a['score'] <=> $b['score']);
        return array_column($results, 'item');
    }

    public static function httpsUrl(mixed $url): bool
    {
        if (!is_string($url) || strlen($url) > 2048 || !filter_var($url, FILTER_VALIDATE_URL)) return false;
        $parts = parse_url($url);
        return ($parts['scheme'] ?? '') === 'https' && !empty($parts['host'])
            && !isset($parts['user']) && !isset($parts['pass']);
    }

    public static function relevant(string $query, array $item): bool
    {
        $tags = array_map(static fn ($tag) => is_array($tag) ? ($tag['name'] ?? '') : (is_string($tag) ? $tag : ''),
            is_array($item['tags'] ?? null) ? $item['tags'] : []);
        $description = strtolower((string) ($item['title'] ?? '').' '.implode(' ', $tags));
        $words = preg_split('/\s+/', strtolower($query), -1, PREG_SPLIT_NO_EMPTY);
        $generic = ['product', 'display', 'studio', 'workspace', 'modern', 'destination', 'learning', 'food'];
        $anchors = array_values(array_filter($words, static fn ($word) => strlen($word) >= 4 && !in_array($word, $generic, true)));
        if (!$anchors) $anchors = array_filter($words, static fn ($word) => strlen($word) >= 4);
        foreach ($anchors as $word) {
            $stem = strlen($word) > 5 && str_ends_with($word, 's') ? substr($word, 0, -1) : $word;
            if (preg_match('/\b'.preg_quote($stem, '/').'(?:s|es)?\b/i', $description)) return true;
        }
        return false;
    }

    // Memeriksa lisensi gambar yang diizinkan.
    public static function validLicense(array $item, string $license): bool
    {
        if (strtolower((string) ($item['license'] ?? '')) !== $license) return false;
        $url = strtolower(rtrim((string) ($item['license_url'] ?? ''), '/'));
        if ($license === 'cc0') return preg_match('~^https://creativecommons\.org/publicdomain/zero/1\.0(?:/deed(?:\.[a-z-]+)?)?$~D', $url) === 1;
        return $license === 'by' && preg_match('~^https://creativecommons\.org/licenses/by/(?:2\.0|2\.5|3\.0|4\.0)(?:/deed(?:\.[a-z-]+)?)?$~D', $url)
            && is_string($item['creator'] ?? null) && trim($item['creator']) !== '';
    }

    // Memvalidasi dan menyimpan data baru.
    private function store(array $item, string $user, string $shape): ?array
    {
        $owner = substr(hash('sha256', $user), 0, 16);
        $id = hash('sha256', (string) ($item['id'] ?? $item['url']));
        $cache = Cache::store(config('design_images.cache_store', 'file'));
        $lock = $cache->lock('openverse:asset:'.$owner.':'.$id, 60);
        if (!$lock->get()) return null;
        try {
            $index = 'openverse:stored:'.$owner.':'.$id;
            if (is_string($path = $cache->get($index)) && ($asset = $this->owned($path, $user))) {
                $meta = $asset['metadata'];
                if (self::matchesShape(($meta['width'] ?? 0) / max(1, $meta['height'] ?? 0), $shape)) return $asset;
            }
            // The files outlive a cache eviction or a cache-store change.
            foreach (['jpg', 'png', 'webp'] as $extension) {
                $path = 'generated-openverse/'.$owner.'/'.$id.'.'.$extension;
                if ($asset = $this->owned($path, $user)) {
                    $meta = $asset['metadata'];
                    $ratio = ($meta['width'] ?? 0) / max(1, $meta['height'] ?? 0);
                    if (self::matchesShape($ratio, $shape)) {
                        $cache->put($index, $path, 31536000);
                        return $asset;
                    }
                }
            }
            if ($cache->has('openverse:bad:'.$id)) return null;
            $image = app(SafeImageDownloader::class)->download($item['url']);
            $ratio = $image ? $image['width'] / max(1, $image['height']) : 0;
            if (!$image || $image['width'] < ($shape === 'wide' ? 800 : 640) || $image['height'] < 480
                || !self::matchesShape($ratio, $shape)) {
                $cache->put('openverse:bad:'.$id, true, config('design_images.failure_cache_seconds', 300));
                return null;
            }
            $relative = 'generated-openverse/'.$owner.'/'.$id.'.'.$image['extension'];
            $file = public_path($relative);
            File::ensureDirectoryExists(dirname($file));
            if (File::put($file, $image['bytes'], true) === false) return null;
            $metadata = array_intersect_key($item, array_flip(['id', 'title', 'creator', 'creator_url', 'foreign_landing_url', 'url', 'license', 'license_version', 'license_url', 'provider', 'source', 'attribution']));
            $metadata['width'] = $image['width'];
            $metadata['height'] = $image['height'];
            $metaFile = storage_path('app/private/design-image-metadata/'.$owner.'/'.$id.'.json');
            File::ensureDirectoryExists(dirname($metaFile));
            if (File::put($metaFile, json_encode($metadata, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE), true) === false) return null;
            $cache->put($index, $relative, 31536000);
            return ['url' => url($relative), 'source' => 'openverse', 'metadata' => $metadata];
        } catch (Throwable) { return null; }
        finally { $lock->release(); }
    }

    public function owned(string $url, string $user): ?array
    {
        $path = ltrim((string) (parse_url($url, PHP_URL_PATH) ?: $url), '/');
        foreach (config('design_images.local_assets', []) as $asset) {
            if (($asset['path'] ?? null) === $path && !empty($asset['license'])
                && str_starts_with($path, 'assets/licensed-images/') && !str_contains($path, '..')
                && is_file(public_path($path))) {
                return ['url' => url($path), 'source' => 'local', 'metadata' => $asset];
            }
        }
        $owner = substr(hash('sha256', $user), 0, 16);
        if (preg_match('~^generated-openverse/'.preg_quote($owner, '~').'/([a-f0-9]{64})\.(jpg|png|webp)$~D', $path, $m)) {
            $meta = storage_path('app/private/design-image-metadata/'.$owner.'/'.$m[1].'.json');
            if (!is_file(public_path($path)) || !is_file($meta)) return null;
            $data = json_decode((string) file_get_contents($meta), true);
            if (!is_array($data)) return null;
            return ['url' => url($path), 'source' => 'openverse', 'metadata' => $data];
        }
        if (preg_match('~^generated-ai/'.preg_quote($owner, '~').'/[a-f0-9]{16}/page-[0-9]+\.jpg$~D', $path)
            || (preg_match('~^uploads/uigenesis/'.preg_quote($user, '~').'/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$~D', $path))) {
            return is_file(public_path($path)) ? ['url' => url($path),
                'source' => 'project',
                'metadata' => []] : null;
        }
        return null;
    }
}
