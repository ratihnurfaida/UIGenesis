<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StorePaletteController
{
    private const STYLE_NAMES = [
        'modern' => 'Modern',
        'playful' => 'Ceria & ekspresif',
        'elegant' => 'Elegan',
        'natural' => 'Natural',
        'minimal' => 'Minimalis',
    ];

    public function __invoke(Request $request): JsonResponse
    {
        $input = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'style' => ['required', 'in:modern,playful,elegant,natural,minimal'],
            'source' => ['required', 'in:library,ai,custom'],
            'palette_id' => ['nullable', 'integer', 'min:1'],
            'colors' => ['required', 'array'],
            'colors.primary' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'colors.secondary' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'colors.accent' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'colors.background' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'colors.text' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ]);

        $userId = (int) $request->session()->get('uig_user_id');
        $now = now();

        $paletteId = DB::transaction(function () use ($input, $userId, $now): int {
            $styleCode = $input['style'];
            DB::table('design_styles')->insertOrIgnore([
                'code' => $styleCode,
                'name' => self::STYLE_NAMES[$styleCode],
                'description' => 'Gaya desain yang dipilih untuk rekomendasi palet.',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $styleId = DB::table('design_styles')->where('code', $styleCode)->value('id');
            if (!$styleId) {
                throw new \RuntimeException('Gaya desain tidak ditemukan.');
            }

            $paletteName = Str::limit(trim($input['name']), 80, '');
            if ($input['source'] === 'ai' && !empty($input['palette_id'])) {
                $owned = DB::table('palettes')->where('id', $input['palette_id'])->where('user_id', $userId)->where('source', 'ai')->exists();
                if ($owned) return (int) $input['palette_id'];
            }
            $paletteId = $input['source'] === 'library'
                ? DB::table('palettes')->whereNull('user_id')->where('design_style_id', $styleId)
                    ->where('name', $paletteName)->where('source', 'library')->value('id')
                : null;

            if (!$paletteId) {
                $paletteId = DB::table('palettes')->insertGetId([
                    'user_id' => $input['source'] === 'library' ? null : $userId,
                    'design_style_id' => $styleId,
                    'name' => $paletteName,
                    'source' => $input['source'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            $colors = [];
            foreach (['primary', 'secondary', 'accent', 'background', 'text'] as $role) {
                $colors[] = [
                    'palette_id' => $paletteId,
                    'role' => $role,
                    'hex_value' => strtoupper($input['colors'][$role]),
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            foreach ($colors as $color) {
                DB::table('palette_colors')->updateOrInsert(
                    ['palette_id' => $paletteId, 'role' => $color['role']],
                    ['hex_value' => $color['hex_value'], 'created_at' => $now, 'updated_at' => $now],
                );
            }

            return (int) $paletteId;
        });

        return response()->json(['ok' => true, 'palette_id' => $paletteId], 201);
    }
}
