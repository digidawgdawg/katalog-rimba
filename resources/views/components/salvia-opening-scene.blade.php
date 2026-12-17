@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $salviaArt = '/assets/renderers/salvia-scroll/images/';
    $salviaPhoto = $config['sectionPhotos']['cover'][0]['src'] ?? ($config['gallery'][0]['src'] ?? '');
    $salviaPhoto = is_string($salviaPhoto) && ! str_contains($salviaPhoto, '\\') && ((str_starts_with($salviaPhoto, '/') && ! str_starts_with($salviaPhoto, '//')) || in_array(parse_url($salviaPhoto, PHP_URL_SCHEME), ['http', 'https'], true)) ? $salviaPhoto : '';
@endphp
<div class="svo-scene" data-salvia-opening>
    <div class="svo-photo" aria-hidden="true">@if($salviaPhoto !== '')<img src="{{ $salviaPhoto }}" alt="" fetchpriority="high" decoding="async">@endif</div>
    <div class="svo-veil" aria-hidden="true"></div>
    <span class="svo-vine svo-vine-left" aria-hidden="true"><img src="{{ $salviaArt }}sv-vine.webp" width="600" height="900" alt="" decoding="async"></span>
    <span class="svo-vine svo-vine-right" aria-hidden="true"><img src="{{ $salviaArt }}sv-vine.webp" width="600" height="900" alt="" decoding="async"></span>
    <div class="svo-copy">
        <h1><span>{{ $config['couple']['bride']['name'] }}</span> <span class="svo-amp">&amp;</span> <span>{{ $config['couple']['groom']['name'] }}</span></h1>
        <p class="svo-guest"><small>{{ $english ? 'Dear' : 'Kepada Yth.' }}</small><strong>{{ $guest }}</strong></p>
        <time class="svo-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
        <button type="button" class="svo-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
        @if($mode === 'catalog')<p class="svo-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
</div>
