<aside class="rimba-site-loader" data-site-loading hidden role="status" aria-live="polite" aria-atomic="true">
    <div class="rimba-site-loader__body">
        <img class="rimba-site-loader__art" src="{{ asset('assets/states/state-loading.webp') }}" alt="" width="144" height="144">
        <div class="rimba-site-loader__identity">
            <span class="rimba-state-wordmark" role="img" aria-label="Rimba"></span>
            <svg class="rimba-journey" viewBox="0 0 200 24" fill="none" aria-hidden="true"><path d="M2 17C34 17 39 4 75 4s43 16 77 16 32-12 46-12" pathLength="1"/><circle r="2.5"/></svg>
            <span class="rimba-site-loader__journey" aria-hidden="true">your journey</span>
            <p data-site-loading-label>{{ __('Memuat halaman Anda…') }}</p>
        </div>
        <button class="rimba-loader-dismiss" type="button" data-dismiss-site-loading hidden>{{ __('Tutup indikator') }}</button>
    </div>
</aside>
