<?php
// Menyiapkan relasi dan penyimpanan beberapa draft.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::table('user_drafts', function (Blueprint $table): void {
            $table->index('user_id');
        });

        Schema::table('user_drafts', function (Blueprint $table): void {
            $table->dropUnique('user_drafts_user_id_unique');
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        $hasDuplicates = DB::table('user_drafts')
            ->select('user_id')
            ->groupBy('user_id')
            ->havingRaw('COUNT(*) > 1')
            ->exists();

        if ($hasDuplicates) {
            throw new \RuntimeException('Cannot restore unique user_drafts.user_id while a user has multiple drafts.');
        }

        Schema::table('user_drafts', function (Blueprint $table): void {
            $table->unique('user_id');
        });

        Schema::table('user_drafts', function (Blueprint $table): void {
            $table->dropIndex('user_drafts_user_id_index');
        });
    }
};
