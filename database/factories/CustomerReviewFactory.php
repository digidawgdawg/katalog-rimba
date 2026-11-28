<?php

namespace Database\Factories;

use App\Models\CustomerReview;
use App\Models\Invitation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CustomerReview>
 */
class CustomerReviewFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'invitation_id' => Invitation::factory()->state(['first_published_at' => now(), 'published_at' => now()]),
            'user_id' => fn (array $attributes) => Invitation::findOrFail($attributes['invitation_id'])->user_id,
            'display_name' => fake()->name(),
            'rating' => 4,
            'text' => fake()->sentence(12),
            'status' => 'pending',
            'revision' => 1,
            'consented_at' => now(),
        ];
    }
}
