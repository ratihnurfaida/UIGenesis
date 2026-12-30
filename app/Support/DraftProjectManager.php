<?php
// Menghubungkan draft perubahan dengan proyek.

namespace App\Support;

use Illuminate\Support\Facades\DB;

final class DraftProjectManager
{
    private const CATEGORIES = [
        'commerce' => 'E-commerce',
        'productivity' => 'Produktivitas',
        'education' => 'Edukasi',
        'wellness' => 'Kesehatan & kebugaran',
        'food' => 'Kuliner', 'portfolio' => 'Portofolio', 'content' => 'Konten & komunitas',
    ];

    private const TYPES = [
        'commerce' => ['ecommerce', 'E-commerce'], 'productivity' => ['saas', 'Produktivitas'],
        'education' => ['landing', 'Landing page'], 'food' => ['ecommerce', 'Kuliner'],
        'portfolio' => ['portfolio', 'Portofolio'],
        'content' => ['blog', 'Blog'],
        'wellness' => ['fitness', 'Fitness Studio'],
    ];

    public static function ensure(string $userId, string $name, string $category, string $style, ?string $projectId = null): string
    {
        return DB::transaction(function () use ($userId, $name, $category, $style, $projectId): string {
            if ($projectId) {
                $existing = DB::table('projects')->where('id', $projectId)->where('user_id', $userId)->lockForUpdate()->first();
                abort_unless($existing, 404, 'Draft proyek tidak ditemukan.');
                if ($existing->flow_status === 'completed') return (string) $existing->id;
            }

            $categoryId = self::lookup('app_categories', $category, self::CATEGORIES[$category] ?? $category);
            $styleId = self::lookup('design_styles', $style, ucfirst($style), 'Gaya desain aplikasi.');
            [$type, $typeName] = self::TYPES[$category] ?? ['landing', 'Landing page'];
            $typeId = self::lookup('website_types', $type, $typeName, 'Jenis website proyek.');
            $fontId = self::lookup('fonts', 'Inter', 'Inter');

            $values = [
                'user_id' => $userId,
                'app_category_id' => $categoryId,
                'design_style_id' => $styleId,
                'website_type_id' => $typeId,
                'font_id' => $fontId,
                'name' => mb_substr(trim($name) ?: 'Aplikasi Baru', 0, 120),
                'flow_status' => 'palette',
                'updated_at' => now(),
            ];

            if ($projectId) {
                DB::table('projects')->where('id', $projectId)->where('user_id', $userId)->update($values);
                return $projectId;
            }

            $projectId = ReadableCode::nextId('projects');
            DB::table('projects')->insert(['id' => $projectId, ...$values, 'created_at' => now()]);

            return $projectId;
        });
    }

    private static function lookup(string $table, string $code, string $name, ?string $description = null): string
    {
        $id = DB::table($table)->where($table === 'fonts' ? 'name' : 'code', $table === 'fonts' ? $name : $code)->value('id');
        if ($id) return (string) $id;

        $row = ['name' => $name, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()];
        if ($table !== 'fonts') $row['code'] = $code;
        if ($table === 'fonts') {
            $row['css_family'] = $name;
            $row['category'] = 'sans-serif';
        }
        if (in_array($table, ['design_styles', 'website_types'], true)) $row['description'] = $description;

        $id = ReadableCode::nextId($table);
        DB::table($table)->insert(['id' => $id, ...$row]);
        return $id;
    }
}
