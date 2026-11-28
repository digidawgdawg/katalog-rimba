<?php

namespace App\Models;

use Database\Factories\PaymentConfirmationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['order_id', 'sender_name', 'transferred_at', 'proof_path', 'bank_account', 'status', 'reviewed_by', 'reviewed_at', 'review_note'])]
class PaymentConfirmation extends Model
{
    /** @use HasFactory<PaymentConfirmationFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return ['transferred_at' => 'date', 'bank_account' => 'array', 'reviewed_at' => 'datetime'];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
