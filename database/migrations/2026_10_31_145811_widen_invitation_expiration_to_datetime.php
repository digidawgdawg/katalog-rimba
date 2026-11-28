<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('invitations', function (Blueprint $table) {
            $table->dateTime('expires_at')->nullable()->change();
        });
    }

    /**
     * Leave a one-day margin around MySQL's TIMESTAMP limits for session time zones.
     */
    public function down(): void
    {
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true) && DB::table('invitations')
            ->where('expires_at', '<', '1970-01-02 00:00:00')
            ->orWhere('expires_at', '>=', '2038-01-18 00:00:00')
            ->exists()) {
            throw new RuntimeException('Rollback dibatalkan: kedaluwarsa undangan berada di luar rentang TIMESTAMP yang aman. Pertahankan DATETIME agar data tidak terpotong.');
        }

        Schema::table('invitations', function (Blueprint $table) {
            $table->timestamp('expires_at')->nullable()->change();
        });
    }
};
