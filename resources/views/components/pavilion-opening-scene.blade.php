@props(['panel' => null])
@if($panel)
<div class="pavilion-desktop-door" aria-hidden="true"><img src="/assets/renderers/pavilion-romance/images/refresh-v2/gate.webp" width="1024" height="1536" alt="" decoding="async"></div>
@else
<div class="pavilion-painted-gate" data-floral-door aria-hidden="true">
    @foreach(['left', 'right'] as $side)
        <div class="pavilion-painted-leaf pavilion-painted-leaf-{{ $side }}" data-door-leaf="{{ $side }}" @if($side === 'left') data-door-frame @endif>
            <img src="/assets/renderers/pavilion-romance/images/refresh-v2/gate.webp" width="1024" height="1536" alt="" decoding="async" fetchpriority="high">
        </div>
    @endforeach
</div>
<div class="rimba-opening-ornaments" aria-hidden="true">
    @foreach(['left', 'right'] as $side)
        <div class="pavilion-opening-stems pavilion-opening-stems-{{ $side }}">
            @foreach(['eucalyptus', 'delphinium', 'rose-ivory', 'sweet-pea', 'rose-blush'] as $flower)
                <img src="/assets/renderers/pavilion-romance/images/refresh-v2/{{ $flower }}.webp" width="440" height="660" alt="" decoding="async" data-flower="{{ $flower }}">
            @endforeach
        </div>
    @endforeach
</div>
@endif
