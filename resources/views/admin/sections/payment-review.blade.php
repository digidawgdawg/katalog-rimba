@if($order->isManualTransfer() && $order->latestPaymentConfirmation)
    @php($confirmation = $order->latestPaymentConfirmation)
    @php($editingPayment = old('confirmation_id') == $confirmation->id && $errors->any())
    <details class="admin-payment-review" @if($editingPayment) open @endif>
        <summary>{{ $order->status === 'awaiting_confirmation' ? 'Periksa pembayaran' : 'Detail konfirmasi pembayaran' }}</summary>
        <p>Pengirim: <strong>{{ $confirmation->sender_name }}</strong><br>Tanggal transfer: {{ $confirmation->transferred_at->format('d/m/Y') }}<br>Total pesanan: <strong>Rp{{ number_format($order->total, 0, ',', '.') }}</strong></p>
        <p>Rekening tujuan: {{ $confirmation->bank_account['bank_name'] }} {{ $confirmation->bank_account['account_number'] }}<br>Atas nama {{ $confirmation->bank_account['account_holder'] }}</p>
        <a class="text-link" href="{{ route('admin.payments.proof', [$order->reference, $confirmation]) }}">Unduh Bukti Transfer</a>
        @if($order->status === 'awaiting_confirmation' && $confirmation->status === 'pending')
            <p>Setujui hanya setelah nominal dan dana masuk cocok dengan mutasi rekening Anda.</p>
            <form method="POST" action="{{ route('admin.payments.review', $order->reference) }}" class="form-stack" data-submit-once data-pending-label="Menyetujui…">
                @csrf @method('PATCH')<input type="hidden" name="confirmation_id" value="{{ $confirmation->id }}"><input type="hidden" name="decision" value="approve">
                <button class="button" type="submit"><span data-submit-label>Setujui Pembayaran</span></button>
            </form>
            <details class="admin-payment-reject" @if($editingPayment) open @endif><summary>Tolak konfirmasi pembayaran</summary>
            <form method="POST" action="{{ route('admin.payments.review', $order->reference) }}" class="form-stack" data-submit-once data-pending-label="Menyimpan penolakan…">
                @csrf @method('PATCH')<input type="hidden" name="confirmation_id" value="{{ $confirmation->id }}"><input type="hidden" name="decision" value="reject">
                <label for="reject-payment-{{ $confirmation->id }}">Alasan penolakan</label><textarea id="reject-payment-{{ $confirmation->id }}" name="review_note" required maxlength="1000" rows="3" @if($editingPayment && $errors->has('review_note')) aria-invalid="true" aria-describedby="reject-payment-error-{{ $confirmation->id }}" @endif>{{ $editingPayment ? old('review_note') : '' }}</textarea>
                @if($editingPayment)@error('review_note')<span id="reject-payment-error-{{ $confirmation->id }}" class="field-error">{{ $message }}</span>@enderror @endif
                <button class="button button-outline" type="submit"><span data-submit-label>Tolak Konfirmasi</span></button>
            </form>
            </details>
        @else
            <p>{{ $confirmation->status === 'approved' ? 'Disetujui' : 'Ditolak' }} pada {{ $confirmation->reviewed_at?->timezone('Asia/Jakarta')->format('d/m/Y H:i') }} WIB.</p>
            @if($confirmation->review_note)<p>{{ $confirmation->review_note }}</p>@endif
        @endif
    </details>
@endif
