<?php

namespace Database\Factories;

use App\Models\Plan;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class OrderFactory extends Factory
{
    public function definition(): array
    {
        return ['reference' => (string) Str::uuid(), 'user_id' => User::factory(), 'plan_id' => Plan::factory(), 'total' => 150000, 'plan_snapshot' => ['name' => 'Kenangan', 'price' => 150000, 'duration_years' => 1, 'features' => ['RSVP'], 'limits' => ['photos' => 15, 'story' => false, 'custom_music' => false, 'video' => false, 'custom_style' => false]], 'whatsapp' => '6281234567890', 'status' => 'paid', 'paid_at' => now()];
    }
}
