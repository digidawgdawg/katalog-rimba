<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('payment_type', 30)->nullable();
            $table->string('payment_bank', 20)->nullable();
            $table->string('va_number', 30)->nullable();
        });

        DB::table('orders')->where('is_demo', false)->whereIn('status', ['pending', 'preview'])
            ->whereNull('transaction_id')->whereNull('qr_url')->update(['payment_type' => 'bank_transfer']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['payment_type', 'payment_bank', 'va_number']);
        });
    }
};
