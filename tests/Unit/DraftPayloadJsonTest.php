<?php
// Menguji data JSON draft.

namespace Tests\Unit;

use App\Http\Controllers\UserDraftController;
use Illuminate\Http\Request;
use JsonException;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

final class DraftPayloadJsonTest extends TestCase
{
    public function test_json_payload_retains_empty_objects_lists_and_unicode(): void
    {
        $request = Request::create('/', 'PUT', [], [], [], ['CONTENT_TYPE' => 'application/json'],
            '{"payload":{"state":{},"pages":[],"title":"Halo é"}}');
        $method = new ReflectionMethod(UserDraftController::class, 'payloadJson');
        self::assertSame('{"state":{},"pages":[],"title":"Halo é"}', $method->invoke(new UserDraftController(), $request));
    }

    public function test_non_json_and_missing_payload_return_null(): void
    {
        $method = new ReflectionMethod(UserDraftController::class, 'payloadJson');
        $controller = new UserDraftController();
        self::assertNull($method->invoke($controller, Request::create('/', 'POST', ['payload' => 'text'])));
        $request = Request::create('/', 'PUT', [], [], [], ['CONTENT_TYPE' => 'application/json'], '{}');
        self::assertNull($method->invoke($controller, $request));
    }

    public function test_malformed_json_is_rejected(): void
    {
        $request = Request::create('/', 'PUT', [], [], [], ['CONTENT_TYPE' => 'application/json'], '{broken');
        $method = new ReflectionMethod(UserDraftController::class, 'payloadJson');
        $this->expectException(JsonException::class);
        $method->invoke(new UserDraftController(), $request);
    }
}
