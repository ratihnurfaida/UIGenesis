<?php
// Membuat tabel permintaan dan penggunaan AI.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::create('ai_requests', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('user_id', 64);
            $table->uuid('client_key');
            $table->string('operation', 32);
            $table->char('payload_hash', 64);
            $table->char('active_key', 64)->nullable()->unique();
            $table->string('status', 24);
            $table->timestamp('expires_at');
            $table->timestamps();
            $table->unique(['user_id', 'client_key']);
            $table->index(['user_id', 'created_at']);
        });
        Schema::create('ai_usage_events', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('ai_request_id')->nullable();
            $table->string('operation', 32);
            $table->string('provider', 32);
            $table->string('model', 160);
            $table->string('status', 24);
            $table->unsignedSmallInteger('http_status')->nullable();
            $table->unsignedBigInteger('input_tokens')->nullable();
            $table->unsignedBigInteger('output_tokens')->nullable();
            $table->unsignedBigInteger('total_tokens')->nullable();
            $table->decimal('estimated_cost_usd', 18, 8)->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();
            $table->index(['operation', 'created_at']);
            $table->index('ai_request_id');
            $table->foreign('ai_request_id')->references('id')->on('ai_requests')->nullOnDelete();
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        Schema::dropIfExists('ai_usage_events');
        Schema::dropIfExists('ai_requests');
    }
};
