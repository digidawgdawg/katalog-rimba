<?php

namespace Database\Factories;

use App\Models\Invitation;
use Illuminate\Database\Eloquent\Factories\Factory;

class GuestResponseFactory extends Factory
{
    public function definition(): array
    {
        return ['invitation_id' => Invitation::factory(), 'name' => fake()->name(), 'attendance' => 'yes', 'guests' => 1, 'message' => 'Selamat menempuh hidup baru.'];
    }
}
