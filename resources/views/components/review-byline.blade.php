@props(['review'])
<span class="site-review-byline">
    <strong>{{ $review['name'] }}</strong>
    @if(isset($review['rating']) && is_numeric($review['rating']) && (int) $review['rating'] >= 1 && (int) $review['rating'] <= 5)
        <span class="review-stars" role="img" aria-label="{{ __(':rating dari 5 bintang', ['rating' => (int) $review['rating']]) }}"><span aria-hidden="true">{{ str_repeat('★', (int) $review['rating']) }}{{ str_repeat('☆', 5 - (int) $review['rating']) }}</span></span>
    @else
        <span class="visually-hidden">{{ __('Belum ada penilaian') }}</span>
    @endif
</span>
