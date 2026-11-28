<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;

class AdminOrderActivity extends Notification
{
    public function __construct(private readonly array $activity)
    {
        $this->id = (string) Str::uuid7();
    }

    public function via(object $notifiable): array
    {
        // Synchronous database writes participate in the order's transaction. No mail or worker needed.
        return ['database'];
    }

    public function toDatabase(object $notifiable): array
    {
        return $this->activity;
    }
}
