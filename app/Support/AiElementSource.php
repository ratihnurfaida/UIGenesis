<?php
// Mengambil konteks desain untuk pengeditan AI.

namespace App\Support;

use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

final class AiElementSource
{
    // Mengambil data yang diperlukan dengan pemeriksaan akses.
    public function load(string $user, ?int $draftId, ?string $projectId, ?int $revision, string $page): array
    {
        if (($draftId === null) === ($projectId === null)) throw new InvalidArgumentException('Referensi desain tidak valid.');
        if ($draftId !== null) {
            $draft = MultipleDraftManager::draft($user, $draftId, false);
            if ((int) $draft->revision !== $revision) MultipleDraftManager::conflict('Draft telah berubah. Muat ulang sebelum mengedit.');
            $payload = json_decode($draft->payload, true, 512, JSON_THROW_ON_ERROR);
            $state = $payload['state'] ?? [];
            $version = (int) $draft->revision;
        } else {
            MultipleDraftManager::project($user, $projectId, false);
            $row = DB::table('project_versions')->where('project_id', $projectId)->orderByDesc('version_number')->first(['snapshot', 'version_number']);
            abort_unless($row, 404, 'Versi proyek tidak ditemukan.');
            $state = json_decode($row->snapshot, true, 512, JSON_THROW_ON_ERROR);
            $version = (int) $row->version_number;
        }
        $app = $state['application'] ?? [];
        abort_unless(($app['generationMode'] ?? null) === 'ai' && empty($state['templateReady']), 403, 'Hanya desain AI yang dapat diedit.');
        $pages = $app['aiMockup']['pages'] ?? [];
        $position = null;
        $html = null;
        foreach ($pages as $i => $entry) {
            if (($entry['name'] ?? null) === $page) { $position = $i;
            $html = $entry['html'] ?? null;
            break; }
        }
        if (!is_string($html) || $html === '' || $position === null) throw new InvalidArgumentException('Halaman tidak tersedia.');
        $single = ($app['site_structure'] ?? '') === 'single_page';
        return ['html' => $html, 'version' => $version, 'singleIndex' => $single ? (int) $position : null,
            'namespace' => ($state['type'] ?? 'design').'_'.($single ? 'single' : $page)];
    }
}
