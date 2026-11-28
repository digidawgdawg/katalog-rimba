<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\PaymentConfirmation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PaymentConfirmation>
 */
class PaymentConfirmationFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'order_id' => Order::factory(),
            'sender_name' => fake()->name(),
            'transferred_at' => today()->format('Y-m-d'),
            'proof_path' => 'payment-proofs/1/example.jpg',
            'bank_account' => ['bank_name' => 'Bank Pengujian', 'account_number' => '001234567890', 'account_holder' => 'Rimba Pengujian'],
            'status' => 'pending',
        ];
    }
}
