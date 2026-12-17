<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class MidtransGateway
{
    private function client(): PendingRequest
    {
        abort_unless(config('services.midtrans.server_key'), 503, 'Pembayaran sedang disiapkan. Silakan coba kembali nanti.');

        return Http::baseUrl($this->baseUrl())->withBasicAuth(config('services.midtrans.server_key'), '')->acceptJson()->withoutRedirecting()->connectTimeout(5)->timeout(15);
    }

    private function baseUrl(): string
    {
        return config('services.midtrans.production') ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
    }

    public function charge(Order $order): void
    {
        abort_if($order->isManualTransfer(), 422, 'Pesanan transfer rekening dikonfirmasi oleh admin.');
        abort_if($order->is_demo, 422, 'Transaksi simulasi tidak dapat dikirim ke penyedia pembayaran.');
        abort_unless(config('rimba.payments_enabled'), 404);
        if ($order->transaction_id || $order->qr_url || $order->va_number || $order->isPaid()) {
            return;
        }
        if ($order->payment_type === 'bank_transfer') {
            $this->chargeTransfer($order);

            return;
        }
        $data = $this->client()->post('/v2/charge', ['payment_type' => 'qris', 'transaction_details' => ['order_id' => $order->reference, 'gross_amount' => $order->total], 'customer_details' => ['first_name' => $order->user->name, 'email' => $order->user->email, 'phone' => $order->whatsapp]])->throw()->json();
        abort_unless(in_array((string) ($data['status_code'] ?? ''), ['200', '201']), 503, 'QR belum dapat dibuat. Periksa status sebelum mencoba kembali.');
        $url = collect($data['actions'] ?? [])->firstWhere('name', 'generate-qr-code')['url'] ?? null;
        abort_unless(is_string($url) && str_starts_with($url, $this->baseUrl().'/'), 503, 'QR pembayaran tidak tersedia.');
        $order->update(['transaction_id' => $data['transaction_id'] ?? null, 'qr_url' => $url]);
    }

    private function chargeTransfer(Order $order): void
    {
        $bank = $order->payment_bank ?? config('services.midtrans.bank');
        abort_unless(in_array($bank, ['bca', 'bni', 'bri', 'cimb'], true), 503, 'Bank transfer belum dikonfigurasi. Hubungi layanan Rimba.');
        $order->update(['payment_bank' => $bank]);
        $data = $this->client()->post('/v2/charge', [
            'payment_type' => 'bank_transfer',
            'bank_transfer' => ['bank' => $bank],
            'transaction_details' => ['order_id' => $order->reference, 'gross_amount' => $order->total],
            'customer_details' => ['first_name' => $order->user->name, 'email' => $order->user->email, 'phone' => $order->whatsapp],
        ])->throw()->json();
        abort_unless(is_array($data) && in_array((string) ($data['status_code'] ?? ''), ['200', '201'], true), 503, 'Nomor transfer belum dapat dibuat. Periksa status sebelum mencoba kembali.');
        $this->validatePayment($order, $data);
        $account = collect($data['va_numbers'] ?? [])->firstWhere('bank', $bank);
        abort_unless(is_string($data['transaction_id'] ?? null) && $data['transaction_id'] !== ''
            && is_string($account['va_number'] ?? null) && preg_match('/^[0-9]{6,30}$/D', $account['va_number']), 503, 'Nomor Virtual Account belum tersedia. Gunakan Periksa Status untuk memulihkannya.');
        $order->update(['transaction_id' => $data['transaction_id'], 'va_number' => $account['va_number']]);
    }

    private function validatePayment(Order $order, array $data): void
    {
        abort_unless(($data['order_id'] ?? null) === $order->reference
            && ($data['payment_type'] ?? null) === ($order->payment_type ?? 'qris')
            && (! array_key_exists('currency', $data) || $data['currency'] === 'IDR')
            && is_numeric($data['gross_amount'] ?? null) && (float) $data['gross_amount'] === (float) $order->total
            && (! $order->transaction_id || ($data['transaction_id'] ?? null) === $order->transaction_id), 422, 'Data pembayaran tidak sesuai pesanan.');
        if ($order->payment_type === 'bank_transfer' && isset($data['va_numbers'])) {
            $account = collect($data['va_numbers'])->firstWhere('bank', $order->payment_bank ?? config('services.midtrans.bank'));
            abort_unless($account && (! $order->va_number || ($account['va_number'] ?? null) === $order->va_number), 422, 'Rekening pembayaran tidak sesuai pesanan.');
        }
    }

    public function synchronize(Order $order): void
    {
        abort_if($order->isManualTransfer(), 422, 'Pesanan transfer rekening dikonfirmasi oleh admin.');
        abort_if($order->is_demo, 422, 'Transaksi simulasi tidak dapat dikirim ke penyedia pembayaran.');
        $data = $this->client()->get('/v2/'.rawurlencode($order->reference).'/status')->throw()->json();
        abort_unless(is_array($data), 422, 'Data pembayaran tidak sesuai pesanan.');
        DB::transaction(function () use ($order, $data): void {
            $locked = Order::lockForUpdate()->findOrFail($order->id);
            $this->validatePayment($locked, $data);
            if (in_array($locked->status, ['paid', 'refunded']) && ! in_array($data['transaction_status'] ?? '', ['refund', 'partial_refund'])) {
                return;
            }
            $state = match ($data['transaction_status'] ?? '') {
                'settlement' => ($data['fraud_status'] ?? 'accept') === 'accept' ? 'paid' : 'pending',
                'expire' => 'expired',
                'deny', 'cancel', 'failure' => 'failed',
                'refund', 'partial_refund' => 'refunded',
                default => 'pending',
            };
            if ($state === 'pending' && in_array($locked->status, ['expired', 'failed'], true)) {
                return;
            }
            $changes = ['status' => $state];
            if ($state === 'paid' && ! $locked->paid_at) {
                $changes['paid_at'] = now();
            }
            if (isset($data['transaction_id'])) {
                $changes['transaction_id'] = $data['transaction_id'];
            }
            if ($locked->payment_type === 'bank_transfer' && ! $locked->va_number) {
                $account = collect($data['va_numbers'] ?? [])->firstWhere('bank', $locked->payment_bank ?? config('services.midtrans.bank'));
                if (is_string($account['va_number'] ?? null) && preg_match('/^[0-9]{6,30}$/D', $account['va_number'])) {
                    $changes['va_number'] = $account['va_number'];
                    $changes['payment_bank'] = $account['bank'];
                }
            }
            if (($locked->payment_type ?? 'qris') === 'qris' && ! $locked->qr_url && $state === 'pending') {
                $url = collect($data['actions'] ?? [])->firstWhere('name', 'generate-qr-code')['url'] ?? null;
                if (is_string($url) && str_starts_with($url, $this->baseUrl().'/')) {
                    $changes['qr_url'] = $url;
                } elseif (is_string($data['transaction_id'] ?? null) && $data['transaction_id'] !== '') {
                    $changes['qr_url'] = $this->baseUrl().'/v2/qris/'.rawurlencode($data['transaction_id']).'/qr-code';
                }
            }
            $locked->update($changes);
        });
    }
}
