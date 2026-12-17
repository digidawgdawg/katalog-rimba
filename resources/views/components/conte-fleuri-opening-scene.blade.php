@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $fleuriArt = '/assets/renderers/conte-fleuri-scroll/images/';
    $fleuriPhoto = $config['sectionPhotos']['cover'][0]['src'] ?? ($config['gallery'][0]['src'] ?? '');
    $fleuriPhoto = is_string($fleuriPhoto) && ! str_contains($fleuriPhoto, '\\') && ((str_starts_with($fleuriPhoto, '/') && ! str_starts_with($fleuriPhoto, '//')) || in_array(parse_url($fleuriPhoto, PHP_URL_SCHEME), ['http', 'https'], true)) ? $fleuriPhoto : '';
    $fleuriStem = fn (string $name, int $width, int $height, string $class): string => '<span class="cfo-art '.$class.'"><img src="'.$fleuriArt.$name.'.webp" width="'.$width.'" height="'.$height.'" alt="" decoding="async"></span>';
    $fleuriBride = $config['couple']['bride']['name'];
    $fleuriGroom = $config['couple']['groom']['name'];
@endphp
<div class="cfo-scene" data-conte-fleuri-opening>
    <div class="cfo-lines" aria-hidden="true">
        @foreach([1, 2, 3, 4] as $corner)<img class="cfo-corner cfo-corner-{{ $corner }}" src="{{ $fleuriArt }}cf-corner.svg" width="160" height="160" alt="" decoding="async">@endforeach
    </div>
    <header class="cfo-heading">
        <p class="cfo-label">{{ $config['coverTitle'] ?: ($english ? 'The Wedding of' : 'Undangan Pernikahan') }}</p>
        <h1><span>{{ $fleuriBride }}</span><span class="cfo-amp">&amp;</span><span>{{ $fleuriGroom }}</span></h1>
    </header>
    <figure class="cfo-frame" aria-hidden="true">
        <span class="cfo-window">@if($fleuriPhoto !== '')<img src="{{ $fleuriPhoto }}" alt="" fetchpriority="high" decoding="async">@else<b>{{ mb_substr($fleuriBride, 0, 1) }}<i>&amp;</i>{{ mb_substr($fleuriGroom, 0, 1) }}</b>@endif</span>
        <img class="cfo-frame-art" src="{{ $fleuriArt }}cf-cut-frame.svg" width="360" height="420" alt="" decoding="async">
    </figure>
    <div class="cfo-details">
        <time class="cfo-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
        <p class="cfo-guest"><small>{{ $english ? 'Dear' : 'Kepada Yth.' }}</small><strong>{{ $guest }}</strong></p>
        <button type="button" class="cfo-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
        @if($mode === 'catalog')<p class="cfo-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
    <div class="cfo-meadow cfo-meadow-left" aria-hidden="true">
        {!! $fleuriStem('cf-stem-cosmos', 146, 294, 'cfo-stem cfo-stem-1') !!}
        {!! $fleuriStem('cf-stem-delphinium', 150, 305, 'cfo-stem cfo-stem-2') !!}
        {!! $fleuriStem('cf-stem-foxglove', 174, 305, 'cfo-stem cfo-stem-3') !!}
        {!! $fleuriStem('cf-bouquet-left', 266, 280, 'cfo-stem cfo-stem-4') !!}
    </div>
    <div class="cfo-meadow cfo-meadow-right" aria-hidden="true">
        {!! $fleuriStem('cf-stem-lavender', 116, 302, 'cfo-stem cfo-stem-1') !!}
        {!! $fleuriStem('cf-stem-iris', 188, 304, 'cfo-stem cfo-stem-2') !!}
        {!! $fleuriStem('cf-hollyhock', 268, 294, 'cfo-stem cfo-stem-3') !!}
        {!! $fleuriStem('cf-bouquet-right', 266, 280, 'cfo-stem cfo-stem-4') !!}
    </div>
    {!! $fleuriStem('cf-butterfly-pink', 160, 113, 'cfo-butterfly cfo-butterfly-1') !!}
    {!! $fleuriStem('cf-butterfly-lilac', 160, 113, 'cfo-butterfly cfo-butterfly-2') !!}
</div>
