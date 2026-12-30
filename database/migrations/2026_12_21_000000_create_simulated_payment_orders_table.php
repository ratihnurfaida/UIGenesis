<?php
// Membuat tabel pesanan pembayaran simulasi.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::create('simulated_payment_orders', function (Blueprint $table): void {
            $table->string('reference', 40)->primary();
            $table->string('user_id', 32);
            $table->uuid('request_id');
            $table->string('plan_code', 30);
            $table->unsignedInteger('amount');
            $table->unsignedSmallInteger('duration_days');
            $table->string('billing_name', 120);
            $table->string('billing_email', 254);
            $table->string('method', 16);
            $table->string('provider', 30)->nullable();
            $table->string('status', 16);
            $table->timestamp('expires_at');
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'request_id']);
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        Schema::dropIfExists('simulated_payment_orders');
    }
};
