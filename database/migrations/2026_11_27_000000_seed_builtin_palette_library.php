<?php
// Menyiapkan palet bawaan UIGenesis.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const LIBRARY = [
        'modern' => [
            'name' => 'Modern',
            'palettes' => [
                ['Nusantara Modern', ['#456b78', '#a8c0bf', '#d28d6e', '#f6f7f5', '#29373a']],
                ['Laut Modern', ['#3e718e', '#9bb9c9', '#e5b278', '#f5f8fa', '#263943']],
                ['Mono Modern', ['#48535c', '#a7adb0', '#c38e77', '#f5f5f2', '#2b2f32']],
            ],
        ],
        'playful' => [
            'name' => 'Ceria & ekspresif',
            'palettes' => [
                ['Sakura Ceria', ['#d6487f', '#ffc0d9', '#7963d8', '#fff7fa', '#402633']],
                ['Senja Ceria', ['#e85d3f', '#ffc675', '#5b69c9', '#fff8f0', '#3d2a25']],
                ['Nusantara Ceria', ['#3c8f86', '#f1b24a', '#e47478', '#f6fcf8', '#263b36']],
            ],
        ],
        'elegant' => [
            'name' => 'Elegan',
            'palettes' => [
                ['Mono Elegan', ['#5b5147', '#b99a6c', '#8f6c78', '#faf7f1', '#322d29']],
                ['Midnight Elegan', ['#9a91b8', '#779995', '#d3a47d', '#1f2028', '#f1eee8']],
                ['Sakura Elegan', ['#9f6176', '#d2b4b7', '#a88f76', '#faf5f3', '#34282b']],
            ],
        ],
        'natural' => [
            'name' => 'Natural',
            'palettes' => [
                ['Hutan Natural', ['#4f6a4f', '#a7b897', '#c48f69', '#f5f4ec', '#30372e']],
                ['Kopi Natural', ['#735540', '#c7aa83', '#9c705a', '#f7f2e9', '#332b23']],
                ['Laut Natural', ['#557b76', '#b4c7b8', '#be9877', '#f4f8f3', '#2d3834']],
            ],
        ],
        'minimal' => [
            'name' => 'Minimalis',
            'palettes' => [
                ['Mono Minimal', ['#3d4144', '#b8bbba', '#8a9ba1', '#f7f7f5', '#272b2d']],
                ['Nusantara Minimal', ['#51665e', '#c4c8bb', '#a47e69', '#f6f6f1', '#2c332f']],
                ['Laut Minimal', ['#496673', '#b7c1c3', '#b39b80', '#f6f7f7', '#2b3438']],
            ],
        ],
    ];

    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        $now = now();

        foreach (self::LIBRARY as $code => $style) {
            DB::table('design_styles')->insertOrIgnore([
                'code' => $code,
                'name' => $style['name'],
                'description' => 'Gaya untuk palet warna bawaan UIGenesis.',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $styleId = DB::table('design_styles')->where('code', $code)->value('id');

            foreach ($style['palettes'] as [$paletteName, $hexValues]) {
                $paletteId = DB::table('palettes')
                    ->whereNull('user_id')
                    ->where('design_style_id', $styleId)
                    ->where('name', $paletteName)
                    ->where('source', 'library')
                    ->value('id');

                if (!$paletteId) {
                    $paletteId = DB::table('palettes')->insertGetId([
                        'user_id' => null,
                        'design_style_id' => $styleId,
                        'name' => $paletteName,
                        'source' => 'library',
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }

                foreach (['primary', 'secondary', 'accent', 'background', 'text'] as $index => $role) {
                    DB::table('palette_colors')->updateOrInsert(
                        ['palette_id' => $paletteId, 'role' => $role],
                        ['hex_value' => strtoupper($hexValues[$index]),
                            'updated_at' => $now,
                            'created_at' => $now],
                    );
                }
            }
        }
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        $paletteNames = collect(self::LIBRARY)->flatMap(
            fn (array $style) => array_column($style['palettes'], 0),
        )->all();

        DB::table('palettes')
            ->whereNull('user_id')
            ->where('source', 'library')
            ->whereIn('name', $paletteNames)
            ->delete();
    }
};
