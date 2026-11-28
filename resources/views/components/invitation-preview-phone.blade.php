@props(['enabled' => false, 'palette' => []])
@if($enabled)
    @php
        $previewColors = is_array($palette) ? $palette : [];
        $previewColor = fn (mixed $value, string $fallback): string => is_string($value) && preg_match('/^#[a-f0-9]{6}$/iD', $value) ? $value : $fallback;
        $previewBackground = $previewColor($previewColors['bg'] ?? null, '#FAF9F6');
        $previewSurface = $previewColor($previewColors['surface'] ?? null, $previewBackground);
        $previewAccent = $previewColor($previewColors['accent'] ?? $previewColors['gold'] ?? null, '#346739');
    @endphp
    <div class="invitation-preview-scene" data-invitation-phone-preview style="--preview-bg:{{ $previewBackground }};--preview-surface:{{ $previewSurface }};--preview-accent:{{ $previewAccent }}">
        <div class="invitation-preview-backdrop" data-preview-phone-backdrop aria-hidden="true"></div>
        <div class="invitation-preview-device">
            <div class="invitation-preview-screen" data-preview-phone-screen>{{ $slot }}</div>
            <img class="invitation-preview-device-art" data-preview-phone-art src="{{ asset('assets/invitation-phone-burgundy.webp') }}" alt="" aria-hidden="true" width="784" height="1600" decoding="async" draggable="false">
        </div>
    </div>
@else
    {{ $slot }}
@endif
