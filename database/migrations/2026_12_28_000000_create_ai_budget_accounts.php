<?php
// Membuat tabel anggaran AI.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::table('ai_requests', function (Blueprint $table) {
            $table->unsignedSmallInteger('max_provider_calls')->default(1);
        });
        Schema::create('ai_budget_accounts', function (Blueprint $table) {
            $table->string('scope', 64)->primary();
            $table->unsignedBigInteger('committed_microusd')->default(0);
            $table->boolean('breached')->default(false);
            $table->timestamps();
        });
        Schema::table('ai_usage_events', function (Blueprint $table) {
            $table->string('budget_scope', 64)->nullable()->index();
            $table->unsignedBigInteger('budget_reserved_microusd')->nullable();
            $table->unsignedBigInteger('budget_charged_microusd')->nullable();
            $table->json('budget_metadata')->nullable();
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        Schema::table('ai_usage_events', function (Blueprint $table) {
            $table->dropIndex(['budget_scope']);
            $table->dropColumn(['budget_scope', 'budget_reserved_microusd', 'budget_charged_microusd', 'budget_metadata']);
        });
        Schema::dropIfExists('ai_budget_accounts');
        Schema::table('ai_requests', function (Blueprint $table) {
            $table->dropColumn('max_provider_calls');
        });
    }
};
