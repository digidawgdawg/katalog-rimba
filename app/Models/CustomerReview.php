<?php

namespace App\Models;

use Database\Factories\CustomerReviewFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['user_id', 'invitation_id', 'display_name', 'rating', 'text', 'status', 'revision', 'consented_at', 'reviewed_by', 'reviewed_at'])]
class CustomerReview extends Model
{
    /** @use HasFactory<CustomerReviewFactory> */
    use HasFactory;

    public const STATUSES = ['pending' => 'Menunggu persetujuan', 'approved' => 'Tampil di beranda', 'hidden' => 'Tidak ditampilkan'];

    protected function casts(): array
    {
        return ['rating' => 'integer', 'revision' => 'integer', 'consented_at' => 'datetime', 'reviewed_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function invitation(): BelongsTo
    {
        return $this->belongsTo(Invitation::class);
    }

    public function scopeVisibleOnHomepage(Builder $query): Builder
    {
        return $query->where('status', 'approved')
            ->whereHas('user', fn (Builder $user) => $user->whereNotNull('email_verified_at')->where('is_admin', false))
            ->whereHas('invitation', fn (Builder $invitation) => $invitation->whereNotNull('first_published_at')
                ->whereColumn('invitations.user_id', 'customer_reviews.user_id')
                ->whereHas('order', fn (Builder $order) => $order->where('status', 'paid')->where('is_demo', false)
                    ->whereColumn('orders.user_id', 'customer_reviews.user_id')));
    }
}
