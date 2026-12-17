@props(['plan', 'benefits', 'hasSharedFeatures' => false, 'selectedTheme' => null, 'summary' => [], 'groups' => [], 'tier' => null])
@php($hasDiscount = $plan->original_price !== null && $plan->original_price > $plan->price)

<article class="package-card" id="package-plan-{{ $plan->id }}" data-package-name="{{ $plan->name }}" @if($tier) data-package-tier="{{ $tier }}" @endif>
    <div class="package-offer-heading">
        <h3>{{ $plan->name }}</h3>
        <div class="package-offer-price">
            @if($hasDiscount)
                <p class="package-original-price"><span class="sr-only">{{ __('Harga sebelum diskon') }} </span><del>Rp{{ number_format($plan->original_price, 0, ',', '.') }}</del><span class="package-saving">{{ __('Hemat :percent%', ['percent' => (int) round(($plan->original_price - $plan->price) / $plan->original_price * 100)]) }}</span></p>
            @endif
            <p class="price"><span>Rp</span>{{ number_format($plan->price, 0, ',', '.') }}</p>
        </div>
    </div>
    <dl class="package-facts">
        <div><dt>{{ __('Masa aktif') }}<span class="package-fact-note">{{ __('Sejak terbit') }}</span></dt><dd>{{ $plan->duration_years ? __(':years tahun', ['years' => $plan->duration_years]) : __('Selamanya') }}</dd></div>
        <div><dt>{{ __('Galeri foto') }}</dt><dd>{{ isset($plan->limits['photos']) ? __(':count foto', ['count' => $plan->limits['photos']]) : __('Tanpa batas') }}</dd></div>
    </dl>
    <div class="package-advantages">
        @if(count($summary) > 0)
            <p>{{ __('Sudah termasuk') }}</p>
            <ul>@foreach($summary as $feature)<li>{{ __($feature) }}</li>@endforeach</ul>
        @elseif(count($groups) > 0)
            <div class="package-benefit-groups">
                @foreach($groups as $label => $items)
                    <section class="package-benefit-group">
                        <h4>{{ __($label) }}</h4>
                        <ul>@foreach($items as $item)<li>{{ __($item) }}</li>@endforeach</ul>
                    </section>
                @endforeach
            </div>
        @elseif(count($benefits) > 0)
            <p>{{ $hasSharedFeatures ? __('Tambahan untuk paket ini') : __('Benefit paket ini') }}</p>
            <ul>
                @foreach($benefits as $benefit)
                    <li>{{ __($benefit) }}</li>
                @endforeach
            </ul>
        @elseif($hasSharedFeatures)
            <p class="package-included-note">{{ __('Seluruh fitur bersama sudah termasuk.') }}</p>
        @endif
    </div>
    <div class="package-offer-actions">
        <a class="button" href="{{ route('checkout', ['paket' => $plan->slug, 'tema' => $selectedTheme?->slug]) }}">
            {{ __('Pilih') }} {{ $plan->name }}
        </a>
    </div>
</article>
