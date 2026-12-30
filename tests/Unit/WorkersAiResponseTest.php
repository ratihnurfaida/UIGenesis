<?php
// Menguji pembacaan respons Cloudflare Workers AI.

namespace Tests\Unit;

use App\Support\WorkersAiResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class WorkersAiResponseTest extends TestCase
{
    public static function responseShapes(): array
    {
        $object = ['pages' => [['name' => 'Home']]];

        return [
            'direct result' => [['result' => $object], $object],
            'direct payload' => [$object, $object],
            'nested response object' => [['result' => ['response' => $object]], $object],
            'nested response JSON' => [['result' => ['response' => '{"pages":[{"name":"Home"}]}']], $object],
            'chat completion' => [['result' => ['choices' => [['message' => ['content' => '{"pages":[{"name":"Home"}]}']]]]], $object],
            'fenced content' => [['result' => ['content' => "```json\n{\"pages\":[{\"name\":\"Home\"}]}\n```"]], $object],
            'prose around JSON' => [['response' => 'Hasil: {"pages":[{"name":"Home"}]} selesai.'], $object],
            'invalid then valid' => [['result' => ['response' => '{broken'],
            'response' => '{"pages":[{"name":"Home"}]}'], $object],
            'missing key' => [['response' => '{"other":1}'], null],
            'invalid JSON' => [['response' => '{broken'], null],
            'empty response' => [['result' => ['response' => '  ']], null],
            'required key may be null' => [['pages' => null], ['pages' => null]],
        ];
    }

    #[DataProvider('responseShapes')]
    public function test_decodes_supported_shapes_and_rejects_unusable_responses(array $input, ?array $expected): void
    {
        self::assertSame($expected, WorkersAiResponse::decodeObject($input, 'pages'));
    }

    public function test_direct_result_takes_precedence_over_other_candidates(): void
    {
        $result = ['pages' => ['Home'], 'response' => '{"pages":["Other"]}'];
        self::assertSame($result, WorkersAiResponse::decodeObject(['result' => $result, 'pages' => []], 'pages'));
    }
}
