<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class DemoPayments
{
    public static function enabled(): bool
    {
        return config('rimba.payments_enabled') && config('rimba.payments_demo') && app()->environment(['local', 'testing']);
    }

    public function transition(Order $order, string $outcome): void
    {
        abort_unless(self::enabled(), 404);
        DB::transaction(function () use ($order, $outcome): void {
            $locked = Order::lockForUpdate()->findOrFail($order->id);
            abort_unless($locked->is_demo, 422, 'Pesanan ini bukan transaksi simulasi.');
            if ($locked->status === 'paid') {
                return;
            }
            abort_unless(in_array($locked->status, ['pending', 'preview', 'failed', 'expired'], true), 422);
            $state = match ($outcome) {
                'success' => 'paid',
                'pending' => 'pending',
                'failed' => 'failed',
                'expired' => 'expired',
            };
            $locked->update(['status' => $state, 'transaction_id' => 'demo-'.$locked->reference, 'paid_at' => $state === 'paid' ? now() : null]);
            Log::info('rimba.payment.demo', ['order_id' => $locked->id, 'status' => $state]);
        });
    }
}
