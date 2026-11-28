@props(['settings' => null, 'details' => [], 'guest' => '', 'palette' => [], 'fontFamily' => null, 'opened' => true])
@php
    $desktopConfig = $settings['config'] ?? [];
    $desktopTemplate = $desktopConfig['templateId'] ?? '';
    $desktopMelayu = $desktopTemplate === 'melayu';
    $desktopBotanical = in_array($desktopTemplate, ['soft-bloom', 'pavilion-romance', 'roseraie-scroll', 'warm-narrative'], true);
    $desktopLanguage = ($desktopConfig['locale'] ?? $details['language'] ?? 'id') === 'en' ? 'en' : 'id';
    $desktopBride = $desktopConfig['couple']['bride']['name'] ?? $details['bride'] ?? '';
    $desktopGroom = $desktopConfig['couple']['groom']['name'] ?? $details['groom'] ?? '';
    $desktopTitle = ($desktopConfig['coverTitle'] ?? $details['title'] ?? '') ?: ($desktopLanguage === 'en' ? 'Wedding invitation' : 'Undangan pernikahan');
    $desktopGuest = is_string($guest) && trim($guest) !== '' ? mb_substr(trim($guest), 0, 100) : ($desktopLanguage === 'en' ? 'Our dear guest' : 'Tamu Undangan');
    $desktopColors = $settings['style']['palette'] ?? ($palette !== [] ? $palette : ($desktopConfig['theme']['colors'] ?? []));
    $desktopColor = fn (mixed $value, string $fallback): string => is_string($value) && preg_match('/^#[a-f0-9]{6}$/i', $value) ? $value : $fallback;
    $desktopFont = $settings['style']['fontFamily'] ?? $fontFamily;
    $desktopFont = is_string($desktopFont) && preg_match('/^[a-z0-9\s,"\x27-]{1,160}$/i', $desktopFont) ? $desktopFont : "'Playfair Display SC', Georgia, serif";
    $desktopDate = $desktopConfig['weddingDate'] ?? $details['date'] ?? '';
    $desktopDateLabel = $desktopLanguage === 'en' ? 'Date to be announced' : 'Tanggal akan diumumkan';
    $desktopDateIso = '';
    if (is_string($desktopDate) && trim($desktopDate) !== '') {
        try {
            $desktopParsedDate = \Carbon\CarbonImmutable::parse($desktopDate);
            $desktopDateLabel = $desktopParsedDate->locale($desktopLanguage)->translatedFormat('j F Y');
            $desktopDateIso = $desktopParsedDate->format('Y-m-d');
        } catch (\Throwable) {
        }
    }
@endphp
<div class="invitation-desktop-layout" data-invitation-desktop-layout data-desktop-template="{{ $desktopTemplate }}" data-desktop-style="{{ $desktopBotanical ? 'garden' : ($desktopMelayu ? 'melayu' : 'plain') }}" data-revealed="{{ $opened ? 'true' : 'false' }}" data-desktop-motion="{{ ($settings['style']['animation'] ?? null) === false ? 'reduced' : 'user' }}" style="--desktop-bg:{{ $desktopColor($desktopColors['bg'] ?? null, '#FAF9F6') }};--desktop-ink:{{ $desktopColor($desktopColors['text'] ?? null, '#26332A') }};--desktop-accent:{{ $desktopColor($desktopColors['accent'] ?? $desktopColors['gold'] ?? null, '#346739') }};--desktop-heading:{{ $desktopFont }}">
    <aside class="invitation-desktop-panel invitation-desktop-introduction" data-desktop-panel @if(!$opened) inert aria-hidden="true" @endif aria-label="{{ $desktopLanguage === 'en' ? 'Guest information' : 'Informasi tamu' }}">
        @if($desktopBotanical)<x-floral-opening-scene :template="$desktopTemplate" panel="left" />@endif
        @if($desktopMelayu)<div class="melayu-desktop-scene" aria-hidden="true"><img class="melayu-desktop-botanical" src="/assets/renderers/melayu/images/melayu-flowerbed-v3.webp" alt="" aria-hidden="true"><img class="melayu-desktop-canopy" src="/assets/renderers/melayu/images/melayu-canopy-v3.webp" alt="" aria-hidden="true"></div>@endif
        <div class="invitation-desktop-panel-content">
            <p class="invitation-desktop-title" data-desktop-field="title">{{ $desktopTitle }}</p>
            <div class="invitation-desktop-guest"><span>{{ $desktopLanguage === 'en' ? 'With love, to' : 'Kepada Yth.' }}</span><strong data-desktop-field="guest">{{ $desktopGuest }}</strong></div>
        </div>
    </aside>
    <div class="invitation-desktop-reader">{{ $slot }}</div>
    <aside class="invitation-desktop-panel invitation-desktop-celebration" data-desktop-panel @if(!$opened) inert aria-hidden="true" @endif aria-label="{{ $desktopLanguage === 'en' ? 'Couple and wedding date' : 'Pasangan dan tanggal pernikahan' }}">
        @if($desktopBotanical)<x-floral-opening-scene :template="$desktopTemplate" panel="right" />@endif
        @if($desktopMelayu)<div class="melayu-desktop-scene" aria-hidden="true"><img class="melayu-desktop-botanical" src="/assets/renderers/melayu/images/melayu-flowerbed-v3.webp" alt="" aria-hidden="true"><img class="melayu-desktop-canopy" src="/assets/renderers/melayu/images/melayu-canopy-v3.webp" alt="" aria-hidden="true"></div>@endif
        <div class="invitation-desktop-panel-content">
            <p class="invitation-desktop-couple"><span data-desktop-field="bride">{{ $desktopBride }}</span><em>&amp;</em><span data-desktop-field="groom">{{ $desktopGroom }}</span></p>
            <time class="invitation-desktop-date" data-desktop-field="date" @if($desktopDateIso !== '') datetime="{{ $desktopDateIso }}" @endif>{{ $desktopDateLabel }}</time>
        </div>
    </aside>
</div>
