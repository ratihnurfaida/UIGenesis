<?php
// Menghapus relasi draft lama setelah penyesuaian skema.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        if (Schema::hasColumn('user_drafts', 'project_id')) {
            Schema::table('user_drafts', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('project_id');
            });
        }
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        if (! Schema::hasColumn('user_drafts', 'project_id')) {
            Schema::table('user_drafts', function (Blueprint $table): void {
                $table->string('project_id', 32)->nullable()->after('user_id');
                $table->foreign('project_id')
                    ->references('id')
                    ->on('projects')
                    ->cascadeOnDelete();
            });
        }
    }
};