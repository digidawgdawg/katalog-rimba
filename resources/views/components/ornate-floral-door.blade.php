@props(['artwork' => null])
@php
    $clipId = 'floral-door-'.\Illuminate\Support\Str::uuid()->toString();
    $doorArtwork = $artwork ?? asset('assets/floral-wedding-door.png');
@endphp
@pushOnce('metadata', 'ornate-floral-door-image')
    <link rel="preload" href="{{ $doorArtwork }}" as="image" fetchpriority="high">
@endPushOnce
<div {{ $attributes->merge(['class' => 'floral-opening-gate floral-door-gate']) }} data-floral-door aria-hidden="true">
    <svg class="floral-door-clips" width="0" height="0" focusable="false" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <clipPath id="{{ $clipId }}-frame" clipPathUnits="objectBoundingBox">
                <path clip-rule="evenodd" fill-rule="evenodd" d="M0 0H1V1H0Z M.228 .955V.420C.228 .302 .350 .216 .5 .216C.650 .216 .772 .302 .772 .420V.955Z"/>
            </clipPath>
            <clipPath id="{{ $clipId }}-left" clipPathUnits="objectBoundingBox">
                <path d="M.5 .216C.350 .216 .228 .302 .228 .420V.955H.5Z"/>
            </clipPath>
            <clipPath id="{{ $clipId }}-right" clipPathUnits="objectBoundingBox">
                <path d="M.5 .216C.650 .216 .772 .302 .772 .420V.955H.5Z"/>
            </clipPath>
        </defs>
    </svg>
    <div class="floral-door-frame" data-door-frame style="clip-path:url(#{{ $clipId }}-frame)">
        <img src="{{ $doorArtwork }}" alt="" width="1086" height="1448" decoding="async" fetchpriority="high">
    </div>
    @foreach(['left', 'right'] as $side)
        <div class="floral-gate-leaf floral-gate-leaf-{{ $side }} floral-door-leaf" data-door-leaf="{{ $side }}">
            <div class="floral-door-surface" style="clip-path:url(#{{ $clipId }}-{{ $side }})">
                <img src="{{ $doorArtwork }}" alt="" width="1086" height="1448" decoding="async">
            </div>
        </div>
    @endforeach
</div>
