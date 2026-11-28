<?php

namespace App\Models;

use App\Observers\OrderObserver;
use App\Services\DemoPayments;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['reference', 'user_id', 'plan_id', 'total', 'plan_snapshot', 'whatsapp', 'status', 'transaction_id', 'qr_url', 'paid_at', 'is_demo', 'payment_type', 'payment_bank', 'va_number', 'payment_account'])]
#[ObservedBy(OrderObserver::class)]
class Order extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return ['total' => 'integer', 'plan_snapshot' => 'array', 'paid_at' => 'datetime', 'is_demo' => 'boolean', 'payment_account' => 'array'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    public function invitation(): HasOne
    {
        return $this->hasOne(Invitation::class);
    }

    public function isPaid(): bool
    {
        return $this->status === 'paid' && (! $this->is_demo || DemoPayments::enabled());
    }

    public function allowsInvitationAccess(): bool
    {
        return $this->isPaid()
            || (! $this->is_demo && app()->environment(['local', 'testing']) && ((! config('rimba.payments_enabled') && in_array($this->status, ['pending', 'preview'], true))
                || (DemoPayments::enabled() && $this->status === 'preview')));
    }

    public function isManualTransfer(): bool
    {
        return $this->payment_type === 'manual_transfer';
    }

    public function paymentConfirmations(): HasMany
    {
        return $this->hasMany(PaymentConfirmation::class);
    }

    public function latestPaymentConfirmation(): HasOne
    {
        return $this->hasOne(PaymentConfirmation::class)->latestOfMany();
    }
}
