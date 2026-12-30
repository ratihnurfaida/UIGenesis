<?php
// Membuat tabel draft pengguna.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::create('user_drafts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->json('payload');
            $table->timestamps();
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        Schema::dropIfExists('user_drafts');
    }
};
