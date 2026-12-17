<x-layout :title="__('Undangan Digital Rimba untuk Anda')" :append-brand="false" :text-morph="false">
    @push('metadata')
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
    @php
        $heroTitle = (string) $copy['hero_title'];
        $heroBreak = mb_strpos($heroTitle, ', ');
        $heroLead = $heroBreak === false ? $heroTitle : mb_substr($heroTitle, 0, $heroBreak + 1);
        $heroAccent = $heroBreak === false ? '' : mb_substr($heroTitle, $heroBreak + 1);
    @endphp
    <section class="site-hero design-hero photo-hero" aria-labelledby="hero-heading">
        <div class="container site-hero-grid">
            <div class="site-hero-copy">
                <h1 id="hero-heading"><span>{{ $heroLead }}</span> @if($heroAccent !== '')<em>{{ ltrim($heroAccent) }}</em>@endif</h1>
                <p class="lead">{{ __('Undangan digital personal untuk hari istimewa Anda.') }}</p>
                <div class="site-actions">
                    <a class="site-button" href="{{ route('catalog') }}">{{ __('Pilih desain undangan') }}</a>
                    <a class="site-button site-button-quiet" href="#package">{{ __('Lihat paket & harga') }}</a>
                </div>
                @if($plans->isNotEmpty())
                    <p class="site-hero-note">{{ __('Mulai dari') }} <strong>Rp{{ number_format($plans->min('price'), 0, ',', '.') }}</strong></p>
                @endif
            </div>
            <div class="site-hero-visual">
                <picture class="site-hero-photo" data-slot="hero" data-kind="photo" data-alt="{{ __('Foto pasangan') }}">
                    @if(!$heroImageUrl)<source media="(max-width:767px)" srcset="{{ asset('assets/hero-couple-small.webp') }}">@endif
                    <img src="{{ $heroImageUrl ?? asset('assets/hero-couple.webp') }}" alt="" width="1672" height="941" fetchpriority="high">
                </picture>
                <figure class="site-hero-phone" data-slot="hero-invitation" data-kind="product" data-alt="Arum Velours">
                    <img src="{{ asset('assets/showcase/invitation-arum-velours.webp') }}" alt="{{ __('Tampilan undangan :name', ['name' => 'Arum Velours']) }}" width="780" height="1688" decoding="async">
                </figure>
                <p class="site-hero-caption" aria-hidden="true"><em>Arum Velours</em></p>
            </div>
        </div>
    </section>
    <x-benefit-stats :title="$copy['benefit_title']" :description="$copy['benefit_description']" :items="$copy['benefits']" />
    <section id="process" class="site-process" aria-labelledby="process-heading">
        <div class="container site-rows">
            <div class="site-rows-head">
                <h2 id="process-heading">{{ __('Tiga langkah menuju hari istimewa.') }}</h2>
                <a class="site-link" href="{{ route('ordering-guide') }}">{{ __('Baca panduan pemesanan') }}</a>
            </div>
            <ol class="site-steps">
                @foreach($copy['process'] as $item)
                    <li class="process-item"><h3>{{ $item['title'] }}</h3><p>{{ $item['text'] }}</p></li>
                @endforeach
            </ol>
        </div>
    </section>
    <x-review-stream :reviews="$copy['reviews']" />
    <section id="catalog" class="site-catalog" aria-labelledby="catalog-heading">
        <div class="container">
            <div class="site-split-head">
                <h2 id="catalog-heading" class="preserve-lines">{{ $copy['catalog_title'] }}</h2>
                <p class="lead">{{ $copy['catalog_description'] }}</p>
            </div>
            @if($featuredThemes->isNotEmpty())
                <ul @class(['site-showcase', 'is-count-'.min($featuredThemes->count(), 4)]) role="list">
                    @foreach($featuredThemes as $theme)
                        @php($previewImage = $theme->catalogPreviewUrl())
                        <li>
                            <a href="{{ route('preview', ['theme' => $theme->slug]) }}" target="_blank" rel="noopener" aria-label="{{ __('Lihat undangan :name', ['name' => $theme->name]) }}, {{ __('terbuka di tab baru') }}">
                                <span class="site-showcase-cover">
                                    @if($previewImage)
                                        <img src="{{ $previewImage }}" alt="" width="1080" height="1350" loading="lazy" decoding="async">
                                    @else
                                        <x-theme-art :design="$theme->design" :name="$theme->name" />
                                    @endif
                                </span>
                                <span class="site-showcase-name">{{ $theme->name }}</span>
                                <span class="site-showcase-category">{{ __($theme->category) }}</span>
                            </a>
                        </li>
                    @endforeach
                </ul>
            @endif
            <div class="site-catalog-action">
                <a class="site-button site-button-quiet catalog-action" href="{{ route('catalog') }}">{{ __('Jelajahi Katalog') }}</a>
            </div>
        </div>
    </section>
    <section id="package" class="site-packages" aria-labelledby="package-heading">
        <div class="container">
            <div class="site-split-head">
                <h2 id="package-heading" class="preserve-lines">{{ $copy['package_title'] }}</h2>
                <p class="lead">{{ $copy['package_description'] }}</p>
            </div>
            @if($selectedTheme)
                <div class="design-selection">
                    <span>{{ __('Desain pilihan Anda') }}</span>
                    <strong>{{ $selectedTheme->name }}</strong>
                    <a class="text-link" href="{{ route('catalog') }}">{{ __('Ganti desain') }}</a>
                </div>
                <p class="form-help">{{ __('Selanjutnya, pilih paket di bawah untuk melanjutkan pesanan.') }}</p>
            @endif
            <section class="package-common" aria-labelledby="package-common-title">
                <h3 id="package-common-title">{{ count($packageFeatures['shared']) > 0 ? __('Termasuk di semua paket') : __('Cara memesan') }}</h3>
                @if(count($packageFeatures['shared']) > 0)
                    <ul>
                        @foreach($packageFeatures['shared'] as $feature)
                            <li>{{ __($feature) }}</li>
                        @endforeach
                    </ul>
                @endif
                <div class="package-guide"><a class="site-link" href="{{ route('ordering-guide', ['tema' => $selectedTheme?->slug]) }}">{{ __('Baca panduan pemesanan') }}</a></div>
            </section>
            @if($plans->count() > 1)
                <div class="package-navigation" data-package-navigation hidden aria-label="{{ __('Pilih paket untuk dibandingkan') }}"><div>@foreach($plans as $plan)<button type="button" data-package-target="{{ $loop->index }}" aria-controls="package-plan-{{ $plan->id }}" aria-pressed="{{ $loop->first ? 'true' : 'false' }}">{{ $plan->name }}</button>@endforeach</div><span data-package-position aria-live="polite" aria-atomic="true">1 / {{ $plans->count() }}</span></div>
                <p class="package-swipe-hint">{{ __('Geser untuk membandingkan paket') }}</p>
            @endif
            <div class="package-grid" data-package-carousel tabindex="0" role="region" aria-label="{{ __('Pilihan paket undangan') }}">
                @forelse($plans as $plan)
                    <x-package-offer :plan="$plan" :benefits="$packageFeatures['plans'][$plan->id]" :summary="$packageFeatures['summaries'][$plan->id]" :groups="$packageFeatures['groups'][$plan->id]" :has-shared-features="count($packageFeatures['shared']) > 0" :selected-theme="$selectedTheme" :tier="$loop->iteration" />
                @empty
                    <p>{{ __('Pilihan paket sedang disiapkan.') }}</p>
                @endforelse
            </div>
            @if($plans->isNotEmpty())
                <p class="package-period-note">{{ __('Masa aktif dimulai saat undangan pertama kali dipublikasikan.') }}</p>
            @endif
            <p class="purchase-terms">{{ __('Satu akun untuk satu undangan. Paket tidak dapat di-upgrade setelah pemesanan.') }}</p>
        </div>
    </section>

    <x-watermelon-faq :items="$copy['faq']" />
</x-layout>
