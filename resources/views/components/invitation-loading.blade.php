@props(['message' => null, 'english' => false, 'motion' => true])

<div class="react-invitation-loading rimba-invitation-loader" data-react-loading data-loading-state="loading" data-loading-motion="{{ $motion ? 'user' : 'reduced' }}" role="status" aria-live="polite" aria-atomic="true">
    <div class="rimba-loading-signature" aria-hidden="true">
        <span class="rimba-loading-logo" data-invitation-loader-logo>
            <span class="rimba-loading-logo-base"></span>
            <span class="rimba-loading-logo-ink"></span>
        </span>
        <svg class="rimba-loading-thread" viewBox="0 0 208 32" fill="none" aria-hidden="true">
            <path class="rimba-loading-thread-base" d="M8 24C50 24 53 8 89 8S139 24 170 16S190 12 200 12" stroke="currentColor" stroke-width="1"/>
            <path class="rimba-loading-thread-ink" d="M8 24C50 24 53 8 89 8S139 24 170 16S190 12 200 12" pathLength="1" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
            <circle class="rimba-loading-traveller" r="2" fill="currentColor"/>
        </svg>
        <p class="rimba-loading-tagline" data-invitation-loader-tagline>your journey</p>
    </div>
    <p class="rimba-loading-status" data-react-status @if(filled($message)) data-custom-loading-message @endif>{{ $message ?: ($english ? 'Preparing your invitation…' : 'Menyiapkan undangan Anda…') }}</p>
    <button class="button rimba-loading-retry" type="button" data-react-retry hidden>{{ $english ? 'Try again' : 'Coba lagi' }}</button>
</div>
