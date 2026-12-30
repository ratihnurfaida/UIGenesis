<?php
// Memeriksa konfigurasi Midtrans Sandbox.

namespace App\Support;

use LogicException;

final class MidtransSandboxConfig
{
    public const CORE_API_BASE_URL = 'https://api.sandbox.midtrans.com';

    /** Return the sandbox endpoint only when production mode is disabled. */
    public static function coreApiBaseUrl(array $settings): string
    {
        $production = filter_var($settings['is_production'] ?? false, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

        if ($production !== false || ($settings['core_api_base_url'] ?? null) !== self::CORE_API_BASE_URL) {
            throw new LogicException('Konfigurasi Midtrans harus menggunakan Core API Sandbox.');
        }

        return self::CORE_API_BASE_URL;
    }
}
