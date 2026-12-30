<?php
// Menyesuaikan kode identitas agar mudah dibaca.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $entities = [
        'users' => ['USR', 'user_code'],
        'projects' => ['PRJ', 'project_code'],
        'palettes' => ['PAL', 'palette_code'],
        'plans' => ['PLN', null],
        'subscriptions' => ['SUB', null],
        'generation_runs' => ['GEN', 'generation_code'],
        'exports' => ['EXP', 'export_code'],
        'app_categories' => ['CAT', null],
        'design_styles' => ['DST', null],
        'website_types' => ['WEB', null],
        'fonts' => ['FNT', null],
        'page_options' => ['PAG', null],
        'feature_options' => ['FTR', null],
    ];

    private array $references = [
        'users' => [
            ['projects', 'user_id', false], ['palettes', 'user_id', true],
            ['subscriptions', 'user_id', false], ['generation_runs', 'user_id', false],
            ['exports', 'user_id', false], ['project_versions', 'created_by_user_id', true],
            ['activity_logs', 'user_id', false], ['user_drafts', 'user_id', false],
            ['sessions', 'user_id', true],
        ],
        'projects' => [
            ['projects_pages', 'project_id', false], ['project_features', 'project_id', false],
            ['project_palettes', 'project_id', false], ['generation_runs', 'project_id', true],
            ['project_versions', 'project_id', false], ['activity_logs', 'project_id', true],
            ['exports', 'project_id', false],
        ],
        'palettes' => [['palette_colors', 'palette_id', false], ['project_palettes', 'palette_id', false]],
        'plans' => [['subscriptions', 'plan_id', false]],
        'app_categories' => [
            ['projects', 'app_category_id', false], ['page_options', 'app_category_id', false],
            ['feature_options', 'app_category_id', false],
        ],
        'design_styles' => [['projects', 'design_style_id', false], ['palettes', 'design_style_id', false]],
        'website_types' => [['projects', 'website_type_id', false]],
        'fonts' => [['projects', 'font_id', false]],
        'page_options' => [['projects_pages', 'page_option_id', false]],
        'feature_options' => [['project_features', 'feature_option_id', false]],
    ];

    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        // Session payloads can still contain the old numeric account ID.
        DB::table('sessions')->delete();
        $maps = [];
        $maxIds = [];
        foreach ($this->entities as $table => [$prefix, $codeColumn]) {
            $maps[$table] = [];
            $maxIds[$prefix] = 0;
            $hasCodeColumn = $codeColumn && Schema::hasColumn($table, $codeColumn);
            $rows = DB::table($table)->select($hasCodeColumn ? ['id', $codeColumn] : ['id'])->orderBy('id')->get();
            foreach ($rows as $row) {
                $oldId = (string) $row->id;
                $numericId = preg_match('/^'.preg_quote($prefix, '/').'-(\d+)$/', $oldId, $suffix)
                    ? (int) $suffix[1]
                    : (int) $row->id;
                $code = preg_match('/^'.preg_quote($prefix, '/').'-(\d+)$/', $oldId)
                    ? $oldId
                    : ($hasCodeColumn && !empty($row->{$codeColumn})
                    ? (string) $row->{$codeColumn}
                    : sprintf('%s-%06d', $prefix, $numericId));
                $maps[$table][$oldId] = $code;
                $maxIds[$prefix] = max($maxIds[$prefix], $numericId);
            }
        }

        if (!Schema::hasTable('id_sequences')) {
            Schema::create('id_sequences', function (Blueprint $table): void {
                $table->string('prefix', 8)->primary();
                $table->unsignedBigInteger('next_value')->default(0);
            });
        }
        foreach ($maxIds as $prefix => $maxId) {
            DB::table('id_sequences')->updateOrInsert(['prefix' => $prefix], ['next_value' => $maxId]);
        }

        $this->dropIncomingForeignKeys();

        foreach ($this->references as $parent => $children) {
            foreach ($children as [$childTable, $column, $nullable]) {
                DB::statement(sprintf(
                    'ALTER TABLE `%s` MODIFY `%s` VARCHAR(32) %s',
                    $childTable,
                    $column,
                    $nullable ? 'NULL' : 'NOT NULL'
                ));
                foreach ($maps[$parent] as $oldId => $newId) {
                    DB::table($childTable)->whereRaw(sprintf('CAST(`%s` AS CHAR) = CAST(? AS CHAR)', $column), [$oldId])->update([$column => $newId]);
                }
            }
        }

        foreach ($this->entities as $table => [$prefix, $codeColumn]) {
            DB::statement(sprintf('ALTER TABLE `%s` MODIFY `id` VARCHAR(32) NOT NULL', $table));
            foreach ($maps[$table] as $oldId => $newId) {
                DB::table($table)->whereRaw('CAST(`id` AS CHAR) = CAST(? AS CHAR)', [$oldId])->update(['id' => $newId]);
            }

            if ($codeColumn && Schema::hasColumn($table, $codeColumn)) {
                Schema::table($table, function (Blueprint $blueprint) use ($codeColumn): void {
                    $blueprint->dropUnique([$codeColumn]);
                    $blueprint->dropColumn($codeColumn);
                });
            }
        }

        $this->addForeignKeys();
        $this->updateSnapshotReferences($maps);
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        $maps = [];
        foreach ($this->entities as $table => [$prefix]) {
            $maps[$table] = [];
            foreach (DB::table($table)->pluck('id') as $code) {
                if (preg_match('/^'.preg_quote($prefix, '/').'-(\d+)$/', (string) $code, $matches)) {
                    $maps[$table][(string) $code] = (string) ((int) $matches[1]);
                }
            }
        }

        foreach (DB::table('project_versions')->select('id', 'snapshot')->get() as $version) {
            $snapshot = json_decode($version->snapshot, true);
            if (!is_array($snapshot)) continue;
            if (isset($snapshot['id'])) $snapshot['id'] = $maps['projects'][(string) $snapshot['id']] ?? $snapshot['id'];
            if (isset($snapshot['paletteId'])) $snapshot['paletteId'] = $maps['palettes'][(string) $snapshot['paletteId']] ?? $snapshot['paletteId'];
            DB::table('project_versions')->where('id', $version->id)->update([
                'snapshot' => json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            ]);
        }

        DB::table('sessions')->delete();
        $this->dropIncomingForeignKeys();
        foreach ($this->references as $parent => $children) {
            foreach ($children as [$childTable, $column, $nullable]) {
                DB::statement(sprintf('ALTER TABLE `%s` MODIFY `%s` BIGINT UNSIGNED %s', $childTable, $column, $nullable ? 'NULL' : 'NOT NULL'));
                foreach ($maps[$parent] as $oldCode => $newId) {
                    DB::table($childTable)->where($column, $oldCode)->update([$column => $newId]);
                }
            }
        }

        foreach ($this->entities as $table => [$prefix]) {
            foreach ($maps[$table] as $oldCode => $newId) {
                DB::table($table)->whereRaw('CAST(`id` AS CHAR) = CAST(? AS CHAR)', [$oldCode])->update(['id' => $newId]);
            }
            DB::statement(sprintf('ALTER TABLE `%s` MODIFY `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT', $table));
        }

        $this->addForeignKeys();
        Schema::dropIfExists('id_sequences');
    }

    private function dropIncomingForeignKeys(): void
    {
        $tables = array_keys($this->entities);
        $foreignKeys = DB::table('information_schema.KEY_COLUMN_USAGE')
            ->select('TABLE_NAME', 'CONSTRAINT_NAME')
            ->where('CONSTRAINT_SCHEMA', DB::getDatabaseName())
            ->whereIn('REFERENCED_TABLE_NAME', $tables)
            ->whereNotNull('REFERENCED_COLUMN_NAME')
            ->distinct()
            ->get();

        foreach ($foreignKeys as $foreignKey) {
            DB::statement(sprintf(
                'ALTER TABLE `%s` DROP FOREIGN KEY `%s`',
                str_replace('`', '``', $foreignKey->TABLE_NAME),
                str_replace('`', '``', $foreignKey->CONSTRAINT_NAME)
            ));
        }
    }

    private function addForeignKeys(): void
    {
        $rules = [
            'projects' => ['user_id' => ['users', 'CASCADE'],
            'app_category_id' => ['app_categories', 'CASCADE'],
            'design_style_id' => ['design_styles', 'CASCADE'],
            'website_type_id' => ['website_types', 'CASCADE'],
            'font_id' => ['fonts', 'CASCADE']],
            'page_options' => ['app_category_id' => ['app_categories', 'CASCADE']],
            'feature_options' => ['app_category_id' => ['app_categories', 'CASCADE']],
            'projects_pages' => ['project_id' => ['projects', 'CASCADE'],
            'page_option_id' => ['page_options', 'CASCADE']],
            'project_features' => ['project_id' => ['projects', 'CASCADE'],
            'feature_option_id' => ['feature_options', 'CASCADE']],
            'palettes' => ['user_id' => ['users', 'SET NULL'], 'design_style_id' => ['design_styles', 'CASCADE']],
            'palette_colors' => ['palette_id' => ['palettes', 'CASCADE']],
            'project_palettes' => ['project_id' => ['projects', 'CASCADE'],
            'palette_id' => ['palettes', 'CASCADE']],
            'subscriptions' => ['user_id' => ['users', 'CASCADE'], 'plan_id' => ['plans', 'CASCADE']],
            'generation_runs' => ['user_id' => ['users', 'CASCADE'], 'project_id' => ['projects', 'CASCADE']],
            'project_versions' => ['project_id' => ['projects', 'CASCADE'],
            'created_by_user_id' => ['users', 'SET NULL']],
            'exports' => ['user_id' => ['users', 'RESTRICT'], 'project_id' => ['projects', 'RESTRICT']],
            'activity_logs' => ['user_id' => ['users', 'RESTRICT'], 'project_id' => ['projects', 'SET NULL']],
            'user_drafts' => ['user_id' => ['users', 'CASCADE']],
        ];

        foreach ($rules as $table => $columns) {
            foreach ($columns as $column => [$parent, $onDelete]) {
                $name = $table.'_'.$column.'_foreign';
                DB::statement(sprintf(
                    'ALTER TABLE `%s` ADD CONSTRAINT `%s` FOREIGN KEY (`%s`) REFERENCES `%s` (`id`) ON DELETE %s',
                    $table, $name, $column, $parent, $onDelete
                ));
            }
        }
    }

    private function updateSnapshotReferences(array $maps): void
    {
        foreach (DB::table('project_versions')->select('id', 'snapshot')->get() as $version) {
            $snapshot = json_decode($version->snapshot, true);
            if (!is_array($snapshot)) continue;
            if (isset($snapshot['id'])) $snapshot['id'] = $maps['projects'][(string) $snapshot['id']] ?? $snapshot['id'];
            if (isset($snapshot['paletteId'])) $snapshot['paletteId'] = $maps['palettes'][(string) $snapshot['paletteId']] ?? $snapshot['paletteId'];
            DB::table('project_versions')->where('id', $version->id)->update([
                'snapshot' => json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            ]);
        }
    }
};
