@props(['reviews'])
@push('metadata')
    <link rel="stylesheet" href="{{ asset('assets/review-stream.css') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/review-stream.css')) }}">
    <script src="{{ asset('assets/review-stream.js') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/review-stream.js')) }}" defer></script>
@endpush
{{-- Watermelon Testimonials 4 composition, with moderated Rimba customer reviews. --}}
<section id="review" class="section editorial-reviews watermelon-reviews" data-review-source="watermelon-testimonials-4" @if(count($reviews)) data-review-carousel @endif aria-labelledby="review-heading">
    <div class="container wm-reviews-layout">
        <div class="section-heading wm-reviews-intro">
            <span class="eyebrow">03 / THE REVIEW</span>
            <h2 id="review-heading">{{ count($reviews) ? __('Kisah yang telah dibagikan.') : __('Ulasan pelanggan') }}</h2>
            @if(count($reviews))<p>{{ __('Pengalaman pasangan setelah merangkai undangan bersama Rimba.') }}</p>@endif
        </div>
        @if(count($reviews))
            <div class="review-stage wm-reviews-stage">
                <div class="wm-reviews-viewport" data-review-stream data-review-loop="{{ count($reviews) > 1 ? 'true' : 'false' }}" data-review-interval="3500" @if(count($reviews) > 1) tabindex="0" @endif role="region" aria-label="{{ __('Ulasan pelanggan') }}" aria-live="off">
                    <div class="wm-reviews-track" data-review-track>
                        @foreach($reviews as $review)
                            @php
                                $initials = collect(preg_split('/[\s&+]+/u', trim($review['name']), -1, PREG_SPLIT_NO_EMPTY))
                                    ->take(2)->map(fn ($part) => mb_strtoupper(mb_substr($part, 0, 1)))->implode('');
                            @endphp
                            <figure class="wm-review-card" data-review-card>
                                <figcaption>
                                    <span class="wm-review-avatar" aria-hidden="true">{{ $initials }}</span>
                                    <div class="wm-review-identity">
                                        <strong>{{ $review['name'] }}</strong>
                                        @if(isset($review['rating']) && is_numeric($review['rating']) && (int) $review['rating'] >= 1 && (int) $review['rating'] <= 5)
                                            <span class="review-stars" role="img" aria-label="{{ __(':rating dari 5 bintang', ['rating' => (int) $review['rating']]) }}"><span aria-hidden="true">{{ str_repeat('★', (int) $review['rating']) }}{{ str_repeat('☆', 5 - (int) $review['rating']) }}</span></span>
                                        @else
                                            <span class="visually-hidden">{{ __('Belum ada penilaian') }}</span>
                                        @endif
                                        @if(!empty($review['theme']))<span class="wm-review-context">{{ __('Desain :name', ['name' => $review['theme']]) }}</span>@endif
                                    </div>
                                    <svg class="wm-review-quote" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M10 6H4v7h5c0 3-1 4-3 5m14-12h-6v7h5c0 3-1 4-3 5"/></svg>
                                </figcaption>
                                <blockquote><p>{{ $review['text'] }}</p></blockquote>
                            </figure>
                        @endforeach
                    </div>
                </div>
            </div>
        @else
            <div class="wm-reviews-empty">
                <p>{{ __('Ulasan pelanggan akan tampil di sini setelah disetujui.') }}</p>
                <a class="text-link" href="{{ route('dashboard') }}">{{ __('Bagikan pengalaman Anda') }}</a>
            </div>
        @endif
    </div>
</section>
