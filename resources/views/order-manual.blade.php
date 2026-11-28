<x-customer-workspace title="Pembayaran Transfer Rekening">
    @php($confirmation = $order->latestPaymentConfirmation)
    <section class="payment-workspace">
        <header class="customer-page-heading"><h1>Pembayaran Transfer Rekening</h1><p>Paket {{ $order->plan_snapshot['name'] }} · {{ $order->invitation?->details['title'] ?? 'Undangan digital' }}</p></header>
        <article class="payment-status-card">
            <x-payment-art :state="$order->status" />
            <p class="form-help">Nomor pesanan: {{ $order->reference }}</p>
            <h2 data-payment-status data-current-status="{{ $order->status }}" data-status-url="{{ route('orders.status', $order->reference) }}" data-dashboard-url="{{ route('dashboard', ['payment' => 'confirmed']) }}">{{ config('rimba.admin_order_labels.'.$order->status, 'Status pembayaran') }}</h2>
            <p class="payment-total">Rp{{ number_format($order->total, 0, ',', '.') }}</p>
            <p class="form-help" data-payment-feedback role="status" aria-live="polite">Akses editor aktif setelah pembayaran disetujui admin. Halaman ini memperbarui status secara otomatis.</p>

            @if($order->status === 'awaiting_confirmation')
                <p>Konfirmasi pembayaran Anda sudah diterima. Admin akan mencocokkan bukti transfer dengan dana yang masuk ke rekening.</p>
                @if($confirmation)
                    <p>Pengirim: <strong>{{ $confirmation->sender_name }}</strong> · Tanggal transfer: {{ $confirmation->transferred_at->format('d/m/Y') }}</p>
                    <a class="text-link" href="{{ route('orders.payment-proof', [$order->reference, $confirmation]) }}" download>Unduh bukti yang dikirim</a>
                @endif
                <p>Anda dapat menutup halaman ini dan kembali melalui dashboard. Setelah disetujui, Anda bisa langsung mengedit undangan.</p>
            @elseif(in_array($order->status, ['pending', 'preview', 'payment_rejected'], true))
                @if($order->status === 'payment_rejected')
                    <div class="notice" role="alert"><strong>Konfirmasi pembayaran perlu diperbaiki.</strong><p>{{ $confirmation?->review_note }}</p></div>
                    <p>Jika Anda sudah transfer, jangan membayar ulang. Periksa alasan admin dan kirim bukti yang benar atau hubungi bantuan.</p>
                @endif
                @if($accountReady && ! $order->payment_account)
                    <p>Tampilkan rekening tujuan untuk melanjutkan pembayaran.</p>
                    <form method="POST" action="{{ route('orders.prepare-payment', $order->reference) }}" data-submit-once data-pending-label="Menyiapkan rekening…">
                        @csrf
                        <button class="button" type="submit"><span data-submit-label>Tampilkan rekening transfer</span></button>
                    </form>
                @elseif($accountReady)
                    <dl class="payment-transfer-details">
                        <div class="summary-row"><dt>Bank tujuan</dt><dd><strong>{{ $account['bank_name'] }}</strong></dd></div>
                        <div class="summary-row"><dt>Nomor rekening</dt><dd><strong>{{ $account['account_number'] }}</strong></dd></div>
                        <div class="summary-row"><dt>Atas nama</dt><dd><strong>{{ $account['account_holder'] }}</strong></dd></div>
                    </dl>
                    <ol><li>Transfer sesuai total pesanan ke rekening di atas.</li><li>Periksa nama penerima dan simpan bukti transfer.</li><li>Isi konfirmasi berikut. Admin akan memeriksa pembayaran secara manual.</li></ol>
                    @if(filled($account['instructions'] ?? null))<p>{{ $account['instructions'] }}</p>@endif
                    <form method="POST" action="{{ route('orders.confirm-payment', $order->reference) }}" enctype="multipart/form-data" class="form-stack payment-confirmation-form" data-submit-once data-pending-label="Mengirim konfirmasi…">
                        @csrf
                        <h3>Konfirmasi Pembayaran</h3>
                        <label for="payment-sender">Nama pemilik rekening pengirim</label>
                        <input id="payment-sender" name="sender_name" value="{{ old('sender_name', auth()->user()->name) }}" required maxlength="100" autocomplete="name" @error('sender_name') aria-invalid="true" aria-describedby="payment-sender-error" @enderror>
                        @error('sender_name')<span id="payment-sender-error" class="field-error">{{ $message }}</span>@enderror
                        <label for="payment-date">Tanggal transfer</label>
                        <input id="payment-date" type="date" name="transferred_at" value="{{ old('transferred_at') }}" max="{{ today()->format('Y-m-d') }}" required @error('transferred_at') aria-invalid="true" aria-describedby="payment-date-error" @enderror>
                        @error('transferred_at')<span id="payment-date-error" class="field-error">{{ $message }}</span>@enderror
                        <label for="payment-proof">Bukti transfer</label>
                        <input id="payment-proof" type="file" name="proof" accept="image/jpeg,image/png,image/webp" required aria-describedby="payment-proof-help{{ $errors->has('proof') ? ' payment-proof-error' : '' }}" @error('proof') aria-invalid="true" @enderror>
                        <p id="payment-proof-help" class="form-help">JPG, PNG, atau WebP, maksimal 5 MB. Bukti hanya dapat diakses oleh Anda dan admin. Pilih ulang file jika konfirmasi belum berhasil dikirim.</p>
                        @error('proof')<span id="payment-proof-error" class="field-error">{{ $message }}</span>@enderror
                        <button class="button" type="submit"><span data-submit-label>Kirim Konfirmasi Pembayaran</span></button>
                    </form>
                @else
                    <p>Rekening pembayaran sedang disiapkan. Pesanan Anda sudah tersimpan. Hubungi layanan Rimba sebelum melakukan transfer.</p>
                @endif
            @else
                <p>Pesanan ini tidak menerima konfirmasi pembayaran baru. Hubungi layanan Rimba untuk bantuan.</p>
            @endif
            <div class="card-actions"><a class="text-link" href="{{ route('orders.show', $order->reference) }}">Perbarui Status</a>
                @if(filled($contacts['whatsapp'] ?? null))<a class="text-link" href="https://wa.me/{{ preg_replace('/\D/', '', $contacts['whatsapp']) }}?text={{ rawurlencode('Halo Rimba, saya membutuhkan bantuan konfirmasi transfer pesanan '.$order->reference) }}">Hubungi Bantuan</a>@endif
            </div>
        </article>
        <div class="card-actions"><a class="text-link" href="{{ route('dashboard') }}">Kembali ke dashboard</a></div>
    </section>
</x-customer-workspace>
