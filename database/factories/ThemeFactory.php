<?php

namespace Database\Factories;

use App\Models\Theme;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Theme>
 */
class ThemeFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => 'Tema '.fake()->words(2, true),
            'slug' => fake()->unique()->slug(2),
            'category' => 'Minimalis',
            'design' => 'botanical',
            'is_popular' => false,
            'is_active' => true,
        ];
    }
}
