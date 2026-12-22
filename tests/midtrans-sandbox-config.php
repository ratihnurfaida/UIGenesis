<?php

// Standalone configuration test. No Laravel bootstrap or environment file is loaded.
$fakeEnvironment = [];

function env(string $name, mixed $default = null): mixed
{
    global $fakeEnvironment;

    return $fakeEnvironment[$name] ?? $default;
}

require __DIR__.'/../app/Support/MidtransSandboxConfig.php';

use App\Support\MidtransSandboxConfig;

function check(bool $condition, string $description): void
{
    if (!$condition) {
        throw new RuntimeException($description);
    }
    echo "PASS {$description}\n";
}

$settings = require __DIR__.'/../config/midtrans.php';
check($settings['server_key'] === null && $settings['signature_secret_key'] === null, 'Default credentials are empty');
check($settings['is_production'] === false, 'Production defaults to false');
check(MidtransSandboxConfig::coreApiBaseUrl($settings) === 'https://api.sandbox.midtrans.com', 'Sandbox endpoint');

$fakeEnvironment = [
    'MIDTRANS_SERVER_KEY' => 'test-server-placeholder',
    'MIDTRANS_SIGNATURE_SECRET_KEY' => 'test-signature-placeholder',
    'MIDTRANS_IS_PRODUCTION' => 'false',
];
$settings = require __DIR__.'/../config/midtrans.php';
check($settings['server_key'] === $fakeEnvironment['MIDTRANS_SERVER_KEY'] &&
    $settings['signature_secret_key'] === $fakeEnvironment['MIDTRANS_SIGNATURE_SECRET_KEY'], 'Fake credentials mapped separately');
check(MidtransSandboxConfig::coreApiBaseUrl($settings) === 'https://api.sandbox.midtrans.com', 'False string accepted');

foreach ([true, 'true', 'invalid'] as $mode) {
    try {
        MidtransSandboxConfig::coreApiBaseUrl([...$settings, 'is_production' => $mode]);
        throw new RuntimeException('Production or invalid mode was accepted');
    } catch (LogicException) {
        check(true, 'Unsafe mode rejected');
    }
}

try {
    MidtransSandboxConfig::coreApiBaseUrl([...$settings, 'core_api_base_url' => 'https://api.midtrans.com']);
    throw new RuntimeException('Non-sandbox endpoint was accepted');
} catch (LogicException) {
    check(true, 'Non-sandbox endpoint rejected');
}
