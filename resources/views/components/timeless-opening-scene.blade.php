@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $timelessArt = '/assets/renderers/timeless-romance/images/';
    $timelessPhoto = $config['sectionPhotos']['cover'][0]['src'] ?? ($config['gallery'][0]['src'] ?? '');
    $timelessPhoto = is_string($timelessPhoto) && !str_contains($timelessPhoto, '\\') && ((str_starts_with($timelessPhoto, '/') && !str_starts_with($timelessPhoto, '//')) || in_array(parse_url($timelessPhoto, PHP_URL_SCHEME), ['http', 'https'], true)) ? $timelessPhoto : '';
@endphp
<div class="tro-scene" data-timeless-opening data-has-photo="{{ $timelessPhoto ? 'true' : 'false' }}">
    <div class="tro-backdrop" aria-hidden="true">
        <span class="tro-drape tro-drape-left"><img src="{{ $timelessArt }}tr-velvet-drape.webp" width="312" height="900" alt="" decoding="async" fetchpriority="high"></span>
        <span class="tro-satin"><img src="{{ $timelessArt }}tr-satin.webp" width="1600" height="151" alt="" decoding="async"></span>
    </div>
    <header class="tro-heading">
        <p class="tro-label"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z" fill="currentColor"/></svg>{{ $config['coverTitle'] ?: ($english ? 'The Wedding of' : 'Undangan Pernikahan') }}</p>
        <h1><span>{{ $config['couple']['bride']['name'] }} &amp;</span><span>{{ $config['couple']['groom']['name'] }}</span></h1>
    </header>
    <div class="tro-frame" aria-hidden="true">
        @if($timelessPhoto)
            <span class="tro-photo"><img src="{{ $timelessPhoto }}" alt="" decoding="async" fetchpriority="high"></span>
        @endif
        <img class="tro-arch" src="{{ $timelessArt }}hero-arch.webp" width="848" height="1201" alt="" decoding="async">
        <span class="tro-candles"><img src="{{ $timelessArt }}tr-candelabra.webp" width="425" height="640" alt="" decoding="async">@foreach([1, 2, 3] as $flame)<i class="tro-flame tro-flame-{{ $flame }}"></i>@endforeach<span class="tro-smoke"><i></i><i></i><i></i></span></span>
        <span class="tro-rose tro-rose-left"><img src="{{ $timelessArt }}tr-roses-maroon.webp" width="750" height="760" alt="" decoding="async"></span>
        <span class="tro-rose tro-rose-right"><img src="{{ $timelessArt }}floral-right.webp" width="724" height="569" alt="" decoding="async"></span>
    </div>
    <div class="tro-details">
        <p class="tro-guest"><small>{{ $english ? 'Dear' : 'Kepada Yth.' }}</small><strong>{{ $guest }}</strong></p>
        <time class="tro-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
        <button type="button" class="tro-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
        @if($mode === 'catalog')<p class="tro-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
</div>
