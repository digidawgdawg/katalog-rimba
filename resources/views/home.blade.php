<x-layout :title="__('Undangan Digital Rimba untuk Anda')" :append-brand="false">
    @push('metadata')
        <link rel="stylesheet" href="{{ asset('assets/marketing-refinement.css') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/marketing-refinement.css')) }}">
        @php
            $productData = ['@context' => 'https://schema.org', '@graph' => $plans->map(fn ($plan) => [
                '@type' => 'Product', 'name' => 'Rimba '.$plan->name,
                'description' => __('Undangan digital'), 'image' => asset('assets/logo.png'),
                'offers' => ['@type' => 'Offer', 'priceCurrency' => 'IDR', 'price' => $plan->price,
                    'url' => route('checkout', ['paket' => $plan->slug]), 'availability' => 'https://schema.org/InStock'],
            ])->all()];
        @endphp
        <script type="application/ld+json" nonce="{{ request()->attributes->get('csp_nonce') }}">@json($productData)</script>
    @endpush
    <section class="hero design-hero photo-hero cinematic-hero">
        <picture class="hero-photo">
            @if(!$heroImageUrl)<source media="(max-width:767px)" srcset="{{ asset('assets/hero-couple-small.webp') }}">@endif
            <img src="{{ $heroImageUrl ?? asset('assets/hero-couple.webp') }}" alt="" width="1672" height="941" fetchpriority="high">
        </picture>
        <div class="container hero-inner">
            <div class="hero-copy">
                <h1>{{ $copy['hero_title'] }}</h1>
                <p class="hero-description" data-text-morph-ignore>{{ __('Undangan digital personal untuk hari istimewa Anda.') }}</p>
                <div class="hero-ordering-actions" data-text-morph-ignore>
                    <a class="button rimba-action-button" href="{{ route('catalog') }}">
                        <span>{{ __('Mulai buat undangan') }}</span>
                        <span class="hero-action-icon" aria-hidden="true"><svg class="rimba-action-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></span>
                    </a>
                </div>
            </div>
        </div>
    </section>
    <x-benefit-stats :title="$copy['benefit_title']" :description="$copy['benefit_description']" :items="$copy['benefits']" />
    <section id="process" class="section editorial-process">
        <div class="container">
            <div class="section-heading"><span class="eyebrow">02 / THE PROCESS</span><h2>{{ __('Tiga langkah menuju hari istimewa.') }}</h2></div>
            <ol class="process-grid">
                @foreach($copy['process'] as $item)
                    <li class="process-item"><div><h3>{{ $item['title'] }}</h3><p>{{ $item['text'] }}</p></div></li>
                @endforeach
            </ol>
        </div>
    </section>
    <x-review-stream :reviews="$copy['reviews']" />
    <section id="catalog" class="section catalog-invitation editorial-catalog">
        <div class="container">
            <div class="section-heading">
                <span class="eyebrow">04 / THE CATALOG</span>
                <h2 class="preserve-lines">{{ $copy['catalog_title'] }}</h2>
            </div>
            <div class="catalog-introduction">
                <p>{{ $copy['catalog_description'] }}</p>
                <a class="button catalog-action" href="{{ route('catalog') }}">
                    {{ __('Jelajahi Katalog') }} <span aria-hidden="true">&#8599;</span>
                </a>
            </div>
        </div>
    </section>
    <section id="package" class="section package-section editorial-packages">
        <div class="container">
            <div class="section-heading">
                <span class="eyebrow">05 / THE PACKAGE</span>
                <h2 class="preserve-lines">{{ $copy['package_title'] }}</h2>
                <p>{{ $copy['package_description'] }}</p>
            </div>
            @if($selectedTheme)
                <div class="design-selection">
                    <span>{{ __('Desain pilihan Anda') }}</span>
                    <strong>{{ $selectedTheme->name }}</strong>
                    <a class="text-link" href="{{ route('catalog') }}">{{ __('Ganti desain') }}</a>
                </div>
                <p class="form-help">{{ __('Selanjutnya, pilih paket di bawah untuk melanjutkan pesanan.') }}</p>
            @endif
            <p class="purchase-terms">{{ __('Satu akun untuk satu undangan. Paket tidak dapat di-upgrade setelah pemesanan.') }}</p>
            <section class="package-common" aria-labelledby="package-common-title">
                <h3 id="package-common-title">{{ count($packageFeatures['shared']) > 0 ? __('Termasuk di semua paket') : __('Cara memesan') }}</h3>
                @if(count($packageFeatures['shared']) > 0)
                    <ul>
                        @foreach($packageFeatures['shared'] as $feature)
                            <li>{{ __($feature) }}</li>
                        @endforeach
                    </ul>
                @endif
                <div class="package-guide"><a class="button button-outline" href="{{ route('ordering-guide', ['tema' => $selectedTheme?->slug]) }}">{{ __('Baca panduan pemesanan') }} <span aria-hidden="true">&#8594;</span></a></div>
            </section>
            @if($plans->count() > 1)
                <div class="package-navigation" data-package-navigation hidden aria-label="{{ __('Pilih paket untuk dibandingkan') }}"><div>@foreach($plans as $plan)<button type="button" data-package-target="{{ $loop->index }}" aria-controls="package-plan-{{ $plan->id }}" aria-pressed="{{ $loop->first ? 'true' : 'false' }}">{{ $plan->name }}</button>@endforeach</div><span data-package-position aria-live="polite" aria-atomic="true">1 / {{ $plans->count() }}</span></div>
                <p class="package-swipe-hint">{{ __('Geser untuk membandingkan paket') }} <span aria-hidden="true">&#8596;</span></p>
            @endif
            <div class="package-grid" data-package-carousel tabindex="0" role="region" aria-label="{{ __('Pilihan paket undangan') }}">
                @forelse($plans as $plan)
                    <x-package-offer :plan="$plan" :benefits="$packageFeatures['plans'][$plan->id]" :summary="$packageFeatures['summaries'][$plan->id]" :groups="$packageFeatures['groups'][$plan->id]" :has-shared-features="count($packageFeatures['shared']) > 0" :selected-theme="$selectedTheme" />
                @empty
                    <p>{{ __('Pilihan paket sedang disiapkan.') }}</p>
                @endforelse
            </div>
            @if($plans->isNotEmpty())
                <p class="package-period-note">{{ __('Masa aktif dimulai saat undangan pertama kali dipublikasikan.') }}</p>
            @endif
        </div>
    </section>

    <x-watermelon-faq :items="$copy['faq']" />
</x-layout>
