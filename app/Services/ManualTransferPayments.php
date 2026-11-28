<?php

namespace App\Services;

use App\Models\Order;
use App\Models\PaymentConfirmation;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Throwable;

class ManualTransferPayments
{
    public function account(): array
    {
        return SiteSetting::getValue('payment_account', config('rimba.transfer_account'));
    }

    public function accountFor(Order $order): array
    {
        return $order->payment_account ?: $this->account();
    }

    public function prepareAccount(Order $order): void
    {
        DB::transaction(function () use ($order): void {
            $locked = Order::lockForUpdate()->findOrFail($order->id);
            abort_unless(config('rimba.payments_enabled') && $locked->isManualTransfer() && ! $locked->is_demo, 422);
            abort_unless(in_array($locked->status, ['pending', 'preview', 'payment_rejected'], true), 422);
            if (! $locked->payment_account) {
                $account = $this->account();
                abort_unless($this->accountReady($account), 503, 'Rekening pembayaran sedang disiapkan. Hubungi layanan Rimba.');
                $locked->update(['payment_account' => $account]);
            }
        });
    }

    public function accountReady(array $account): bool
    {
        return filled($account['bank_name'] ?? null) && filled($account['account_number'] ?? null) && filled($account['account_holder'] ?? null);
    }

    public function submit(Order $order, UploadedFile $proof, array $data): void
    {
        $path = null;
        try {
            DB::transaction(function () use ($order, $proof, $data, &$path): void {
                $locked = Order::lockForUpdate()->findOrFail($order->id);
                abort_unless($locked->isManualTransfer() && ! $locked->is_demo && config('rimba.payments_enabled'), 422);
                abort_unless(in_array($locked->status, ['pending', 'preview', 'payment_rejected'], true), 422, 'Konfirmasi sudah dikirim atau pembayaran sudah selesai.');
                $account = $this->accountFor($locked);
                abort_unless($this->accountReady($account), 503, 'Rekening pembayaran sedang disiapkan. Hubungi layanan Rimba.');
                abort_unless($locked->payment_account, 422, 'Tampilkan rekening transfer pada halaman pembayaran sebelum mengirim konfirmasi.');
                $path = $proof->store('payment-proofs/'.$locked->id, 'local');
                abort_unless(is_string($path) && $path !== '', 503, 'Bukti belum berhasil disimpan. Silakan coba kembali.');
                $locked->paymentConfirmations()->create([
                    'sender_name' => $data['sender_name'], 'transferred_at' => $data['transferred_at'],
                    'proof_path' => $path, 'bank_account' => $account, 'status' => 'pending',
                ]);
                $locked->update(['status' => 'awaiting_confirmation', 'payment_account' => $account]);
            });
        } catch (Throwable $exception) {
            if (is_string($path) && $path !== '') {
                Storage::disk('local')->delete($path);
            }
            throw $exception;
        }
    }

    public function review(Order $order, int $confirmationId, string $decision, ?string $note, User $admin): void
    {
        DB::transaction(function () use ($order, $confirmationId, $decision, $note, $admin): void {
            $locked = Order::lockForUpdate()->findOrFail($order->id);
            abort_unless($locked->isManualTransfer() && ! $locked->is_demo, 422, 'Pesanan ini bukan pembayaran transfer manual.');
            $confirmation = $locked->paymentConfirmations()->latest('id')->first();
            abort_unless($confirmation && $confirmation->id === $confirmationId, 422, 'Konfirmasi sudah berubah. Muat ulang daftar pesanan.');
            if ($locked->isPaid() && $confirmation->status === 'approved' && $decision === 'approve') {
                return;
            }
            abort_unless($locked->status === 'awaiting_confirmation' && $confirmation->status === 'pending', 422, 'Pembayaran tidak sedang menunggu konfirmasi.');
            $approved = $decision === 'approve';
            $confirmation->update(['status' => $approved ? 'approved' : 'rejected', 'reviewed_by' => $admin->id, 'reviewed_at' => now(), 'review_note' => $note]);
            $locked->update(['status' => $approved ? 'paid' : 'payment_rejected', 'paid_at' => $approved ? now() : null]);
        });
        Log::info('rimba.payment.manually_reviewed', ['order_id' => $order->id, 'confirmation_id' => $confirmationId, 'admin_id' => $admin->id, 'decision' => $decision]);
    }

    public function proof(Order $order, PaymentConfirmation $confirmation, PrivateFilePath $paths): BinaryFileResponse
    {
        abort_unless($confirmation->order_id === $order->id, 404);
        $path = $paths->resolve('payment-proofs/'.$order->id, $confirmation->proof_path);
        abort_unless($path, 404);

        return response()->download($path, 'bukti-transfer-'.$confirmation->id.'.'.pathinfo($path, PATHINFO_EXTENSION), ['Cache-Control' => 'no-store, private', 'X-Content-Type-Options' => 'nosniff']);
    }
}
