<?php
// Membaca respons dari Cloudflare Workers AI.

namespace App\Support;

use JsonException;

final class WorkersAiResponse
{
    public static function decodeObject(array $payload, string $requiredKey): ?array
    {
        $result = $payload['result'] ?? null;
        $candidates = [
            is_array($result) ? ($result['response'] ?? null) : null,
            is_array($result) ? data_get($result, 'choices.0.message.content') : null,
            is_array($result) ? ($result['content'] ?? null) : null,
            $payload['response'] ?? null,
            data_get($payload, 'choices.0.message.content'),
        ];

        if (is_array($result) && array_key_exists($requiredKey, $result)) {
            return $result;
        }
        if (array_key_exists($requiredKey, $payload)) {
            return $payload;
        }

        foreach ($candidates as $candidate) {
            if (is_array($candidate) && array_key_exists($requiredKey, $candidate)) {
                return $candidate;
            }
            if (!is_string($candidate) || trim($candidate) === '') {
                continue;
            }

            $json = trim(preg_replace('/^```(?:json)?\s*|\s*```$/i', '', $candidate) ?? $candidate);
            $firstBrace = strpos($json, '{');
            $lastBrace = strrpos($json, '}');
            if ($firstBrace !== false && $lastBrace !== false && $lastBrace >= $firstBrace) {
                $json = substr($json, $firstBrace, $lastBrace - $firstBrace + 1);
            }

            try {
                $decoded = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
                if (is_array($decoded) && array_key_exists($requiredKey, $decoded)) {
                    return $decoded;
                }
            } catch (JsonException) {
                // Try the next documented response shape.
            }
        }

        return null;
    }
}
