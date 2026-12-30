<?php
// Menambahkan informasi pengukuran penggunaan AI.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::table('ai_usage_events', function (Blueprint $table) {
            $table->unsignedInteger('duration_ms')->nullable();
            $table->json('usage_details')->nullable();
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        Schema::table('ai_usage_events', function (Blueprint $table) {
            $table->dropColumn(['duration_ms', 'usage_details']);
        });
    }
};
