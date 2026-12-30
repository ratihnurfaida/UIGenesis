<?php
// Menguji identitas, revision, dan konflik draft.

namespace Tests\Unit;

use App\Support\MultipleDraftManager;
use PHPUnit\Framework\TestCase;

class MultipleDraftManagerTest extends TestCase
{
    public function test_fingerprint_ignores_object_key_order(): void
    {
        $first = [
            'title' => 'My Website',
            'settings' => (object) [
                'color' => 'indigo',
                'size' => 12,
            ],
        ];

        $second = [
            'settings' => (object) [
                'size' => 12,
                'color' => 'indigo',
            ],
            'title' => 'My Website',
        ];

        $this->assertSame(
            MultipleDraftManager::fingerprint($first),
            MultipleDraftManager::fingerprint($second)
        );
    }

    public function test_fingerprint_preserves_list_order(): void
    {
        $first = ['pages' => ['home', 'about']];
        $second = ['pages' => ['about', 'home']];

        $this->assertNotSame(
            MultipleDraftManager::fingerprint($first),
            MultipleDraftManager::fingerprint($second)
        );
    }

    public function test_fingerprint_detects_content_changes(): void
    {
        $first = ['title' => 'Original Title'];
        $second = ['title' => 'Updated Title'];

        $this->assertNotSame(
            MultipleDraftManager::fingerprint($first),
            MultipleDraftManager::fingerprint($second)
        );
    }
}