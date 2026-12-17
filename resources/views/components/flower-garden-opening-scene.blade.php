@props(['config', 'english', 'guest', 'date', 'mode'])
@php
    $gardenArt = '/assets/renderers/flower-garden/images/';
    $gardenLayer = fn (string $name, int $width, int $height, string $class, string $priority = 'auto'): string => '<span class="fgo-art '.$class.'"><img src="'.$gardenArt.$name.'.webp" width="'.$width.'" height="'.$height.'" alt="" decoding="async" fetchpriority="'.$priority.'"></span>';
@endphp
<div class="fgo-scene" data-flower-garden-opening>
    <div class="fgo-land" aria-hidden="true">
        <span class="fgo-sky"></span>
        {!! $gardenLayer('fg-mountains', 1400, 370, 'fgo-mountains', 'high') !!}
        {!! $gardenLayer('fg-tree-faded', 470, 526, 'fgo-faded fgo-faded-left') !!}
        {!! $gardenLayer('fg-tree-faded', 470, 526, 'fgo-faded fgo-faded-right') !!}
        {!! $gardenLayer('fg-lake-bridge', 1400, 692, 'fgo-lake', 'high') !!}
        {!! $gardenLayer('fg-swan-1', 260, 192, 'fgo-swan fgo-swan-1') !!}
        {!! $gardenLayer('fg-swan-2', 260, 180, 'fgo-swan fgo-swan-2') !!}
        {!! $gardenLayer('fg-tree-oak', 600, 567, 'fgo-sway fgo-tree fgo-tree-left') !!}
        {!! $gardenLayer('fg-tree-blossom', 588, 607, 'fgo-sway fgo-tree fgo-tree-right') !!}
        {!! $gardenLayer('fg-gate', 900, 989, 'fgo-gate', 'high') !!}
        {!! $gardenLayer('fg-tree-cypress', 223, 631, 'fgo-sway fgo-cypress fgo-cypress-left') !!}
        {!! $gardenLayer('fg-tree-saplings', 322, 623, 'fgo-sway fgo-cypress fgo-cypress-right') !!}
        {!! $gardenLayer('fg-hedge', 1400, 252, 'fgo-hedge') !!}
        {!! $gardenLayer('fg-hollyhock', 268, 294, 'fgo-sway fgo-flower fgo-hollyhock') !!}
        {!! $gardenLayer('fg-stem-delphinium', 150, 305, 'fgo-sway fgo-flower fgo-delphinium') !!}
        {!! $gardenLayer('fg-stem-lavender', 116, 302, 'fgo-sway fgo-flower fgo-lavender') !!}
        {!! $gardenLayer('fg-bouquet-left', 266, 280, 'fgo-sway fgo-flower fgo-bouquet-left') !!}
        {!! $gardenLayer('fg-bouquet-right', 266, 280, 'fgo-sway fgo-flower fgo-bouquet-right') !!}
        {!! $gardenLayer('fg-peony', 299, 266, 'fgo-sway fgo-flower fgo-peony') !!}
        {!! $gardenLayer('fg-flock', 360, 196, 'fgo-flock') !!}
        <span class="fgo-bird">@foreach([1, 2, 3, 4] as $frame)<img class="fgo-wing fgo-wing-{{ $frame }}" src="{{ $gardenArt }}fg-bird-{{ $frame }}.webp" width="140" height="140" alt="" decoding="async">@endforeach</span>
        {!! $gardenLayer('fg-butterfly-pink', 160, 113, 'fgo-butterfly') !!}
    </div>
    <header class="fgo-heading">
        <p class="fgo-label">{{ $config['coverTitle'] ?: ($english ? 'The Wedding of' : 'Undangan Pernikahan') }}</p>
        <h1><span>{{ $config['couple']['bride']['name'] }}</span><span class="fgo-amp">&amp;</span><span>{{ $config['couple']['groom']['name'] }}</span></h1>
        <time class="fgo-date" datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
    </header>
    <div class="fgo-details">
        <p class="fgo-guest"><small>{{ $english ? 'Dear' : 'Kepada Yth.' }}</small><strong>{{ $guest }}</strong></p>
        <button type="button" class="fgo-button" data-opening-button disabled>{{ $english ? 'Open Invitation' : 'Buka Undangan' }}</button>
        @if($mode === 'catalog')<p class="fgo-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
</div>
