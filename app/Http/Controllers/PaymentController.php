<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePaymentConfirmationRequest;
use App\Models\Invitation;
use App\Models\Order;
use App\Models\PaymentConfirmation;
use App\Models\User;
use App\Services\DemoPayments;
use App\Services\ManualTransferPayments;
use App\Services\MidtransGateway;
use App\Services\PrivateFilePath;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PaymentController extends Controller
{
    public function prepare(Order $order, ManualTransferPayments $payments): RedirectResponse
    {
        Gate::authorize('view', $order);
        $payments->prepareAccount($order);

        return redirect()->route('orders.show', $order->reference);
    }

    public function confirm(StorePaymentConfirmationRequest $request, Order $order, ManualTransferPayments $payments): RedirectResponse
    {
        $payments->submit($order, $request->file('proof'), $request->safe()->only(['sender_name', 'transferred_at']));

        return redirect()->route('orders.show', $order->reference)->with('status', 'Konfirmasi terkirim. Admin akan memeriksa dana masuk sebelum mengaktifkan akses editor.');
    }

    public function proof(Order $order, PaymentConfirmation $confirmation, ManualTransferPayments $payments, PrivateFilePath $paths): BinaryFileResponse
    {
        Gate::authorize('view', $order);

        return $payments->proof($order, $confirmation, $paths);
    }

    public function charge(Order $order, MidtransGateway $gateway): RedirectResponse
    {
        Gate::authorize('view', $order);
        abort_unless(config('rimba.payments_enabled'), 404);
        if ($order->is_demo) {
            abort_unless(DemoPayments::enabled(), 404);

            return redirect()->route('orders.show', $order->reference);
        }
        abort_unless(in_array($order->status, ['pending', 'preview'], true) || $order->isPaid(), 422, 'Transaksi ini sudah berakhir. Hubungi layanan Rimba.');
        try {
            DB::transaction(function () use ($order, $gateway): void {
                $locked = Order::lockForUpdate()->findOrFail($order->id);
                if ($locked->status === 'preview') {
                    $locked->update(['status' => 'pending']);
                }
                $gateway->charge($locked);
            });
        } catch (ConnectionException|RequestException $exception) {
            return back()->withErrors(['payment' => 'Penyedia pembayaran belum merespons. Gunakan Periksa Status sebelum mencoba kembali.']);
        }

        return redirect()->route('orders.show', $order->reference);
    }

    public function status(Order $order): JsonResponse
    {
        Gate::authorize('view', $order);

        return response()->json([
            'status' => $order->status, 'redirect_url' => $order->isPaid() ? route('dashboard') : null,
            'message' => $order->isManualTransfer() ? 'Akses editor aktif setelah pembayaran disetujui admin. Halaman ini memperbarui status secara otomatis.' : null,
        ])->header('Cache-Control', 'no-store');
    }

    public function retry(Order $order, MidtransGateway $gateway): RedirectResponse
    {
        Gate::authorize('view', $order);
        abort_unless(config('rimba.payments_enabled') && ! $order->is_demo && ! $order->isManualTransfer(), 422);
        try {
            $gateway->synchronize($order);
        } catch (ConnectionException|RequestException) {
            return back()->withErrors(['payment' => 'Status pembayaran lama belum dapat dipastikan. Coba lagi sebelum membuat pembayaran baru.']);
        }
        if ($order->fresh()->isPaid()) {
            return redirect()->route('dashboard');
        }
        $replacement = DB::transaction(function () use ($order): Order {
            User::whereKey($order->user_id)->lockForUpdate()->firstOrFail();
            $locked = Order::lockForUpdate()->findOrFail($order->id);
            abort_unless(in_array($locked->status, ['failed', 'expired'], true) && $locked->paid_at === null, 422);
            $invitation = Invitation::where('user_id', $locked->user_id)->lockForUpdate()->firstOrFail();
            if ($invitation->order_id !== $locked->id) {
                return $invitation->order;
            }
            abort_if($invitation->first_published_at !== null, 422);
            $replacement = Order::create($locked->only(['user_id', 'plan_id', 'total', 'plan_snapshot', 'whatsapp', 'payment_type', 'payment_bank']) + [
                'reference' => (string) Str::uuid(), 'status' => 'pending', 'is_demo' => false,
            ]);
            $invitation->update(['order_id' => $replacement->id]);

            return $replacement;
        });

        return redirect()->route('orders.show', $replacement->reference)->with('status', 'Pembayaran baru siap. Isi undangan dan ketentuan paket Anda tetap tersimpan.');
    }

    public function synchronize(Order $order, MidtransGateway $gateway): RedirectResponse
    {
        Gate::authorize('view', $order);
        abort_unless(config('rimba.payments_enabled'), 404);
        if ($order->is_demo) {
            abort_unless(DemoPayments::enabled(), 404);

            return back()->with('status', 'Status simulasi mengikuti pilihan pada halaman pembayaran.');
        }
        try {
            $gateway->synchronize($order);
        } catch (ConnectionException|RequestException $exception) {
            return back()->withErrors(['payment' => 'Status belum dapat diperiksa. Silakan coba beberapa saat lagi.']);
        }

        if ($order->fresh()->isPaid()) {
            return redirect()->route('dashboard')->with('status', 'Pembayaran berhasil. Dashboard dan editor undangan Anda sudah aktif.');
        }

        return back()->with('status', 'Status pembayaran diperbarui.');
    }

    public function webhook(Request $request, MidtransGateway $gateway): JsonResponse
    {
        $data = $request->validate(['order_id' => ['required', 'string', 'max:100'], 'status_code' => ['required', 'string', 'max:10'], 'gross_amount' => ['required', 'string', 'max:30'], 'signature_key' => ['required', 'string', 'max:128']]);
        $key = config('services.midtrans.signature_secret_key');
        if ((! is_string($key) || $key === '') && config('services.midtrans.allow_legacy_signature')) {
            $key = config('services.midtrans.server_key');
        }
        abort_unless(is_string($key) && $key !== '' && hash_equals(hash('sha512', $data['order_id'].$data['status_code'].$data['gross_amount'].$key), $data['signature_key']), 403);
        $order = Order::where('reference', $data['order_id'])->firstOrFail();
        abort_if($order->is_demo, 422);
        try {
            $gateway->synchronize($order);
        } catch (ConnectionException|RequestException $exception) {
            return response()->json(['message' => 'Status provider belum tersedia.'], 503);
        }

        return response()->json(['received' => true]);
    }
}
