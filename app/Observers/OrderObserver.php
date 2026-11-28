<?php

namespace App\Observers;

use App\Models\Order;
use App\Models\User;
use App\Notifications\AdminOrderActivity;

class OrderObserver
{
    public function created(Order $order): void
    {
        $this->notify($order, 'order_created');
    }

    public function updated(Order $order): void
    {
        if (! $order->wasChanged('status')) {
            return;
        }
        $event = match ($order->status) {
            'awaiting_confirmation' => 'payment_submitted',
            'paid' => 'payment_paid',
            default => null,
        };
        if ($event !== null) {
            $this->notify($order, $event);
        }
    }

    private function notify(Order $order, string $event): void
    {
        $activity = [
            'event' => $event,
            'order_reference' => $order->reference,
            'customer' => $order->user?->name ?? 'Pelanggan',
            'plan' => $order->plan_snapshot['name'] ?? 'Paket undangan',
            'status' => $order->status,
            'is_demo' => (bool) $order->is_demo,
        ];
        User::where('is_admin', true)->whereNotNull('email_verified_at')->select('id')
            ->eachById(fn (User $admin) => $admin->notify(new AdminOrderActivity($activity)));
    }
}
