<?php
// Menyesuaikan kode identitas agar mudah dibaca.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $tables = [
        'users' => ['user_code', 'USR'],
        'projects' => ['project_code', 'PRJ'],
        'palettes' => ['palette_code', 'PAL'],
        'generation_runs' => ['generation_code', 'GEN'],
        'exports' => ['export_code', 'EXP'],
    ];

    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        foreach ($this->tables as $table => [$column, $prefix]) {
            if (!Schema::hasColumn($table, $column)) {
                Schema::table($table, function (Blueprint $blueprint) use ($column): void {
                    $blueprint->string($column, 32)->nullable()->unique();
                });
            }

            foreach (DB::table($table)->whereNull($column)->orderBy('id')->pluck('id') as $id) {
                DB::table($table)->where('id', $id)->update([
                    $column => sprintf('%s-%06d', $prefix, $id),
                ]);
            }
        }
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        foreach ($this->tables as $table => [$column]) {
            if (Schema::hasColumn($table, $column)) {
                Schema::table($table, function (Blueprint $blueprint) use ($column): void {
                    $blueprint->dropUnique([$column]);
                    $blueprint->dropColumn($column);
                });
            }
        }
    }
};
