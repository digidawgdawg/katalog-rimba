<div data-admin-live="orders">
    <p class="admin-list-total">{{ number_format($orders->total(), 0, ',', '.') }} pesanan{{ $filters['q'] || $filters['publication'] || $filters['payment'] ? ' sesuai pencarian' : '' }}</p>
    <div class="table-wrap">
        <table class="admin-table admin-order-table"><caption class="visually-hidden">Daftar pesanan pelanggan</caption><thead><tr><th scope="col">Pelanggan & pesanan</th><th scope="col">Undangan & paket</th><th scope="col">Pembayaran</th><th scope="col">Tindakan</th></tr></thead>
            <tbody>@forelse($orders as $order)
                @php($invitation = $order->invitation)
                @php($isPublic = $invitation?->published_at && !$invitation->isExpired() && $order->allowsInvitationAccess())
                <tr>
                    <td data-label="Pelanggan"><strong>{{ $order->user->name }}</strong><small>{{ $order->user->email }}</small><small>{{ $order->created_at->format('d/m/Y') }}</small><small class="admin-reference" title="{{ $order->reference }}">Kode {{ $order->reference }}</small></td>
                    <td data-label="Undangan"><strong>{{ $invitation?->details['title'] ?? 'Belum dibuat' }}</strong>
                        @if($invitation)<small>{{ !$invitation->published_at ? 'Belum terbit' : ($invitation->isExpired() ? 'Masa aktif berakhir' : ($isPublic ? 'Terbit' : 'Akses belum aktif')) }}</small><small class="admin-reference">/u/{{ $invitation->slug }}</small>@endif
                        <small class="admin-meta"><span>{{ $order->plan_snapshot['name'] }}</span><span>Rp{{ number_format($order->total, 0, ',', '.') }}</span></small>
                    </td>
                    <td data-label="Pembayaran"><span class="admin-status-group">@if($order->is_demo)<span class="admin-status" data-status="demo">Simulasi</span>@endif<span class="admin-status" data-status="{{ $order->status }}">{{ !config('rimba.payments_enabled') && in_array($order->status, ['pending', 'preview']) ? 'Akses langsung' : config('rimba.admin_order_labels.'.$order->status, 'Status lainnya') }}</span></span></td>
                    <td data-label="Tindakan">
                        @if($isPublic)<a class="text-link" href="{{ route('invitations.show', $invitation->slug) }}" target="_blank" rel="noopener">Lihat undangan</a>@endif
                        @if($invitation?->published_at)
                            <details class="admin-hide-confirmation"><summary>Sembunyikan undangan</summary>
                                <p>Undangan {{ $invitation->slug }} tidak dapat dibuka tamu setelah disembunyikan.</p>
                                <form method="POST" action="{{ route('admin.invitations.unpublish', $invitation) }}">@csrf @method('DELETE')<button class="admin-danger-button" type="submit">Ya, sembunyikan</button></form>
                            </details>
                        @elseif(!$isPublic)<span class="form-help">{{ $order->isManualTransfer() && $order->latestPaymentConfirmation ? 'Konfirmasi di bawah.' : 'Belum ada tindakan.' }}</span>@endif
                    </td>
                </tr>
                @if($order->isManualTransfer() && $order->latestPaymentConfirmation)<tr class="admin-order-payment"><td colspan="4">@include('admin.sections.payment-review', ['order' => $order])</td></tr>@endif
            @empty<tr class="admin-empty-row"><td colspan="4">{{ $filters['q'] !== '' || $filters['publication'] !== '' || $filters['payment'] !== '' ? 'Tidak ada pesanan yang sesuai. Coba kata pencarian atau filter lain.' : 'Belum ada pesanan.' }}</td></tr>@endforelse</tbody>
        </table>
    </div>
    <x-admin-pagination :paginator="$orders" />
</div>
