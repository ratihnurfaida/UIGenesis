<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('ai_usage_events', function (Blueprint $table) {
            $table->unsignedInteger('duration_ms')->nullable();
            $table->json('usage_details')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('ai_usage_events', function (Blueprint $table) {
            $table->dropColumn(['duration_ms', 'usage_details']);
        });
    }
};
