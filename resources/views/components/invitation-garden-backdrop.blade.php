@props(['template', 'desktop' => false])
@php
    $gardenArtwork = match ($template) {
        'roseraie-scroll' => asset('assets/renderers/roseraie-scroll/images/garden-panorama.webp'),
        'soft-bloom' => asset('assets/renderers/soft-bloom/images/LatarPadang.webp'),
        'pavilion-romance' => 'https://assets-themes.rimba.io/floral/kenangan/pavilion-romance/LatarPavilionGarden.webp',
        'warm-narrative' => asset('assets/renderers/warm-narrative/images/refresh/warm-portal-v2.webp'),
        default => null,
    };
    $gardenRemote = in_array($template, ['pavilion-romance', 'warm-narrative'], true);
@endphp
@if($gardenArtwork)
    <picture>
        @if($template === 'roseraie-scroll')<source media="(max-width: 767px)" srcset="{{ asset('assets/renderers/roseraie-scroll/images/rose-garden.webp') }}">@endif
        <img class="{{ $desktop ? 'invitation-desktop-floral-backdrop' : 'rimba-opening-art' }}" src="{{ $gardenArtwork }}" alt="" aria-hidden="true" fetchpriority="{{ $desktop ? 'auto' : 'high' }}" decoding="async" @if($gardenRemote) @if($desktop) data-desktop-remote-art @else data-opening-remote-art @endif @endif>
    </picture>
@endif
