<?php
// Menampilkan riwayat aktivitas pengguna.

namespace App\Http\Controllers;

use App\Support\ReadableCode;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ActivityController
{
    // Memvalidasi dan menyimpan data baru.
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:palettes,mockups,exports'],
            'project_id' => ['nullable', 'string', 'regex:/^PRJ-[0-9]{6,}$/'],
            'metadata' => ['nullable', 'array', 'max:10'],
        ]);
        $userId = (string) $request->session()->get('uig_user_id', '');
        $projectId = $data['project_id'] ?? null;
        if ($projectId && !DB::table('projects')->where('id', $projectId)->where('user_id', $userId)->exists()) $projectId = null;
        DB::table('activity_logs')->insert([
            'user_id' => $userId,
            'project_id' => $projectId,
            'action' => match ($data['type']) {
                'palettes' => 'palette_generated',
                'mockups' => 'mockup_generated',
                default => 'export_created',
            },
            'metadata' => json_encode($data['metadata'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'created_at' => now(),
        ]);
        if ($data['type'] === 'exports' && $projectId && in_array($data['metadata']['export_type'] ?? null, ['html', 'json'], true)) {
            $exportId = ReadableCode::nextId('exports');
            DB::table('exports')->insert([
                'id' => $exportId,
                'user_id' => $userId,
                'project_id' => $projectId,
                'export_type' => $data['metadata']['export_type'],
                'file_name' => mb_substr((string) ($data['metadata']['file_name'] ?? 'uigenesis-export'), 0, 150),
                'file_path' => null,
                'status' => 'success',
                'created_at' => now(),
            ]);
        }
        return response()->json(['ok' => true]);
    }
}
