<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        foreach (DB::table('plans')->select('id', 'features')->lazyById(100) as $plan) {
            $features = json_decode($plan->features, true, flags: JSON_THROW_ON_ERROR);
            $supported = array_values(array_filter($features, fn (string $feature): bool => ! in_array(mb_strtolower(trim($feature)), ['rsvp reminder', 'whatsapp blast'], true)));
            if ($supported !== $features) {
                DB::table('plans')->where('id', $plan->id)->update(['features' => json_encode($supported, JSON_THROW_ON_ERROR)]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Do not restore claims for services that have not been implemented.
    }
};
