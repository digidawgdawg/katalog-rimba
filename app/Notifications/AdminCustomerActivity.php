<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;

class AdminCustomerActivity extends Notification
{
    public function __construct(private readonly array $activity)
    {
        $this->id = (string) Str::uuid7();
    }

    public function via(object $notifiable): array
    {
        // Keep activity and the customer's changes in the same database transaction.
        return ['database'];
    }

    public function toDatabase(object $notifiable): array
    {
        return $this->activity;
    }
}
