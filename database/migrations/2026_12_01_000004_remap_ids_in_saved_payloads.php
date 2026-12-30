<?php
// Menyesuaikan identitas pada data proyek tersimpan.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private array $prefixes = [
        'users' => 'USR', 'projects' => 'PRJ', 'palettes' => 'PAL', 'plans' => 'PLN',
        'subscriptions' => 'SUB', 'generation_runs' => 'GEN', 'exports' => 'EXP',
        'app_categories' => 'CAT', 'design_styles' => 'DST', 'website_types' => 'WEB',
        'fonts' => 'FNT', 'page_options' => 'PAG', 'feature_options' => 'FTR',
    ];

    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        $maps = $this->maps();
        foreach (DB::table('user_drafts')->select('id', 'payload')->get() as $row) {
            $payload = json_decode($row->payload, true);
            if (!is_array($payload)) continue;
            $payload = $this->remapTree($payload, $maps);
            DB::table('user_drafts')->where('id', $row->id)->update([
                'payload' => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            ]);
        }

        foreach (DB::table('generation_runs')->where('generation_type', 'palette')->select('id', 'response_payload')->get() as $row) {
            $payload = json_decode($row->response_payload ?? '', true);
            if (!is_array($payload)) continue;
            $payload = $this->remapPaletteResponse($payload, $maps['palettes']);
            DB::table('generation_runs')->where('id', $row->id)->update([
                'response_payload' => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            ]);
        }
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        $maps = [];
        foreach ($this->prefixes as $table => $prefix) {
            $maps[$table] = [];
            foreach (DB::table($table)->pluck('id') as $id) {
                if (preg_match('/^'.preg_quote($prefix, '/').'-(\d+)$/', (string) $id, $matches)) {
                    $maps[$table][(string) $id] = (string) ((int) $matches[1]);
                }
            }
        }

        foreach (DB::table('user_drafts')->select('id', 'payload')->get() as $row) {
            $payload = json_decode($row->payload, true);
            if (!is_array($payload)) continue;
            $payload = $this->remapTree($payload, $maps);
            DB::table('user_drafts')->where('id', $row->id)->update([
                'payload' => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            ]);
        }

        foreach (DB::table('generation_runs')->where('generation_type', 'palette')->select('id', 'response_payload')->get() as $row) {
            $payload = json_decode($row->response_payload ?? '', true);
            if (!is_array($payload)) continue;
            $payload = $this->remapPaletteResponse($payload, $maps['palettes']);
            DB::table('generation_runs')->where('id', $row->id)->update([
                'response_payload' => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            ]);
        }
    }

    private function maps(): array
    {
        $maps = [];
        foreach ($this->prefixes as $table => $prefix) {
            $maps[$table] = [];
            foreach (DB::table($table)->pluck('id') as $id) {
                if (preg_match('/^'.preg_quote($prefix, '/').'-(\d+)$/', (string) $id, $matches)) {
                    $maps[$table][(string) ((int) $matches[1])] = (string) $id;
                }
            }
        }
        return $maps;
    }

    private function remapTree(array $value, array $maps, ?string $context = null): array
    {
        foreach ($value as $key => $item) {
            $target = match ((string) $key) {
                'editingId', 'projectId', 'project_id' => 'projects',
                'paletteId', 'palette_id' => 'palettes',
                'userId', 'user_id', 'created_by_user_id' => 'users',
                'planId', 'plan_id' => 'plans',
                'app_category_id' => 'app_categories',
                'design_style_id' => 'design_styles',
                'website_type_id' => 'website_types',
                'font_id' => 'fonts',
                'page_option_id' => 'page_options',
                'feature_option_id' => 'feature_options',
                default => $context,
            };
            if (is_array($item)) {
                $value[$key] = $this->remapTree($item, $maps, $target);
            } elseif ($target && isset($maps[$target][(string) $item])) {
                $value[$key] = $maps[$target][(string) $item];
            }
        }
        return $value;
    }

    private function remapPaletteResponse(array $value, array $paletteMap): array
    {
        foreach ($value as $key => $item) {
            if (is_array($item)) {
                $value[$key] = $this->remapPaletteResponse($item, $paletteMap);
            } elseif ((string) $key === 'id' && isset($paletteMap[(string) $item])) {
                $value[$key] = $paletteMap[(string) $item];
            }
        }
        return $value;
    }
};
