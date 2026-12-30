<?php
// Menyesuaikan relasi generasi dengan proyek.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::table('generation_runs', function (Blueprint $table): void {
            $table->foreignId('project_id')->nullable()->change();
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        if (DB::table('generation_runs')->whereNull('project_id')->exists()) {
            throw new RuntimeException('Generation history without a saved project exists. Keep this migration applied to preserve those records.');
        }
        Schema::table('generation_runs', function (Blueprint $table): void {
            $table->foreignId('project_id')->nullable(false)->change();
        });
    }
};
