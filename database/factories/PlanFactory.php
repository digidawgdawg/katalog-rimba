<?php

namespace Database\Factories;

use App\Models\Plan;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Plan>
 */
class PlanFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => 'Paket '.fake()->word(),
            'slug' => fake()->unique()->slug(2),
            'price' => 150000,
            'duration_years' => 1,
            'features' => ['RSVP', 'Galeri foto'],
            'limits' => ['photos' => 15, 'video' => false, 'custom_music' => false],
            'is_active' => true,
        ];
    }
}
