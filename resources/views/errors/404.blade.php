<x-error-state code="404" heading="Halaman belum ditemukan." message="Mungkin tautannya berubah, atau alamatnya belum tepat. Mari kembali menemukan jalan menuju hari istimewa Anda." art="missing">
    <div class="rimba-state-actions"><a class="rimba-state-button" href="/">{{ __('Kembali ke beranda') }}</a><a class="rimba-state-link" href="{{ route('catalog') }}">{{ __('Lihat koleksi undangan') }}</a></div>
    <p class="rimba-error-note">{{ __('Mencari undangan? Periksa kembali tautan yang dibagikan oleh pasangan.') }}</p>
</x-error-state>
