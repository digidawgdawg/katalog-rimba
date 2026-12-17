<?php

namespace App\Models;

use App\Observers\InvitationObserver;
use App\Services\InvitationSectionVisibility;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['order_id', 'user_id', 'theme_id', 'slug', 'details', 'media', 'guest_list', 'first_published_at', 'published_at', 'expires_at'])]
#[ObservedBy(InvitationObserver::class)]
class Invitation extends Model
{
    use HasFactory;

    protected $hidden = ['guest_list'];

    protected function casts(): array
    {
        return ['details' => 'array', 'media' => 'array', 'guest_list' => 'array', 'first_published_at' => 'datetime', 'published_at' => 'datetime', 'expires_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function theme(): BelongsTo
    {
        return $this->belongsTo(Theme::class);
    }

    public function responses(): HasMany
    {
        return $this->hasMany(GuestResponse::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->lessThanOrEqualTo(now());
    }

    public function isPublic(): bool
    {
        return $this->published_at !== null && ! $this->isExpired() && $this->order->allowsInvitationAccess();
    }

    public function rsvpIsClosed(): bool
    {
        $deadline = $this->details['rsvp_deadline'] ?? null;

        return ($this->order->plan_snapshot['limits']['custom_style'] ?? false)
            && is_string($deadline) && preg_match('/\A\d{4}-\d{2}-\d{2}\z/D', $deadline) === 1
            && $deadline < now('Asia/Jakarta')->toDateString();
    }

    public function acceptsRsvp(): bool
    {
        return $this->isPublic() && app(InvitationSectionVisibility::class)->isEnabled($this->details ?? [], 'rsvp') && ! $this->rsvpIsClosed();
    }

    public function acceptsWishes(): bool
    {
        return $this->isPublic()
            && in_array($this->theme->template_package['theme_id'] ?? null, ['timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll'], true)
            && app(InvitationSectionVisibility::class)->isEnabled($this->details ?? [], 'wishes');
    }
}
