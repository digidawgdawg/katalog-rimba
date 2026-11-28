<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Services\DemoPayments;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class DemoPaymentController extends Controller
{
    public function index(): View
    {
        abort_unless(DemoPayments::enabled(), 404);

        return view('payment-demo');
    }

    public function continue(Request $request): RedirectResponse
    {
        abort_unless(DemoPayments::enabled(), 404);
        $order = Order::whereBelongsTo($request->user())->latest('id')->first();

        return $order ? redirect()->route('orders.show', $order->reference) : redirect()->route('checkout');
    }

    public function start(Order $order): RedirectResponse
    {
        abort_unless(DemoPayments::enabled(), 404);
        Gate::authorize('view', $order);
        DB::transaction(function () use ($order): void {
            $locked = Order::lockForUpdate()->findOrFail($order->id);
            abort_if($locked->isManualTransfer(), 422, 'Pembayaran transfer rekening harus dikonfirmasi admin.');
            if ($locked->is_demo) {
                return;
            }
            abort_unless(in_array($locked->status, ['pending', 'preview'], true) && ! $locked->transaction_id && ! $locked->qr_url && ! $locked->va_number, 422, 'Transaksi penyedia pembayaran tidak dapat diubah menjadi simulasi.');
            $locked->update(['is_demo' => true, 'status' => 'pending', 'paid_at' => null]);
        });

        return redirect()->route('orders.show', $order->reference);
    }

    public function outcome(Request $request, Order $order, DemoPayments $demo): RedirectResponse
    {
        abort_unless(DemoPayments::enabled(), 404);
        Gate::authorize('view', $order);
        $data = $request->validate(['outcome' => ['required', 'in:success,pending,failed,expired']]);
        $demo->transition($order, $data['outcome']);

        if ($order->payment_type === 'bank_transfer' && $order->fresh()->isPaid()) {
            return redirect()->route('dashboard')->with('status', 'Simulasi: pembayaran berhasil. Dashboard dan editor undangan Anda sudah aktif.');
        }

        return redirect()->route('orders.show', $order->reference)->with('status', $data['outcome'] === 'pending' ? 'Simulasi: pembayaran masih diproses. Anda dapat menghubungi bantuan jika diperlukan.' : 'Status simulasi diperbarui.');
    }
}
