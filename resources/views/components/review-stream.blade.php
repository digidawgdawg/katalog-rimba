@props(['reviews'])
@php($shownReviews = array_values(array_slice($reviews, 0, 10)))
@php($reviewCount = count($shownReviews))
<section id="review" class="site-review" aria-labelledby="review-heading">
    <div class="container">
        @if($reviewCount > 0)
            @push('metadata')
                <script src="{{ asset('assets/review-carousel.js') }}?v={{ filemtime(public_path('assets/review-carousel.js')) }}" defer></script>
            @endpush
            <div class="site-review-head">
                <p class="site-review-eyebrow">{{ __('Ulasan pelanggan') }}</p>
                <h2 id="review-heading">{{ __('Kisah yang telah dibagikan.') }}</h2>
                <a class="site-link" href="{{ route('dashboard') }}">{{ __('Bagikan pengalaman Anda') }}</a>
            </div>
            <div class="site-review-carousel" data-review-carousel data-review-interval="7000" role="region" aria-roledescription="{{ __('carousel') }}" aria-label="{{ __('Ulasan pelanggan') }}">
                <div class="site-review-stage" aria-live="polite">
                    @foreach($shownReviews as $review)
                        <figure @class(['site-review-plate', 'has-picture' => !empty($review['theme_image']), 'is-active' => $loop->first]) data-review-card aria-roledescription="{{ __('slide') }}" aria-label="{{ __(':current dari :total', ['current' => $loop->iteration, 'total' => $reviewCount]) }}">
                            @if(!empty($review['theme_image']))
                                <div class="site-review-print">
                                    <img src="{{ $review['theme_image'] }}" alt="{{ !empty($review['theme']) ? __('Tampilan undangan :name', ['name' => $review['theme']]) : '' }}" width="1080" height="1350" loading="lazy" decoding="async">
                                </div>
                            @endif
                            <div class="site-review-words">
                                <span class="site-review-mark" aria-hidden="true">&ldquo;</span>
                                <blockquote><p>{{ $review['text'] }}</p></blockquote>
                                <figcaption>
                                    <span class="site-review-signature">
                                        <span class="site-review-monogram" aria-hidden="true">{{ collect(preg_split('/\s*&\s*/u', (string) $review['name']))->filter()->take(2)->map(fn (string $part): string => mb_strtoupper(mb_substr(trim($part), 0, 1)))->implode('&') }}</span>
                                        <x-review-byline :review="$review" />
                                    </span>
                                    @if(!empty($review['theme']))<span class="site-review-theme">{{ $review['theme'] }}</span>@endif
                                </figcaption>
                            </div>
                        </figure>
                    @endforeach
                </div>
                @if($reviewCount > 1)
                    <div class="site-review-controls" data-review-controls hidden>
                        <p class="site-review-count"><span data-review-current>01</span><span aria-hidden="true"> / </span><span class="visually-hidden">{{ __('dari') }}</span><span>{{ str_pad((string) $reviewCount, 2, '0', STR_PAD_LEFT) }}</span></p>
                        <span class="site-review-progress" aria-hidden="true"><span data-review-progress></span></span>
                    </div>
                @endif
            </div>
        @else
            <div class="site-review-empty">
                <h2 id="review-heading">{{ __('Ulasan pelanggan') }}</h2>
                <p>{{ __('Ulasan pelanggan akan tampil di sini setelah disetujui.') }}</p>
                <a class="site-link" href="{{ route('dashboard') }}">{{ __('Bagikan pengalaman Anda') }}</a>
            </div>
        @endif
    </div>
</section>
