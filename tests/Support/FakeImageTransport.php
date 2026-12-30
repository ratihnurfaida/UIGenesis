<?php

namespace App\Services {
    // Hanya dimuat dalam proses PHPUnit terpisah agar resolusi DNS lain tidak terpengaruh.
    function dns_get_record(string $host, int $type): array|false
    {
        return match ($host) {
            'image.example' => [['ip' => '93.184.216.34']],
            'dual.example' => [['ipv6' => '2606:4700:4700::1111'], ['ip' => '93.184.216.34']],
            'private.example' => [['ip' => '127.0.0.1']],
            'ipv6.example' => [['ipv6' => '2001:db8::1']],
            default => false,
        };
    }
}

namespace Tests\Support {
    use GuzzleHttp\Psr7\Response;

    // Tidak membuka koneksi. Meniru sink dan callback transport Guzzle.
    final class FakeImageTransport
    {
        public static array $responses = [];
        public static array $requests = [];

        public function __construct(array $options = []) {}

        public function request(string $method, string $url, array $options): Response
        {
            self::$requests[] = [$method, $url, $options['curl'][CURLOPT_RESOLVE] ?? []];
            if (!self::$responses) throw new \RuntimeException('Fixture respons habis.');
            [$status, $headers, $body] = array_shift(self::$responses);
            $response = new Response($status, $headers, $body);
            $options['on_headers']($response);
            $options['progress'](strlen($body), strlen($body));
            fwrite($options['sink'], $body);
            return $response;
        }
    }
}
