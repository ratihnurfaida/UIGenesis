<?php

namespace Tests\Support;

use RuntimeException;

final class WebhookTestNotificationUrl
{
    public static function validate(?string $url): string
    {
        $parts = is_string($url) ? parse_url($url) : false;
        $host = strtolower($parts['host'] ?? '');
        if (!$parts || ($parts['scheme'] ?? '') !== 'https'
            || !filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME)
            || !str_contains($host, '.') || filter_var($host, FILTER_VALIDATE_IP)
            || str_ends_with($host, '.localhost') || str_ends_with($host, '.local')
            || ($parts['path'] ?? '') !== '/midtrans/sandbox/notification'
            || isset($parts['port']) || isset($parts['user'])
            || isset($parts['pass']) || isset($parts['query']) || isset($parts['fragment'])) {
            throw new RuntimeException('A public HTTPS webhook address is required for live testing.');
        }
        return $url;
    }
}
