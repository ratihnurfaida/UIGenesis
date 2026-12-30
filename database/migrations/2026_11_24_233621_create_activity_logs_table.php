
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users');

            $table->foreignId('project_id')
                ->nullable()
                ->constrained('projects')
                ->nullOnDelete();

            $table->string('action', 80);

            $table->json('metadata')->nullable();

            $table->timestamp('created_at')->useCurrent();
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        Schema::dropIfExists('activity_logs');
    }
};
