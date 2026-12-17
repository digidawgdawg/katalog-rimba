@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $paonArt = '/assets/renderers/paon-bordeaux-scroll/images/';
    $paonPiece = function (string $name, int $width, int $height, string $class) use ($paonArt): string {
        if (! is_file(public_path(ltrim($paonArt, '/').$name.'.webp'))) {
            return '';
        }

        return '<span class="pbo-art '.$class.'"><img src="'.$paonArt.$name.'.webp" width="'.$width.'" height="'.$height.'" alt="" decoding="async"></span>';
    };
    $paonPhoto = $config['sectionPhotos']['cover'][0]['src'] ?? ($config['gallery'][0]['src'] ?? '');
    $paonPhoto = is_string($paonPhoto) && ! str_contains($paonPhoto, '\\') && ((str_starts_with($paonPhoto, '/') && ! str_starts_with($paonPhoto, '//')) || in_array(parse_url($paonPhoto, PHP_URL_SCHEME), ['http', 'https'], true)) ? $paonPhoto : '';
@endphp
<div class="pbo-scene" data-paon-opening>
    @if($paonPhoto !== '')
        <img class="pbo-photo" src="{{ $paonPhoto }}" alt="" aria-hidden="true" fetchpriority="high" decoding="async">
    @endif
    <div class="pbo-wash" aria-hidden="true"></div>
    <div class="pbo-crown" aria-hidden="true">
        {!! $paonPiece('pb-cover-branch', 700, 900, 'pbo-branch pbo-branch-left') !!}
        {!! $paonPiece('pb-cover-branch', 700, 900, 'pbo-branch pbo-branch-right') !!}
    </div>
    <div class="pbo-foot" aria-hidden="true">
        {!! $paonPiece('pb-cover-lineart', 1080, 900, 'pbo-lineart') !!}
        {!! $paonPiece('pb-cover-wild', 520, 700, 'pbo-bouquet pbo-bouquet-left') !!}
        {!! $paonPiece('pb-cover-honeysuckle', 520, 700, 'pbo-bouquet pbo-bouquet-right') !!}
    </div>
    <div class="pbo-copy">
        <h1><span>{{ $config['couple']['bride']['name'] }}</span> <span class="pbo-amp">&amp;</span> <span>{{ $config['couple']['groom']['name'] }}</span></h1>
        <p class="pbo-label">{{ $english ? 'Dear' : 'Kepada Yth.' }}</p>
        <p class="pbo-guest">{{ $guest }}</p>
        <time class="pbo-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
        <button type="button" class="pbo-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
        @if($mode === 'catalog')<p class="pbo-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
</div>
