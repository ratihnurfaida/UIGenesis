<?php
// Menghubungkan pembayaran simulasi dengan langganan.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table): void {
            $table->string('simulated_payment_reference', 40)->nullable()->unique();
            $table->foreign('simulated_payment_reference', 'subscriptions_simulated_payment_fk')
                ->references('reference')->on('simulated_payment_orders')->nullOnDelete();
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        Schema::table('subscriptions', function (Blueprint $table): void {
            $table->dropForeign('subscriptions_simulated_payment_fk');
            $table->dropUnique(['simulated_payment_reference']);
            $table->dropColumn('simulated_payment_reference');
        });
    }
};
