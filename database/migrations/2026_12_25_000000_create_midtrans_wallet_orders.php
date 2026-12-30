<?php
// Membuat tabel pesanan dompet digital.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::create('midtrans_wallet_orders', function (Blueprint $table): void {
            $table->string('reference', 40)->primary();
            $table->string('user_id', 32);
            $table->uuid('request_id');
            $table->string('billing_name', 120);
            $table->string('billing_email', 254);
            $table->string('provider', 16);
            $table->text('qr_url')->nullable();
            $table->text('redirect_url')->nullable();
            $table->unsignedInteger('amount');
            $table->char('currency', 3);
            $table->string('status', 16);
            $table->timestamp('expires_at');
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'request_id']);
            $table->foreign('user_id')->references('id')->on('users')->restrictOnDelete();
        });
        Schema::table('subscriptions', function (Blueprint $table): void {
            $table->string('midtrans_wallet_reference', 40)->nullable()->unique();
            $table->foreign('midtrans_wallet_reference')->references('reference')
                ->on('midtrans_wallet_orders')->restrictOnDelete();
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        Schema::table('subscriptions', function (Blueprint $table): void {
            $table->dropForeign(['midtrans_wallet_reference']);
            $table->dropUnique(['midtrans_wallet_reference']);
            $table->dropColumn('midtrans_wallet_reference');
        });
        Schema::dropIfExists('midtrans_wallet_orders');
    }
};
