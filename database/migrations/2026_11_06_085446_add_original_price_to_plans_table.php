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
        Schema::table('plans', function (Blueprint $table) {
            $table->unsignedInteger('original_price')->nullable()->after('price');
        });
        foreach (['kenangan' => 300000, 'kisah' => 500000, 'warisan' => 700000] as $slug => $price) {
            DB::table('plans')->where('slug', $slug)->where('price', '<', $price)->update(['original_price' => $price]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn('original_price');
        });
    }
};
