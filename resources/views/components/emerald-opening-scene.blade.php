@props(['panel' => null])
@if($panel)
<div class="emerald-desktop-door" aria-hidden="true"><img src="/assets/renderers/emerald-bloom-scroll/images/refresh-v2/gate.webp" width="1024" height="1536" alt="" decoding="async"></div>
@else
<div class="emerald-opening-art" aria-hidden="true">
<div class="emerald-conservatory" data-floral-door aria-hidden="true">
    @foreach(['left', 'right'] as $side)
        <div class="emerald-door-leaf emerald-door-{{ $side }}" data-door-leaf="{{ $side }}" @if($side === 'left') data-door-frame @endif>
            <img src="/assets/renderers/emerald-bloom-scroll/images/refresh-v2/gate.webp" width="1024" height="1536" alt="" decoding="async" fetchpriority="high">
        </div>
    @endforeach
</div>
@foreach(['left', 'right'] as $side)
<div class="emerald-opening-garden emerald-opening-garden-{{ $side }}" aria-hidden="true">
    @foreach(['fern', 'orchid', 'magnolia', 'calla', 'hellebore'] as $flower)
        <span class="emerald-opening-slot" data-flower="{{ $flower }}"><img src="/assets/renderers/emerald-bloom-scroll/images/refresh-v2/{{ $flower }}.webp" width="440" height="660" alt="" decoding="async"></span>
    @endforeach
</div>
@endforeach
</div>
@endif
