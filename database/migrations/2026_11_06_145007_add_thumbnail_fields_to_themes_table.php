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
            $table->string('thumbnail_path')->nullable();
            $table->boolean('thumbnail_removed')->default(false);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (DB::table('themes')->whereNotNull('thumbnail_path')->orWhere('thumbnail_removed', true)->exists()) {
            throw new RuntimeException('Rollback dibatalkan karena masih ada pengaturan thumbnail desain.');
        }
        Schema::table('themes', function (Blueprint $table) {
            $table->dropColumn(['thumbnail_path', 'thumbnail_removed']);
        });
    }
};
