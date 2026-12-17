@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $orangerieArt = '/assets/renderers/orangerie-scroll/images/';
    $orangeriePlant = fn (string $name, int $width, int $height, string $class): string => '<span class="ogo-art '.$class.'"><img src="'.$orangerieArt.$name.'.webp" width="'.$width.'" height="'.$height.'" alt="" decoding="async"></span>';
    $orangeriePillar = [
        ['or-stem-ranunculus', 188, 304], ['or-stem-wild', 116, 302], ['or-stem-nerine', 150, 305], ['or-stem-alstroemeria', 146, 294],
        ['or-stem-dahlia', 268, 294], ['or-stem-lily', 174, 305], ['or-stem-crown', 400, 600],
    ];
@endphp
<div class="ogo-scene" data-orangerie-opening>
    <img class="ogo-backdrop" src="{{ $orangerieArt }}or-backdrop.webp" width="1080" height="2340" alt="" aria-hidden="true" fetchpriority="high" decoding="async">
    <div class="ogo-copy">
        <p class="ogo-label"><span aria-hidden="true">★</span>{{ $english ? 'Dear' : 'Kepada Yth.' }}</p>
        <h1><span>{{ $config['couple']['bride']['name'] }}</span><span class="ogo-amp">&amp;</span><span>{{ $config['couple']['groom']['name'] }}</span></h1>
        <p class="ogo-guest">{{ $guest }}</p>
        <time class="ogo-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
        <button type="button" class="ogo-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
        @if($mode === 'catalog')<p class="ogo-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
    @foreach(['left', 'right'] as $side)
        <div class="ogo-pillar ogo-pillar-{{ $side }}" aria-hidden="true">
            @foreach($orangeriePillar as $index => [$name, $width, $height])
                {!! $orangeriePlant($name, $width, $height, 'ogo-stem ogo-stem-'.($index + 1)) !!}
            @endforeach
        </div>
    @endforeach
    <div class="ogo-bed" aria-hidden="true">
        {!! $orangeriePlant('or-bed-left', 266, 280, 'ogo-bed-left') !!}
        {!! $orangeriePlant('or-bed-center', 306, 156, 'ogo-bed-center') !!}
        {!! $orangeriePlant('or-bed-right', 266, 280, 'ogo-bed-right') !!}
    </div>
    {!! $orangeriePlant('or-butterfly-blue', 160, 113, 'ogo-butterfly ogo-butterfly-1') !!}
    {!! $orangeriePlant('or-butterfly-pink', 160, 113, 'ogo-butterfly ogo-butterfly-2') !!}
</div>
