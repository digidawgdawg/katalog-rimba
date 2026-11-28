<x-customer-workspace title="Status Pembayaran">
    @php($demoEnabled = \App\Services\DemoPayments::enabled())
    <section class="payment-workspace">
        <header class="customer-page-heading"><h1>Status Pembayaran</h1><p>Paket {{ $order->plan_snapshot['name'] }} · {{ $order->invitation?->details['title'] ?? 'Undangan digital' }}</p></header>
        @if($order->is_demo)<p class="payment-demo-notice"><strong>SIMULASI — tidak ada uang yang dipindahkan.</strong><br>{{ $order->payment_type === 'bank_transfer' ? 'Uji konfirmasi transfer dan aktivasi dashboard tanpa mengirim uang.' : 'QR ini untuk kamera atau Google Lens, bukan aplikasi bank/e-wallet.' }}</p>@endif
        <article class="payment-status-card">
            <x-payment-art :state="$order->isPaid() ? 'paid' : $order->status" />
            <p class="form-help">Nomor pesanan: {{ $order->reference }}</p>
            @if($order->isPaid())
                <h2>{{ $order->is_demo ? 'Simulasi pembayaran berhasil.' : 'Pembayaran berhasil.' }}</h2>
                <p>Undangan Anda siap dilengkapi. Pilih langkah berikutnya.</p>
                <div class="card-actions"><a class="button" href="{{ route('invitations.edit', $order->invitation) }}">Lanjutkan ke Editor</a><a class="text-link" href="{{ route('orders.receipt', $order->reference) }}">Cetak struk{{ $order->is_demo ? ' simulasi' : '' }}</a></div>
            @elseif(in_array($order->status, ['pending', 'preview'], true))
                <h2 data-payment-status data-current-status="{{ $order->status }}" data-status-url="{{ route('orders.status', $order->reference) }}" data-dashboard-url="{{ route('dashboard', ['payment' => 'confirmed']) }}">Menunggu pembayaran{{ $order->is_demo ? ' (simulasi)' : '' }}</h2>
                <p class="payment-total">Rp{{ number_format($order->total, 0, ',', '.') }}</p>
                <p class="form-help" data-payment-feedback role="status" aria-live="polite">Status diperiksa otomatis. Setelah pembayaran berhasil, Anda akan diarahkan ke dashboard.</p>
                @if($order->is_demo && $demoEnabled)
                    @if($order->payment_type === 'bank_transfer')
                    <p>Metode: Transfer bank · Virtual Account {{ strtoupper($order->payment_bank) }} (simulasi).</p>
                    <p>Nomor Virtual Account asli tersedia setelah pembayaran Midtrans diaktifkan. Gunakan tombol berikut untuk mencoba pembayaran berhasil dan membuka dashboard.</p>
                    @else
                    <img class="payment-demo-qr" src="{{ asset('assets/payment-demo-qr.png') }}" alt="QR untuk membuka halaman simulasi pembayaran Rimba" width="444" height="444">
                    <p>Pindai dengan kamera atau Google Lens, lalu masuk memakai akun yang sama. Komputer dan ponsel harus berada di Wi-Fi yang sama.</p>
                    <div class="card-actions"><a class="text-link" href="{{ route('payments.demo') }}" target="_blank" rel="noopener">Buka halaman simulasi</a><a class="text-link" href="{{ asset('assets/payment-demo-qr.png') }}" download="rimba-qr-demo.png">Unduh QR dummy</a></div>
                    @endif
                    <div class="payment-demo-actions">
                        <form method="POST" action="{{ route('orders.demo.outcome', $order->reference) }}">@csrf<input type="hidden" name="outcome" value="success"><button class="button" type="submit">Simulasikan Berhasil</button></form>
                        <form method="POST" action="{{ route('orders.demo.outcome', $order->reference) }}">@csrf<input type="hidden" name="outcome" value="pending"><button class="button button-outline" type="submit">Masih Diproses</button></form>
                    </div>
                    <details class="payment-demo-options"><summary>Uji pembayaran gagal atau kedaluwarsa</summary><div class="payment-demo-actions">
                        @foreach(['failed' => 'Simulasikan Gagal', 'expired' => 'Simulasikan Kedaluwarsa'] as $outcome => $label)
                            <form method="POST" action="{{ route('orders.demo.outcome', $order->reference) }}">@csrf<input type="hidden" name="outcome" value="{{ $outcome }}"><button class="button button-outline" type="submit">{{ $label }}</button></form>
                        @endforeach
                    </div></details>
                @elseif($order->is_demo)
                    <p>Mode simulasi sedang dinonaktifkan. Pesanan ini bukan transaksi pembayaran asli.</p>
                @elseif($demoEnabled && !$order->transaction_id && !$order->qr_url && !$order->va_number)
                    <p>Pesanan ini belum memiliki transaksi penyedia pembayaran. Anda dapat menggunakannya untuk simulasi tanpa uang.</p>
                    <form method="POST" action="{{ route('orders.demo.start', $order->reference) }}" class="card-actions">@csrf<button class="button" type="submit">Mulai Simulasi Pembayaran</button></form>
                @elseif($order->payment_type === 'bank_transfer' && $order->va_number)
                    <dl class="payment-transfer-details">
                        <div class="summary-row"><dt>Bank tujuan</dt><dd><strong>{{ strtoupper($order->payment_bank) }} Virtual Account</strong></dd></div>
                        <div class="summary-row"><dt>Nomor Virtual Account</dt><dd><strong>{{ $order->va_number }}</strong></dd></div>
                    </dl>
                    <ol>
                        <li>Buka aplikasi atau ATM bank Anda, lalu pilih pembayaran Virtual Account {{ strtoupper($order->payment_bank) }}.</li>
                        <li>Masukkan nomor Virtual Account di atas dan periksa total Rp{{ number_format($order->total, 0, ',', '.') }}.</li>
                        <li>Selesaikan pembayaran. Konfirmasi berlangsung otomatis tanpa mengunggah bukti transfer.</li>
                    </ol>
                    <p class="form-help">Simpan nomor pesanan untuk membuka pembayaran ini kembali. Akses editor aktif setelah dana dikonfirmasi masuk.</p>
                @elseif($order->qr_url)
                    <img class="qr-image" src="{{ $order->qr_url }}" alt="QRIS pembayaran pesanan Rimba">
                    <p>Pindai QR menggunakan aplikasi bank atau e-wallet Anda.</p>
                    <a class="text-link" href="{{ $order->qr_url }}" target="_blank" rel="noopener noreferrer">Buka QR untuk disimpan</a>
                @elseif(config('services.midtrans.server_key'))
                    @if($order->payment_type === 'bank_transfer')
                        <p>Bayar melalui transfer ke Virtual Account {{ strtoupper($order->payment_bank ?? config('services.midtrans.bank')) }}. Nomor dibuat khusus untuk pesanan Anda.</p>
                        @if(!$order->transaction_id)<form method="POST" action="{{ route('orders.pay', $order->reference) }}" class="card-actions" data-submit-once data-pending-label="Menyiapkan nomor transfer…">@csrf<button class="button" type="submit"><span data-submit-label>Buat Nomor Transfer</span></button></form>
                        @else<p>Nomor transfer belum tersedia. Gunakan Periksa Status untuk memulihkannya.</p>@endif
                    @else
                        <p>Tampilkan QRIS sesuai total pesanan.</p><form method="POST" action="{{ route('orders.pay', $order->reference) }}" class="card-actions" data-submit-once data-pending-label="Menyiapkan QRIS…">@csrf<button class="button" type="submit"><span data-submit-label>Tampilkan QRIS</span></button></form>
                    @endif
                @else<p>Pembayaran sedang disiapkan. Pesanan Anda sudah tersimpan dan dapat dibuka kembali melalui dashboard.</p>@endif
                @if(!$order->is_demo && config('services.midtrans.server_key'))
                    <form method="POST" action="{{ route('orders.sync', $order->reference) }}" class="card-actions" data-submit-once data-pending-label="Memeriksa pembayaran…">@csrf<button class="button button-outline" type="submit"><span data-submit-label>Periksa Status Pembayaran</span></button></form>
                @endif
                @if(filled($contacts['whatsapp'] ?? null))
                    <div class="card-actions"><a class="text-link" href="https://wa.me/{{ preg_replace('/\D/', '', $contacts['whatsapp']) }}?text={{ rawurlencode('Halo Rimba, saya membutuhkan bantuan untuk pesanan '.$order->reference) }}">Butuh bantuan? Hubungi WhatsApp</a></div>
                    <dialog data-payment-help><h2>Perlu bantuan pembayaran?</h2><p>Pembayaran Anda belum selesai. Simpan nomor pesanan: {{ $order->reference }}</p><a class="button" href="https://wa.me/{{ preg_replace('/\D/', '', $contacts['whatsapp']) }}?text={{ rawurlencode('Bantuan pesanan '.$order->reference) }}">Hubungi WhatsApp</a><form method="dialog"><button class="button button-outline">Kembali</button></form></dialog>
                @endif
            @else
                <h2>{{ ['expired' => 'Pembayaran kedaluwarsa', 'failed' => 'Pembayaran tidak berhasil', 'refunded' => 'Pembayaran dikembalikan'][$order->status] ?? 'Status sedang diperiksa' }}</h2>
                @if($order->is_demo && $demoEnabled && in_array($order->status, ['failed', 'expired'], true))
                    <p>Hasil ini hanya simulasi. Ulangi untuk mencoba alur yang lain.</p>
                    <form method="POST" action="{{ route('orders.demo.outcome', $order->reference) }}" class="card-actions">@csrf<input type="hidden" name="outcome" value="pending"><button class="button" type="submit">Ulangi Simulasi</button></form>
                @elseif(!$order->is_demo && in_array($order->status, ['failed', 'expired'], true) && $order->invitation && !$order->invitation->first_published_at)
                    <p>Pembayaran sebelumnya sudah berakhir. Buat pembayaran baru untuk undangan yang sama; data dan harga paket Anda tetap tersimpan.</p>
                    <form method="POST" action="{{ route('orders.retry', $order->reference) }}" class="card-actions" data-submit-once data-pending-label="Memeriksa pembayaran sebelumnya…">@csrf<button class="button" type="submit"><span data-submit-label>Buat Pembayaran Baru</span></button></form>
                @else<p>Pesanan ini tidak memiliki pembayaran aktif. Periksa dashboard atau hubungi layanan Rimba.</p>@endif
            @endif
        </article>
        <div class="card-actions"><a class="text-link" href="{{ route('dashboard') }}">Kembali ke dashboard</a></div>
    </section>
</x-customer-workspace>
