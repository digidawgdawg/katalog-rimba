<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class MusicTrackFactory extends Factory
{
    public function definition(): array
    {
        return ['name' => 'Lagu '.fake()->word(), 'path' => 'music/'.fake()->uuid().'.mp3', 'is_active' => true];
    }
}
