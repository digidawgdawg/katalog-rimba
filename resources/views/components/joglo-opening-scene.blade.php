<div class="joglo-opening" aria-hidden="true">
    <div class="joglo-opening-world">
        <img class="joglo-opening-mountains" src="/assets/renderers/joglo-sogan/images/sogan/painted/latar-joglo.webp" width="1024" height="1536" alt="" decoding="async">
        <span class="joglo-opening-veil"></span>
        <span class="joglo-opening-mist"></span>
        {{-- A crisp 8× redraw of the painted door takes over as the camera nears; its two leaves slide aside onto lamplight. --}}
        <span class="joglo-opening-house">
            <img src="/assets/renderers/joglo-sogan/images/sogan/painted/pendopo-joglo.webp" width="1000" height="640" alt="" fetchpriority="high" decoding="async">
            <span class="joglo-opening-door">
                <span class="joglo-door-light"></span>
                <img class="joglo-door-leaf joglo-door-leaf-left" src="/assets/renderers/joglo-sogan/images/sogan/pintu-daun.webp" width="424" height="728" alt="" decoding="async">
                <img class="joglo-door-leaf joglo-door-leaf-right" src="/assets/renderers/joglo-sogan/images/sogan/pintu-daun.webp" width="424" height="728" alt="" decoding="async">
                <img class="joglo-door-frame" src="/assets/renderers/joglo-sogan/images/sogan/pintu-bingkai.webp" width="1552" height="792" alt="" decoding="async">
            </span>
        </span>
    </div>
    @foreach(['left', 'right'] as $side)
        <span class="joglo-opening-trees joglo-opening-trees-{{ $side }}"><img src="/assets/renderers/joglo-sogan/images/sogan/pepohonan.webp" width="640" height="1500" alt="" decoding="async"></span>
    @endforeach
    @foreach(['left', 'right'] as $side)
        <span class="joglo-opening-gunungan joglo-opening-gunungan-{{ $side }}"><img src="/assets/renderers/joglo-sogan/images/sogan/painted/gunungan-sudut.webp" width="600" height="900" alt="" decoding="async"></span>
    @endforeach
    <img class="joglo-opening-floral" src="/assets/renderers/joglo-sogan/images/sogan/painted/rangkaian-mawar.webp" width="1600" height="480" alt="" decoding="async">
    <span class="joglo-opening-particles">@for($i = 0; $i < 14; $i++)<i></i>@endfor</span>
    {{-- The painted white dove (same render as the cover scene) glides across the sky. --}}
    <span class="joglo-opening-dove"><img src="/assets/renderers/joglo-sogan/images/sogan/painted/burung-tunggal.webp" width="300" height="232" alt="" decoding="async"></span>
    <span class="joglo-opening-flood"></span>
</div>
