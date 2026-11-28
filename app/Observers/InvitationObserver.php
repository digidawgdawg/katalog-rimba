<?php

namespace App\Observers;

use App\Models\Invitation;
use App\Services\AdminCustomerActivities;

class InvitationObserver
{
    public function __construct(private AdminCustomerActivities $activities) {}

    public function created(Invitation $invitation): void
    {
        $this->activities->record($invitation, 'invitation_created');
    }

    public function updated(Invitation $invitation): void
    {
        $changes = array_values(array_filter(['details', 'media', 'theme_id', 'slug'], $invitation->wasChanged(...)));
        $wasPublished = $invitation->getOriginal('published_at') !== null;
        $isPublished = $invitation->published_at !== null;
        if ($invitation->wasChanged('published_at') && $wasPublished !== $isPublished) {
            $this->activities->record($invitation, $isPublished ? 'invitation_published' : 'invitation_unpublished', $changes);
        } elseif ($changes !== []) {
            $this->activities->record($invitation, 'invitation_updated', $changes);
        }
    }
}
