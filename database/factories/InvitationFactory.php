<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\Theme;
use Illuminate\Database\Eloquent\Factories\Factory;

class InvitationFactory extends Factory
{
    public function definition(): array
    {
        return ['order_id' => Order::factory(), 'user_id' => fn (array $attributes) => Order::findOrFail($attributes['order_id'])->user_id, 'theme_id' => Theme::factory(), 'slug' => fake()->unique()->slug(2), 'details' => ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Pernikahan Sari & Liber', 'date' => '2027-06-20', 'venue' => 'Jakarta', 'time' => '09:00'], 'media' => []];
    }
}
