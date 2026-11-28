<x-error-state code="500" heading="Ada jeda dalam perjalanan." message="Server belum dapat menyelesaikan permintaan Anda. Coba kembali beberapa saat lagi." art="server">
    <div class="rimba-state-actions">
        @if(request()->isMethod('GET'))
            <a class="rimba-state-button" href="{{ request()->fullUrl() }}" rel="nofollow">{{ __('Coba muat ulang') }}</a>
            <a class="rimba-state-link" href="/">{{ __('Kembali ke beranda') }}</a>
        @else
            <a class="rimba-state-button" href="{{ request()->is('admin', 'admin/*') ? '/admin' : '/dashboard' }}">{{ __('Periksa dashboard') }}</a>
            <a class="rimba-state-link" href="/">{{ __('Kembali ke beranda') }}</a>
        @endif
    </div>
    <p class="rimba-error-note">{{ __('Jika ini terjadi saat pembayaran, periksa status pesanan di dashboard sebelum mencoba transaksi kembali.') }}</p>
</x-error-state>
