<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Query\Builder;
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
        Schema::create('payment_confirmations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->string('sender_name', 100);
            $table->date('transferred_at');
            $table->text('proof_path');
            $table->json('bank_account');
            $table->string('status', 20)->default('pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->text('review_note')->nullable();
            $table->timestamps();
            $table->index(['order_id', 'id']);
        });
        Schema::table('orders', function (Blueprint $table) {
            $table->json('payment_account')->nullable();
        });

        DB::table('orders')->whereIn('status', ['pending', 'preview'])->whereNull('qr_url')->whereNull('va_number')
            ->where(function (Builder $query): void {
                $query->whereNull('transaction_id')->orWhere(function (Builder $query): void {
                    $query->where('is_demo', true)->where('transaction_id', 'like', 'demo-%');
                });
            })->update(['payment_type' => 'manual_transfer', 'is_demo' => false, 'transaction_id' => null, 'status' => 'pending']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payment_confirmations');
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn('payment_account');
        });
    }
};
