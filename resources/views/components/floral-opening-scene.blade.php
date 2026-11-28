@props(['template', 'panel' => null])
@php
    $scenePrefix = $panel ? 'invitation-desktop-floral' : 'floral-opening';
    $sceneSides = $panel ? [$panel] : ['left', 'right'];
    $bouquet = match ($template) {
        'soft-bloom' => asset('assets/renderers/soft-bloom/images/SudutBunga.webp'),
        'roseraie-scroll' => asset('assets/renderers/roseraie-scroll/images/rose-spray.webp'),
        'emerald-bloom-scroll' => asset('assets/renderers/emerald-bloom-scroll/images/emerald-corner.webp'),
        'warm-narrative' => 'https://assets-themes.rimba.io/adat/kenangan/warm-narrative/SakuraTopL.webp',
        default => 'https://assets-themes.rimba.io/floral/kenangan/pavilion-romance/SwayRoseCluster.webp',
    };
@endphp
@if($template === 'pavilion-romance')
    <x-pavilion-opening-scene :panel="$panel" />
@elseif($template === 'emerald-bloom-scroll')
    <x-emerald-opening-scene :panel="$panel" />
@elseif($template === 'soft-bloom')
    <x-soft-bloom-opening-scene :panel="$panel" />
@elseif($template === 'roseraie-scroll')
<div class="roseraie-opening-scene" aria-hidden="true" @if($panel) data-desktop-art="{{ $panel }}" @endif>
    @if($panel)
        <img class="roseraie-door-still" src="/assets/renderers/roseraie-scroll/images/roseraie-door-v2.webp" width="1000" height="1500" alt="" decoding="async">
    @else
        <div class="roseraie-opening-gate" data-floral-door>
            @foreach(['left', 'right'] as $side)
                <div class="roseraie-door-leaf roseraie-door-{{ $side }}" data-door-leaf="{{ $side }}">
                    <img src="/assets/renderers/roseraie-scroll/images/roseraie-door-v2.webp" width="1000" height="1500" alt="" decoding="async" fetchpriority="high">
                </div>
            @endforeach
        </div>
    @endif
    @foreach(['rose', 'hydrangea', 'amaranthus', 'calla', 'sweetpea'] as $flower)
        <img class="roseraie-opening-flower roseraie-opening-{{ $flower }}" src="/assets/renderers/roseraie-scroll/images/roseraie-{{ $flower }}-v2.webp" alt="" decoding="async">
    @endforeach
</div>
@elseif($template === 'warm-narrative')
<div class="warm-opening-portal" aria-hidden="true" @if($panel) data-desktop-art="{{ $panel }}" @endif>
    <img class="warm-opening-portal-art" src="/assets/renderers/warm-narrative/images/refresh/warm-portal-v2.webp" width="1200" height="1800" alt="" decoding="async">
    @if(!$panel)<div class="warm-opening-door warm-opening-door-left"></div><div class="warm-opening-door warm-opening-door-right"></div>@endif
</div>
@else
<div class="{{ $scenePrefix }}-scene" aria-hidden="true" @if($panel) data-desktop-art="{{ $panel }}" @endif>
    @if($panel)<x-invitation-garden-backdrop :template="$template" :desktop="true" />@endif
    @foreach($sceneSides as $side)
        <div class="{{ $scenePrefix }}-curtain {{ $scenePrefix }}-curtain-{{ $side }}">
            <div class="{{ $scenePrefix }}-curtain-art"><img src="{{ asset('assets/invitation-curtain-ivory.webp') }}" alt="" width="768" height="1152" decoding="async"></div>
        </div>
    @endforeach
    @if(!$panel)
    @if(in_array($template, ['soft-bloom', 'pavilion-romance', 'roseraie-scroll', 'warm-narrative', 'emerald-bloom-scroll'], true))
        <x-ornate-floral-door :artwork="$template === 'emerald-bloom-scroll' ? asset('assets/renderers/emerald-bloom-scroll/images/emerald-door.webp') : null" />
    @else
    <div class="floral-opening-gate">
        @foreach(['left', 'right'] as $side)
            <div class="floral-gate-leaf floral-gate-leaf-{{ $side }}">
                <svg class="floral-gate-drawing" viewBox="0 0 240 640" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <clipPath id="gate-{{ $template }}-{{ $side }}"><path d="M10 634V188C10 84 110 12 230 12V634Z"/></clipPath>
                    </defs>
                    <path d="M10 634V188C10 84 110 12 230 12V634Z" stroke="currentColor" stroke-width="4"/>
                    <path d="M22 623V190C22 94 117 26 218 26V623Z" stroke="currentColor" stroke-width="1.5"/>
                    <g clip-path="url(#gate-{{ $template }}-{{ $side }})" stroke="currentColor" stroke-width="1.4">
                        @foreach([44, 82, 120, 158, 196] as $bar)<path d="M{{ $bar }} 24V626"/>@endforeach
                        <path d="M10 202H230M10 218H230M10 464H230M10 480H230M10 602H230"/>
                        <path d="M120 230C68 230 43 272 69 302C91 328 124 301 105 283C89 269 77 292 91 297M120 230C172 230 197 272 171 302C149 328 116 301 135 283C151 269 163 292 149 297"/>
                        <path d="M120 450C68 450 43 408 69 378C91 352 124 379 105 397C89 411 77 388 91 383M120 450C172 450 197 408 171 378C149 352 116 379 135 397C151 411 163 388 149 383"/>
                        <path d="M120 284C90 316 90 364 120 396C150 364 150 316 120 284Z"/>
                        <path d="M120 314C102 329 102 351 120 366C138 351 138 329 120 314Z"/>
                        <path d="M44 498C72 515 68 548 44 556C20 548 16 515 44 498ZM120 498C148 515 144 548 120 556C96 548 92 515 120 498ZM196 498C224 515 220 548 196 556C172 548 168 515 196 498Z"/>
                        <path d="M24 148C68 152 89 112 69 97C49 81 39 111 58 118M104 66C135 86 166 69 158 47C150 25 129 44 140 57"/>
                        <ellipse cx="213" cy="349" rx="6" ry="20" stroke-width="2.5"/>
                    </g>
                    <path d="M10 634H230" stroke="currentColor" stroke-width="5"/>
                </svg>
            </div>
        @endforeach
    </div>
    @endif
    @endif
    @foreach($sceneSides as $side)
        <div class="{{ $scenePrefix }}-bouquet {{ $scenePrefix }}-bouquet-{{ $side }}">
            <div class="{{ $scenePrefix }}-bouquet-art">
            <img src="{{ $template === 'warm-narrative' && $side === 'right' ? 'https://assets-themes.rimba.io/adat/kenangan/warm-narrative/SakuraTopR.webp' : $bouquet }}" alt="" decoding="async" @if(in_array($template, ['pavilion-romance', 'warm-narrative'], true)) @if($panel) data-desktop-remote-art @else data-opening-remote-art @endif @endif>
            </div>
        </div>
    @endforeach
</div>

@endif
