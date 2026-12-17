<?php

namespace App\Services;

use App\Models\Invitation;
use App\Models\User;
use App\Notifications\AdminCustomerActivity;
use Illuminate\Support\Facades\DB;

class AdminCustomerActivities
{
    public function record(Invitation $invitation, string $event, array $changes = []): void
    {
        $invitation->loadMissing('user', 'order');
        if (! $invitation->user || $invitation->user->is_admin) {
            return;
        }

        $activity = [
            'event' => $event,
            'invitation_id' => $invitation->id,
            'invitation_title' => ($invitation->details['title'] ?? '') ?: 'Undangan',
            'order_reference' => $invitation->order->reference,
            'customer' => $invitation->user->name,
            'changes' => $changes,
            'status' => $invitation->order->status,
            'is_demo' => (bool) $invitation->order->is_demo,
        ];
        $this->notifyAdmins($activity);
    }

    public function recordAccount(User $customer, string $event): void
    {
        if ($customer->is_admin) {
            return;
        }

        rescue(fn () => DB::transaction(fn () => $this->notifyAdmins([
            'event' => $event,
            'customer_id' => $customer->id,
            'customer' => $customer->name,
        ])));
    }

    private function notifyAdmins(array $activity): void
    {
        User::where('is_admin', true)->whereNotNull('email_verified_at')->select('id')
            ->eachById(fn (User $admin) => $admin->notify(new AdminCustomerActivity($activity)));
    }
}
