@props(['panel' => null])
<div class="sb-opening-garden" aria-hidden="true" @if($panel) data-desktop-art="{{ $panel }}" @endif>
    <div class="sb-opening-doorway">
        @foreach(['left', 'right'] as $side)
            <div class="sb-opening-leaf sb-opening-leaf-{{ $side }}" @if(!$panel) data-soft-door-leaf="{{ $side }}" @endif>
                <img src="{{ asset('assets/renderers/soft-bloom/images/refresh/soft-door-v2.webp') }}" alt="" width="1000" height="1500" decoding="async" fetchpriority="high">
            </div>
        @endforeach
    </div>
    @foreach(['left', 'right'] as $side)
        <div class="sb-opening-flowers sb-opening-flowers-{{ $side }}">
            @foreach(['delphinium', 'cosmos', 'sweetpea', 'ranunculus'] as $flower)
                <span class="sb-opening-stem sb-opening-stem-{{ $flower }}"><img src="{{ asset('assets/renderers/soft-bloom/images/refresh/soft-'.$flower.'-v2.webp') }}" width="540" height="810" alt="" decoding="async"></span>
            @endforeach
        </div>
    @endforeach
</div>
