<?php
// Menguji validasi draft.

namespace Tests\Unit;

use App\Support\MultipleDraftManager;
use Illuminate\Container\Container;
use Illuminate\Contracts\Routing\ResponseFactory;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Translation\ArrayLoader;
use Illuminate\Translation\Translator;
use Illuminate\Validation\Factory;
use Illuminate\Validation\ValidationException;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\IsolatedConfigTestCase;

require_once __DIR__.'/../Support/IsolatedConfigTestCase.php';

final class MultipleDraftValidationTest extends IsolatedConfigTestCase
{
    // Validator lokal menyediakan pesan validasi Laravel tanpa aplikasi atau database.
    protected function setUp(): void
    {
        parent::setUp();
        $container = Container::getInstance();
        $container->instance('validator', new Factory(new Translator(new ArrayLoader(), 'id'), $container));
        $factory = $this->createStub(ResponseFactory::class);
        $factory->method('json')->willReturnCallback(fn ($data, $status) => new JsonResponse($data, $status));
        $container->instance(ResponseFactory::class, $factory);
    }

    #[DataProvider('invalidReferences')]
    public function test_invalid_project_references_return_field_errors(array $payload, ?string $explicit, string $field): void
    {
        try {
            MultipleDraftManager::projectReference($payload, $explicit);
            self::fail('Referensi seharusnya ditolak.');
        } catch (ValidationException $exception) {
            self::assertArrayHasKey($field, $exception->errors());
        }
    }

    public static function invalidReferences(): array
    {
        return [
            'invalid state' => [['state' => 'wrong'], null, 'payload.state'],
            'numeric reference' => [['editingId' => 123], null, 'project_id'],
            'invalid format' => [[], 'PRJ-12', 'project_id'],
            'different projects' => [['editingId' => 'PRJ-000001'], 'PRJ-000002', 'project_id'],
            'different state' => [['editingId' => 'PRJ-000001',
            'state' => ['projectId' => 'PRJ-000002']], null, 'project_id'],
        ];
    }

    // Konflik revision mengembalikan identitas dan revision server.
    public function test_stale_revision_returns_conflict_with_server_revision(): void
    {
        try {
            MultipleDraftManager::checkRevision((object) ['id' => '7', 'revision' => '4'], 3);
            self::fail('Revision lama seharusnya ditolak.');
        } catch (HttpResponseException $exception) {
            $response = $exception->getResponse();
            self::assertSame(409, $response->getStatusCode());
            self::assertSame(['ok' => false, 'code' => 'draft_conflict',
                'message' => 'Draft telah berubah. Muat versi terbaru sebelum menyimpan.',
                'draft_id' => 7,
                'revision' => 4], json_decode($response->getContent(), true, 512, JSON_THROW_ON_ERROR));
        }
    }
}
