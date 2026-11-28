@props(['state' => 'pending'])
<div class="rimba-payment-art" data-payment-art data-state="{{ $state }}" aria-hidden="true">
    <img src="{{ asset('assets/states/state-payment.webp') }}" alt="" width="260" height="260" decoding="async">
    <span class="rimba-payment-art__seal">
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <g class="rimba-payment-art__clock"><circle cx="16" cy="16" r="10"/><path class="rimba-payment-art__hand" d="M16 9v7l5 3"/></g>
            <path class="rimba-payment-art__check" d="m7 16 6 6L25 10" pathLength="1"/>
            <g class="rimba-payment-art__pause"><path d="M12 9v14M20 9v14"/></g>
        </svg>
    </span>
</div>
