@props(['decorations' => false, 'english' => false])
<div class="laras-heritage-opening" aria-hidden="true">
    <img class="laras-scene-garden" src="/assets/renderers/laras-pradipta/images/refresh-v2/garden.webp" width="1024" height="1536" alt="" fetchpriority="high" decoding="async">
    <img class="laras-scene-joglo" src="/assets/renderers/laras-pradipta/images/refresh-v2/joglo.webp" width="1000" height="667" alt="" decoding="async">
    @foreach(['left', 'right'] as $side)
        <img class="laras-scene-gunungan laras-scene-gunungan-{{ $side }}" src="/assets/renderers/laras-pradipta/images/refresh-v2/gunungan.webp" width="500" height="750" alt="" decoding="async">
        <div class="laras-scene-blooms laras-scene-blooms-{{ $side }}">
            @foreach(['janur', 'jasmine', 'champaca', 'dahlia'] as $flower)
                <span class="laras-stem-slot" data-flower="{{ $flower }}"><img src="/assets/renderers/laras-pradipta/images/refresh-v2/{{ $flower }}.webp" width="440" height="660" alt="" decoding="async"></span>
            @endforeach
        </div>
    @endforeach
</div>
@if($decorations)
<button type="button" class="rimba-opening-effects laras-opening-effects" data-opening-effects aria-pressed="true" aria-label="{{ $english ? 'Play or pause decorative motion' : 'Aktifkan atau jeda animasi dekorasi' }}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><path d="M5 20C4 9 11 3 20 3c0 11-6 17-15 17Zm0 0L17 6"/></svg></button>
@endif
