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
        Schema::table('themes', function (Blueprint $table) {
            $table->json('template_package')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (DB::table('themes')->whereNotNull('template_package')->exists()) {
            throw new RuntimeException('Rollback dibatalkan karena masih ada template ZIP yang digunakan.');
        }
        Schema::table('themes', function (Blueprint $table) {
            $table->dropColumn('template_package');
        });
    }
};
