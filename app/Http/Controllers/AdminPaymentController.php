<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\PaymentConfirmation;
use App\Models\SiteSetting;
use App\Services\ManualTransferPayments;
use App\Services\PrivateFilePath;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AdminPaymentController extends Controller
{
    public function account(Request $request): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate([
            'bank_name' => ['required', 'string', 'max:100'],
            'account_number' => ['required', 'string', 'regex:/^[0-9]{6,30}$/D'],
            'account_holder' => ['required', 'string', 'max:150'],
            'instructions' => ['nullable', 'string', 'max:1000'],
        ], ['account_number.regex' => 'Nomor rekening harus berisi 6–30 digit tanpa spasi.']);
        $setting = SiteSetting::updateOrCreate(['key' => 'payment_account'], ['value' => $data]);
        if ($setting->wasRecentlyCreated || $setting->wasChanged('value')) {
            Log::notice('rimba.payment.account_updated', [
                'admin_id' => $request->user('admin')->id,
                'account_number_last_four' => substr($data['account_number'], -4),
            ]);
        }

        return redirect()->route('admin.section', 'payments')->with('status', 'Rekening pembayaran berhasil disimpan.');
    }

    public function review(Request $request, Order $order, ManualTransferPayments $payments): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate([
            'confirmation_id' => ['required', 'integer', 'min:1'],
            'decision' => ['required', 'in:approve,reject'],
            'review_note' => ['required_if:decision,reject', 'nullable', 'string', 'max:1000'],
        ], ['review_note.required_if' => 'Tulis alasan penolakan agar pelanggan dapat memperbaiki konfirmasinya.']);
        $payments->review($order, (int) $data['confirmation_id'], $data['decision'], $data['review_note'] ?? null, $request->user('admin'));

        return redirect()->route('admin.section', 'orders')->with('status', $data['decision'] === 'approve' ? 'Pembayaran disetujui. Akses editor pelanggan sudah aktif.' : 'Konfirmasi ditolak. Pelanggan dapat mengirim bukti yang benar.');
    }

    public function proof(Order $order, PaymentConfirmation $confirmation, ManualTransferPayments $payments, PrivateFilePath $paths): BinaryFileResponse
    {
        Gate::authorize('admin');

        return $payments->proof($order, $confirmation, $paths);
    }
}
