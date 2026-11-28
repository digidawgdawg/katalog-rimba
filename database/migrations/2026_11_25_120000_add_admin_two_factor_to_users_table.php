<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->text('admin_two_factor_secret')->nullable();
            $table->text('admin_two_factor_recovery_codes')->nullable();
            $table->timestamp('admin_two_factor_confirmed_at')->nullable();
            $table->unsignedBigInteger('admin_two_factor_last_counter')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn(['admin_two_factor_secret', 'admin_two_factor_recovery_codes', 'admin_two_factor_confirmed_at', 'admin_two_factor_last_counter']);
        });
    }
};
