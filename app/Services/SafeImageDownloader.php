<?php
// Mengunduh gambar dengan pemeriksaan keamanan.

namespace App\Services;

use GuzzleHttp\Client;
use GuzzleHttp\Handler\CurlHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Psr7\Uri;
use GuzzleHttp\Psr7\UriResolver;
use RuntimeException;
use Throwable;

class SafeImageDownloader
{
    // Menyiapkan dan mengirim ZIP hasil ekspor.
    public function download(string $url): ?array
    {
        // DNS pinning requires cURL. Fail closed if it is unavailable.
        if (!extension_loaded('curl')) return null;
        try {
            $client = new Client(['handler' => HandlerStack::create(new CurlHandler())]);
            $limit = (int) config('design_images.max_bytes', 8_000_000);
            for ($hop = 0; $hop <= 3; $hop++) {
                $uri = new Uri($url);
                $host = strtolower($uri->getHost());
                if ($uri->getScheme() !== 'https' || !$host || $uri->getUserInfo() !== ''
                    || ($uri->getPort() !== null && $uri->getPort() !== 443)
                    || !preg_match('/^(?=.{1,253}$)[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/D', $host)
                    || !str_contains($host, '.') || filter_var($host, FILTER_VALIDATE_IP)) return null;
                $records = @dns_get_record($host, DNS_A | DNS_AAAA);
                $ips = [];
                foreach ($records ?: [] as $record) {
                    $ip = $record['ip'] ?? $record['ipv6'] ?? null;
                    if (!$ip) continue;
                    if (str_contains($ip, ':')) {
                        if (!preg_match('/^[23][0-9a-f]{3}:/i', $ip)
                            || preg_match('/^(?:2001:(?:db8|0|10|20):|2002:)/i', $ip)) return null;
                        continue;
                    }
                    // Pin only public IPv4 addresses.
                    if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)
                        || preg_match('/^(?:0|10|127|169\.254|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])|22[4-9]|23\d|24\d|25[0-5])\./', $ip)) return null;
                    $ips[] = $ip;
                }
                if (!$ips) return null;
                $sink = fopen('php://temp', 'w+b');
                if (!$sink) return null;
                try {
                $response = $client->request('GET', (string) $uri, [
                    'allow_redirects' => false, 'http_errors' => false, 'timeout' => 10,
                    'connect_timeout' => 3, 'sink' => $sink, 'proxy' => '', 'verify' => true,
                    'progress' => static function ($total, $received) use ($limit): void {
                        if ($total > $limit || $received > $limit) throw new RuntimeException('Image exceeds size limit.');
                    },
                    'on_headers' => static function ($response) use ($limit): void {
                        if ((int) $response->getHeaderLine('Content-Length') > $limit) throw new RuntimeException('Image exceeds size limit.');
                    },
                    'headers' => ['Accept' => 'image/jpeg,image/png,image/webp', 'User-Agent' => 'UIGenesis/1.0'],
                    'curl' => [CURLOPT_RESOLVE => [$host.':443:'.$ips[0]], CURLOPT_PROXY => ''],
                ]);
                if (in_array($response->getStatusCode(), [301, 302, 303, 307, 308], true)) {
                    $location = $response->getHeaderLine('Location');
                    if (!$location) return null;
                    $url = (string) UriResolver::resolve($uri, new Uri($location));
                    continue;
                }
                if ($response->getStatusCode() !== 200 || (int) $response->getHeaderLine('Content-Length') > $limit) {
                    return null;
                }
                rewind($sink);
                $bytes = stream_get_contents($sink, $limit + 1);
                return self::inspect($bytes);
                } finally { if (is_resource($sink)) fclose($sink); }
            }
        } catch (Throwable) {
            return null;
        }
        return null;
    }

    public static function inspect(string $bytes): ?array
    {
        if (!$bytes || strlen($bytes) > (int) config('design_images.max_bytes', 8_000_000)) return null;
        $info = @getimagesizefromstring($bytes);
        $extensions = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
        $mimeTypes = [IMAGETYPE_JPEG => 'image/jpeg', IMAGETYPE_PNG => 'image/png', IMAGETYPE_WEBP => 'image/webp'];
        if (!$info || !isset($extensions[$info[2]]) || $info[0] < 320 || $info[1] < 240
            || $info[0] * $info[1] > 20_000_000 || !class_exists(\finfo::class)
            || (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes) !== $mimeTypes[$info[2]]
            || !function_exists('imagecreatefromstring')) return null;
        $image = @imagecreatefromstring($bytes);
        if (!$image) return null;
        imagedestroy($image);
        return ['bytes' => $bytes,
            'extension' => $extensions[$info[2]],
            'width' => $info[0],
            'height' => $info[1]];
    }
}
