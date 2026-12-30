<?php
// Menguji perilaku beberapa draft.

namespace Tests\Unit;

use App\Support\MultipleDraftManager;
use App\Support\ReadableCode;
use JsonException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class MultipleDraftBehaviorTest extends TestCase
{
    public static function references(): array
    {
        return [
            'no reference' => [[], null, null],
            'empty references' => [['editingId' => '', 'state' => ['projectId' => '']], '', null],
            'explicit reference' => [[], 'PRJ-000123', 'PRJ-000123'],
            'state reference' => [['state' => ['projectId' => 'PRJ-000456']], null, 'PRJ-000456'],
            'matching references' => [['editingId' => 'PRJ-000123',
            'state' => ['projectId' => 'PRJ-000123']], 'PRJ-000123', 'PRJ-000123'],
        ];
    }

    #[DataProvider('references')]
    public function test_project_reference_resolves_consistent_ids(array $payload, ?string $explicit, ?string $expected): void
    {
        self::assertSame($expected, MultipleDraftManager::projectReference($payload, $explicit));
    }

    public function test_unlinked_project_does_not_require_a_database(): void
    {
        self::assertNull(MultipleDraftManager::project('fixture', null));
    }

    public function test_matching_revision_leaves_draft_unchanged(): void
    {
        $draft = (object) ['id' => 12, 'revision' => '3'];
        MultipleDraftManager::checkRevision($draft, 3);
        self::assertSame('3', $draft->revision);
    }

    public function test_format_preserves_json_types_and_metadata(): void
    {
        $draft = (object) [
            'id' => '12', 'project_id' => 'PRJ-000123', 'revision' => '4',
            'payload' => '{"state":{"locks":{},"pages":[],"title":"  Halo  "}}',
            'created_at' => '2026-01-01 10:00:00', 'updated_at' => '2026-01-02 10:00:00',
        ];
        $formatted = MultipleDraftManager::format($draft);
        self::assertSame(12, $formatted['draft_id']);
        self::assertSame('PRJ-000123', $formatted['project_id']);
        self::assertSame(4, $formatted['revision']);
        self::assertInstanceOf(\stdClass::class, $formatted['payload']['state']->locks);
        self::assertSame([], $formatted['payload']['state']->pages);
        self::assertSame('  Halo  ', $formatted['payload']['state']->title);
        self::assertSame($draft->updated_at, $formatted['updated_at']);
    }

    public function test_format_preserves_unlinked_draft_and_rejects_invalid_json(): void
    {
        $draft = (object) ['id' => 1, 'project_id' => null, 'revision' => 1, 'payload' => '{}',
            'created_at' => 'a', 'updated_at' => 'b'];
        self::assertNull(MultipleDraftManager::format($draft)['project_id']);
        $draft->payload = '{invalid';
        $this->expectException(JsonException::class);
        MultipleDraftManager::format($draft);
    }

    public function test_fingerprint_preserves_nested_types_and_unicode(): void
    {
        $a = ['nested' => (object) ['b' => 2, 'a' => 'é'], 'empty' => (object) []];
        $b = ['empty' => (object) [], 'nested' => (object) ['a' => 'é', 'b' => 2]];
        self::assertSame(MultipleDraftManager::fingerprint($a), MultipleDraftManager::fingerprint($b));
        $b['empty'] = [];
        self::assertNotSame(MultipleDraftManager::fingerprint($a), MultipleDraftManager::fingerprint($b));
        self::assertSame(hash('sha256', '{"a":"é"}'), MultipleDraftManager::fingerprint(['a' => 'é']));
    }

    public function test_fingerprint_rejects_non_encodable_values(): void
    {
        $this->expectException(JsonException::class);
        MultipleDraftManager::fingerprint(['value' => NAN]);
    }

    public function test_unknown_sequence_table_is_rejected_before_database_access(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        ReadableCode::nextId('unknown_table');
    }
}
