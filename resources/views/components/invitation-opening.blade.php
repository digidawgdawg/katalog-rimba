@props(['settings'])
@php
    $openingConfig = $settings['config'];
    $openingText = fn (string $text): string => $openingConfig['textOverrides'][$text] ?? $text;
    $openingEnglish = ($openingConfig['locale'] ?? 'id') === 'en';
    $openingTemplate = $openingConfig['templateId'];
    $openingForma = $openingTemplate === 'forma-vow-scroll';
    $openingVellum = $openingTemplate === 'vellum-vow-scroll';
    $openingAurea = $openingTemplate === 'aurea-vow-scroll';
    $openingInk = $openingTemplate === 'bleu-vow-scroll';
    $openingDayak = $openingTemplate === 'dayak';
    $openingMelayu = $openingTemplate === 'melayu';
    $openingAdat = ($settings['coverMode'] ?? 'adat') === 'adat' && in_array($openingTemplate, ['dayak', 'melayu', 'lentera-xi-scroll', 'eternal-harmony', 'warm-narrative', 'prada-melati', 'insang-kencana'], true);
    $openingMinimalist = in_array($openingTemplate, ['elan-noir', 'clair-obscur-scroll', 'forma-vow-scroll', 'vellum-vow-scroll', 'aurea-vow-scroll', 'linen-letter', 'linen-vow-scroll', 'noir-vow', 'minimalis-burgundy', 'modern-editorial-slideshow', 'ivory-bloom-scroll'], true);
    $openingElegantDesigns = ['jardin-reverie-scroll' => 'reverie', 'pinto-seulanga-scroll' => 'pinto', 'bleuet-jardin-scroll' => 'bleuet', 'perle-azure-scroll' => 'perle', 'maison-monochrome-scroll' => 'maison', 'jardin-soleil' => 'soleil', 'fleur-de-givre' => 'givre', 'violette-lettre' => 'violette', 'villa-serene-scroll' => 'villa', 'celeste-amour' => 'celeste', 'swan-reverie-scroll' => 'swan', 'sienna-tapestry' => 'sienna', 'amour-lace-scroll' => 'lace', 'sage-amour-scroll' => 'sage', 'olive-vow-scroll' => 'olive', 'twilight-castle' => 'twilight', 'timeless-romance' => 'timeless'];
    $openingElegant = isset($openingElegantDesigns[$openingTemplate]);
    $openingElegantAccent = match ($openingTemplate) {
        'amour-lace-scroll' => '/assets/renderers/amour-lace-scroll/images/amour-lace-v1.webp',
        'sienna-tapestry' => '/assets/renderers/sienna-tapestry/images/sienna-damask.webp',
        'sage-amour-scroll' => '/assets/renderers/sage-amour-scroll/images/eucalyptus.webp',
        'olive-vow-scroll' => '/assets/renderers/olive-vow-scroll/images/olive-branch.webp',
        default => null,
    };
    $openingFloral = in_array($openingTemplate, ['bleuet-jardin-scroll', 'fleur-de-givre', 'violette-lettre', 'celeste-amour', 'soft-bloom', 'pavilion-romance', 'roseraie-scroll', 'emerald-bloom-scroll'], true);
    $openingWarm = $openingTemplate === 'warm-narrative' && !$openingAdat;
    $openingBotanical = ($openingFloral && !in_array($openingTemplate, ['bleuet-jardin-scroll', 'fleur-de-givre', 'violette-lettre', 'celeste-amour'], true)) || $openingWarm;
    $openingRemoteArtwork = $openingTemplate === 'pavilion-romance' || $openingWarm;
    $openingColors = $openingMelayu ? ['bg' => '#F7F1E3', 'text' => '#183E33', 'accent' => '#18513F'] : ($openingConfig['theme']['colors'] ?? []);
    if (($openingMinimalist || $openingElegant || $openingInk || in_array($openingTemplate, ['laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'cherie-rouge-scroll'], true)) && is_array($settings['style']['palette'] ?? null)) {
        $openingColors = $settings['style']['palette'];
    }
    $openingHeading = $settings['style']['fontFamily'] ?? (($openingAurea || $openingVellum) ? "'Mrs Saint Delafield', 'Segoe Script', cursive" : ($openingTemplate === 'celeste-amour' ? "'Palatino Linotype', Georgia, serif" : "'Playfair Display SC', Georgia, serif"));
    if (in_array($openingTemplate, ['jardin-soleil', 'fleur-de-givre', 'violette-lettre'], true) && !isset($settings['style']['fontFamily'])) {
        $openingHeading = "'Great Vibes', 'Edwardian Script ITC', 'Monotype Corsiva', 'Segoe Script', cursive";
    }
    if ($openingForma && !isset($settings['style']['fontFamily'])) {
        $openingHeading = "'Bodoni Moda', 'Bodoni MT', 'Times New Roman', serif";
    }
    $openingHeading = is_string($openingHeading) && preg_match('/^[a-z0-9\s,"\'-]{1,160}$/i', $openingHeading) ? $openingHeading : "'Playfair Display SC', Georgia, serif";
    $openingColor = fn (mixed $value, string $fallback): string => is_string($value) && preg_match('/^#[a-f0-9]{6}$/i', $value) ? $value : $fallback;
    $openingArtwork = ($openingBotanical || $openingInk) ? '' : ($openingConfig['sectionPhotos']['cover'][0]['src'] ?? ($openingConfig['gallery'][0]['src'] ?? ''));
    $openingArtwork = is_string($openingArtwork) && !str_contains($openingArtwork, '\\') && ((str_starts_with($openingArtwork, '/') && !str_starts_with($openingArtwork, '//')) || in_array(parse_url($openingArtwork, PHP_URL_SCHEME), ['http', 'https'], true)) ? $openingArtwork : '';
    // These templates name the groom first on their cover, so the opening keeps the same order.
    $openingNames = in_array($openingTemplate, ['warm-narrative', 'insang-kencana', 'noir-vow', 'eternal-harmony'], true)
        ? [$openingConfig['couple']['groom']['name'], $openingConfig['couple']['bride']['name']]
        : [$openingConfig['couple']['bride']['name'], $openingConfig['couple']['groom']['name']];
    if ($openingTemplate === 'swan-reverie-scroll') {
        $openingArtwork = '/assets/renderers/swan-reverie-scroll/images/refresh/swan-lake-v2.webp';
    }
    if ($openingTemplate === 'bleuet-jardin-scroll') {
        $openingArtwork = '';
    }
    if ($openingTemplate === 'cherie-rouge-scroll') {
        $openingArtwork = '';
    }
    if (in_array($openingTemplate, ['timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll'], true)) {
        $openingArtwork = '';
    }
    $openingTo = request()->query('to');
    $openingGuest = is_string($openingTo) && trim($openingTo) !== '' ? mb_substr($openingTo, 0, 100) : ($openingEnglish ? 'Our dear guest' : 'Tamu Undangan');
    $openingStamp = [];
    $openingDate = $openingEnglish ? 'Date to be announced' : 'Tanggal akan diumumkan';
    if (!empty($openingConfig['weddingDate'])) {
        try {
            $openingStamp = explode(' ', \Carbon\CarbonImmutable::parse($openingConfig['weddingDate'])->format('d m y'));
            $openingDate = \Carbon\CarbonImmutable::parse($openingConfig['weddingDate'])->locale($openingEnglish ? 'en' : 'id')->translatedFormat('l, j F Y');
        } catch (\Throwable) {
        }
    }
@endphp
<section class="rimba-opening" data-react-opening @if(in_array($openingTemplate, ['noir-vow', 'minimalis-burgundy', 'swan-reverie-scroll', 'fleur-de-givre', 'cherie-rouge-scroll', 'vellum-vow-scroll', 'celeste-amour', 'joglo-sogan', 'arum-velours', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll'], true)) data-cover-motion="authored" @endif data-cover="{{ $openingTemplate }}" @if($openingAdat) data-adat-cover="{{ $openingTemplate }}" @endif data-floral="{{ $openingFloral ? 'true' : 'false' }}" @if($openingBotanical) data-door-art="ornate" @endif data-opening-style="{{ $openingInk ? 'ink' : ($openingBotanical ? 'garden' : ($openingMinimalist ? 'minimalist' : ($openingElegant ? 'elegant' : ($openingMelayu ? 'melayu' : 'photo')))) }}" @if($openingMinimalist) data-cover-design="{{ $openingForma ? 'forma' : ($openingVellum ? 'vellum' : ($openingAurea ? 'aurea' : 'cinematic')) }}" @endif @if($openingElegant) data-elegant-variant="{{ $openingElegantDesigns[$openingTemplate] }}" @endif @if($openingMinimalist || $openingElegant || $openingMelayu) data-cover-has-art="{{ $openingArtwork !== '' ? 'true' : 'false' }}" @endif data-opening-scene="{{ $openingBotanical ? 'floral-gate' : 'standard' }}" data-opening-motion="{{ ($settings['style']['animation'] ?? null) === false ? 'reduced' : 'user' }}" aria-label="{{ $openingEnglish ? 'Invitation cover' : 'Sampul undangan' }}" style="--opening-bg:{{ $openingColor($openingColors['bg'] ?? null, '#FBF8F1') }};--opening-ink:{{ $openingColor($openingColors['text'] ?? null, '#293B38') }};--opening-accent:{{ $openingColor($openingColors['accent'] ?? $openingColors['gold'] ?? null, '#546955') }};@if($openingMinimalist || $openingElegant || $openingMelayu || $openingAdat || (in_array($openingTemplate, ['laras-pradipta', 'joglo-sogan', 'sagara-pasundan', 'nusa-pranaya', 'cherie-rouge-scroll'], true) && isset($settings['style']['fontFamily'])))--opening-heading:{{ $openingHeading }}@endif">
    @if($openingTemplate === 'sagara-pasundan')<div class="sagara-opening-stage">@endif
    @if($openingTemplate === 'nusa-pranaya')
        <img class="nusa-opening-photo" src="{{ $openingArtwork !== '' ? $openingArtwork : asset('assets/renderers/nusa-pranaya/images/forest-light.webp') }}" width="1024" height="1536" alt="" aria-hidden="true" fetchpriority="high">
        <img class="nusa-opening-weave" src="/assets/renderers/nusa-pranaya/images/tenun-border.svg" width="390" height="36" alt="" aria-hidden="true">
    @elseif($openingTemplate === 'sagara-pasundan')
        <img class="sagara-opening-landscape" src="/assets/renderers/sagara-pasundan/images/pasundan-lake.webp" width="1024" height="1536" alt="" aria-hidden="true" fetchpriority="high">
        <img class="sagara-opening-frame" src="/assets/renderers/sagara-pasundan/images/indigo-frame.svg" width="390" height="800" alt="" aria-hidden="true">
        <img class="sagara-opening-sprig sagara-opening-sprig-left" src="/assets/renderers/sagara-pasundan/images/pasundan-melati-v2.webp" width="750" height="1000" alt="" aria-hidden="true">
        <img class="sagara-opening-sprig sagara-opening-sprig-right" src="/assets/renderers/sagara-pasundan/images/pasundan-melati-v2.webp" width="750" height="1000" alt="" aria-hidden="true">
    @elseif($openingTemplate === 'laras-pradipta')
        <x-laras-opening-scene />
    @elseif($openingTemplate === 'joglo-sogan')
        <x-joglo-opening-scene />
    @elseif($openingTemplate === 'arum-velours')
        <x-arum-opening-scene :names="$openingNames" />
    @elseif($openingTemplate === 'serambi-kencana')
        <x-serambi-opening-scene />
    @endif
    @if($openingTemplate === 'bleuet-jardin-scroll')
        <x-bleuet-opening-scene />
    @endif
    @if($openingTemplate === 'jardin-reverie-scroll')
        <div class="reverie-opening-scene" aria-hidden="true" data-animated="{{ ($settings['style']['decorations'] ?? false) && ($settings['style']['animation'] ?? null) !== false ? 'true' : 'false' }}">
            <img class="reverie-opening-garden" src="/assets/renderers/jardin-reverie-scroll/images/jardin-garden-depth-v4.webp" width="1000" height="1500" alt="" fetchpriority="high" decoding="async">
            <div class="reverie-opening-gate">
                <span class="reverie-opening-door reverie-opening-door-left"><img src="/assets/renderers/jardin-reverie-scroll/images/jardin-gate-left-v1.webp" width="720" height="1440" alt="" decoding="async" fetchpriority="high"></span>
                <span class="reverie-opening-door reverie-opening-door-right"><img src="/assets/renderers/jardin-reverie-scroll/images/jardin-gate-left-v1.webp" width="720" height="1440" alt="" decoding="async"></span>
            </div>
            @foreach(['foliage' => 'jardin-foliage-v2', 'hanging-blossom' => 'jardin-hanging-blossom-v3', 'climbing-rose' => 'jardin-climbing-rose-v3', 'delphinium' => 'jardin-delphinium-v3', 'peony-left' => 'jardin-peony-v3', 'peony-right' => 'jardin-peony-v3'] as $botanical => $asset)
                <span class="reverie-opening-botanical reverie-opening-{{ $botanical }}">
                    <span class="reverie-opening-arrival"><img class="reverie-opening-sway" src="/assets/renderers/jardin-reverie-scroll/images/{{ $asset }}.webp" width="{{ $asset === 'jardin-peony-v3' ? 760 : 600 }}" height="{{ $asset === 'jardin-peony-v3' ? 507 : 900 }}" alt="" decoding="async"></span>
                </span>
            @endforeach
            @if(($settings['style']['decorations'] ?? false) && ($settings['style']['animation'] ?? null) !== false)
                <span class="reverie-opening-butterfly">
                    <span class="reverie-opening-arrival">
                        <span class="reverie-opening-flight">
                            <span class="reverie-opening-wing reverie-opening-wing-left"><img src="/assets/renderers/jardin-reverie-scroll/images/jardin-butterfly-gold-wing-v3.webp" width="420" height="420" alt="" decoding="async"></span>
                            <span class="reverie-opening-wing reverie-opening-wing-right"><img src="/assets/renderers/jardin-reverie-scroll/images/jardin-butterfly-gold-wing-v3.webp" width="420" height="420" alt="" decoding="async"></span>
                            <img class="reverie-opening-butterfly-body" src="/assets/renderers/jardin-reverie-scroll/images/jardin-butterfly-body-v2.webp" width="240" height="480" alt="" decoding="async">
                        </span>
                    </span>
                </span>
                <span class="reverie-opening-butterfly reverie-opening-butterfly-profile">
                    <span class="reverie-opening-arrival"><span class="reverie-opening-flight"><img class="reverie-opening-profile-art" src="/assets/renderers/jardin-reverie-scroll/images/jardin-butterfly-side-v3.webp" width="420" height="420" alt="" decoding="async"></span></span>
                </span>
            @endif
        </div>
    @endif
    @if($openingTemplate === 'jardin-soleil')
        <div class="soleil-opening-botanicals" aria-hidden="true"><span class="soleil-opening-garland-top"><img src="/assets/renderers/jardin-soleil/images/garden-v2/garden-canopy.webp" width="1200" height="600" alt="" decoding="async"></span><span class="soleil-opening-garland-bottom"><img src="/assets/renderers/jardin-soleil/images/garden-v2/garden-canopy.webp" width="1200" height="600" alt="" decoding="async"></span></div>
    @endif
    @if($openingTemplate === 'fleur-de-givre')
        <div class="givre-opening-folio" aria-hidden="true">
            @foreach(['left', 'right'] as $leaf)
                <div class="givre-opening-leaf givre-opening-leaf-{{ $leaf }}">
                    <svg class="givre-opening-frame" viewBox="0 0 400 760" fill="none" preserveAspectRatio="none" aria-hidden="true">
                        <path class="givre-opening-frame-line" pathLength="1" vector-effect="non-scaling-stroke" d="M200 30C294 30 374 101 374 196V730H26V196C26 101 106 30 200 30Z"/>
                        <path class="givre-opening-frame-line givre-opening-frame-inner" pathLength="1" vector-effect="non-scaling-stroke" d="M200 39C289 39 365 107 365 197V721H35V197C35 107 111 39 200 39Z"/>
                    </svg>
                </div>
            @endforeach
        </div>
        <div class="givre-opening-botanicals" aria-hidden="true">
            <div class="givre-opening-flower givre-opening-canopy"><img src="/assets/renderers/fleur-de-givre/images/givre-orchid-canopy-v2.webp" width="1200" height="800" alt="" decoding="async" fetchpriority="high"></div>
            <div class="givre-opening-flower givre-opening-garden"><img src="/assets/renderers/fleur-de-givre/images/givre-orchid-garden-v2.webp" width="1200" height="800" alt="" decoding="async"></div>
        </div>
    @endif
    @if($openingTemplate === 'violette-lettre')
        <div class="violette-bookplate" aria-hidden="true"><img class="violette-opening-hydrangea" src="/assets/renderers/violette-lettre/images/violette-hydrangea.webp" width="1000" height="700" alt="" decoding="async"><img class="violette-opening-birds" src="/assets/renderers/violette-lettre/images/violette-birds.webp" width="1000" height="667" alt="" decoding="async"></div>
    @endif
    @if($openingAurea)
        <div class="rimba-opening-ornaments" aria-hidden="true">
            <img class="aurea-opening-foliage" src="/assets/renderers/aurea-vow-scroll/images/ivory-foliage.webp" width="1024" height="1024" alt="" decoding="async">
            <img class="aurea-opening-foliage aurea-opening-foliage-bottom" src="/assets/renderers/aurea-vow-scroll/images/ivory-foliage.webp" width="1024" height="1024" alt="" decoding="async">
        </div>
        <div class="aurea-opening-stamp" aria-hidden="true">@foreach($openingStamp as $number)<span>{{ $number }}</span>@endforeach</div>
    @endif
    @if($openingAdat)
        <x-adat-opening-scene :template="$openingTemplate" />
    @endif
    @if($openingMelayu)
        <img class="melayu-opening-garden" src="/assets/renderers/melayu/images/melayu-garden-v3.webp" alt="" aria-hidden="true" fetchpriority="high" decoding="async">
    @endif
    @if($openingDayak)
        <div class="dayak-opening-landscape" aria-hidden="true"><img class="dayak-opening-scenery" src="/assets/renderers/dayak/images/dayak-opening-v2.webp" width="1024" height="1536" alt="" fetchpriority="high" decoding="async"></div>
    @endif
    @if($openingBotanical)
        <x-invitation-garden-backdrop :template="$openingTemplate" />
    @elseif($openingArtwork && !$openingMinimalist && !$openingElegant && !$openingAdat && $openingTemplate !== 'serambi-kencana')
        <img class="rimba-opening-art" src="{{ $openingArtwork }}" alt="" aria-hidden="true" fetchpriority="high" decoding="async">
    @endif
    @if($openingBotanical)
        <x-floral-opening-scene :template="$openingTemplate" />
    @endif
    @if($openingBotanical && ($settings['style']['decorations'] ?? false))
        <div class="rimba-falling" aria-hidden="true">
            @for($petalIndex = 0; $petalIndex < 22; $petalIndex++)
                <span class="rimba-particle {{ $petalIndex % 4 === 0 ? 'rimba-particle-leaf' : 'rimba-particle-petal' }}" style="left:{{ ($petalIndex * 37 + 9) % 100 }}%;--fall-duration:{{ 13 + ($petalIndex * 7) % 10 }}s;--fall-delay:-{{ $petalIndex * 1.7 }}s;--fall-size:{{ 18 + ($petalIndex * 7) % 18 }}px;--fall-drift:{{ $petalIndex % 2 === 0 ? 65 : -55 }}px"></span>
            @endfor
        </div>
    @endif
    @if($openingTemplate === 'elan-noir')
        <span class="elan-opening-monogram" aria-hidden="true">{{ mb_substr($openingConfig['couple']['bride']['name'], 0, 1) }}<i>{{ mb_substr($openingConfig['couple']['groom']['name'], 0, 1) }}</i></span>
    @endif
    @if($openingTemplate === 'cherie-rouge-scroll')
        <x-cherie-opening-scene :config="$openingConfig" :english="$openingEnglish" :guest="$openingGuest" :date="$openingDate" :mode="$settings['mode']" />
    @elseif($openingVellum)
        <x-vellum-opening-scene :config="$openingConfig" :english="$openingEnglish" :guest="$openingGuest" :date="$openingDate" :mode="$settings['mode']" />
    @elseif($openingTemplate === 'timeless-romance')
        <x-timeless-opening-scene :config="$openingConfig" :english="$openingEnglish" :guest="$openingGuest" :date="$openingDate" :mode="$settings['mode']" />
    @elseif($openingTemplate === 'flower-garden')
        <x-flower-garden-opening-scene :config="$openingConfig" :english="$openingEnglish" :guest="$openingGuest" :date="$openingDate" :mode="$settings['mode']" />
    @elseif($openingTemplate === 'conte-fleuri-scroll')
        <x-conte-fleuri-opening-scene :config="$openingConfig" :english="$openingEnglish" :guest="$openingGuest" :date="$openingDate" :mode="$settings['mode']" />
    @elseif($openingTemplate === 'orangerie-scroll')
        <x-orangerie-opening-scene :config="$openingConfig" :english="$openingEnglish" :guest="$openingGuest" :date="$openingDate" :mode="$settings['mode']" />
    @elseif($openingTemplate === 'paon-bordeaux-scroll')
        <x-paon-bordeaux-opening-scene :config="$openingConfig" :english="$openingEnglish" :guest="$openingGuest" :date="$openingDate" :mode="$settings['mode']" />
    @elseif($openingTemplate === 'salvia-scroll')
        <x-salvia-opening-scene :config="$openingConfig" :english="$openingEnglish" :guest="$openingGuest" :date="$openingDate" :mode="$settings['mode']" />
    @elseif($openingTemplate === 'celeste-amour')
        <x-celeste-opening-scene :config="$openingConfig" :english="$openingEnglish" :guest="$openingGuest" :date="$openingDate" :mode="$settings['mode']" />
    @else
    <div class="rimba-opening-layout">
        @if($openingMinimalist && !$openingAurea && !$openingVellum)
            <div class="minimalist-cover-visual" aria-hidden="true">
                @if($openingArtwork)
                    <img class="rimba-opening-art" data-minimalist-cover-art src="{{ $openingArtwork }}" alt="" fetchpriority="high" decoding="async">
                @endif
            </div>
        @endif
        @if($openingElegant)
            <div class="elegant-cover-visual" aria-hidden="true">
                <div class="elegant-cover-portrait">
                    @if($openingTemplate === 'swan-reverie-scroll')
                        <x-swan-opening-scene />
                    @elseif($openingArtwork)
                        <img class="rimba-opening-art" data-elegant-cover-art src="{{ $openingArtwork }}" alt="" fetchpriority="high" decoding="async">
                    @endif
                </div>
                @if($openingElegantAccent)<img class="elegant-cover-botanical" src="{{ $openingElegantAccent }}" alt="" decoding="async">@endif
                @if($openingTemplate === 'villa-serene-scroll' && ($openingConfig['entitlements']['customStyle'] ?? false))
                    <span class="villa-opening-olive"><img src="/assets/renderers/villa-serene-scroll/images/villa-olive-v2.webp" width="480" height="733" alt="" decoding="async"></span>
                @endif
            </div>
        @endif
        <div class="rimba-opening-copy">
            @if($openingDayak)
                <span class="dayak-opening-corners" aria-hidden="true"><img src="/assets/renderers/dayak/images/dayak-corner-v3.webp" width="760" height="741" alt="" decoding="async"><img src="/assets/renderers/dayak/images/dayak-corner-v3.webp" width="760" height="741" alt="" decoding="async"></span>
                <img class="dayak-opening-emblem" src="/assets/renderers/dayak/images/dayak-band-v3.webp" width="1100" height="75" alt="" aria-hidden="true" decoding="async">
            @endif
            @if($openingTemplate === 'eternal-harmony')
                <svg class="eh-opening-xi" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><circle cx="32" cy="32" r="30.5" stroke-width="1"/><g transform="translate(6.5 1) scale(.8)"><path d="M9 14h20M19 8v12M7 20h24M11 25h16v8H11zM13 37l3 3M25 37l-3 3M7 43h24M11 47h16v8H11z"/><path transform="translate(25 0)" d="M9 14h20M19 8v12M7 20h24M11 25h16v8H11zM13 37l3 3M25 37l-3 3M7 43h24M11 47h16v8H11z"/></g></svg>
            @elseif($openingAdat && !$openingDayak)
                <span class="adat-opening-seal" aria-hidden="true">{{ mb_substr($openingNames[0], 0, 1) }}<i>&amp;</i>{{ mb_substr($openingNames[1], 0, 1) }}</span>
            @endif
            @if($openingBotanical)<div class="rimba-opening-identity">@endif
            @if($openingMinimalist)<div class="minimalist-cover-identity">@endif
            @if($openingElegant)<div class="elegant-cover-identity">@endif
            @if($openingTemplate === 'serambi-kencana')<div class="serambi-opening-identity">@endif
            @if($openingTemplate === 'villa-serene-scroll' && !$openingArtwork && ($openingConfig['entitlements']['customStyle'] ?? false))
                <img class="villa-opening-cameo" src="/assets/renderers/villa-serene-scroll/images/villa-villa-v2.webp" width="640" height="453" alt="" aria-hidden="true" decoding="async">
            @endif
            <p>{{ ($openingConfig['coverTitle'] ?? '') ?: $openingText($openingEnglish ? 'Wedding invitation' : 'Undangan pernikahan') }}</p>
            @if($openingInk)<img class="rimba-ink-opening" src="{{ asset('assets/renderers/bleu-vow-scroll/images/ink-pavilion.webp') }}" width="960" height="960" alt="" aria-hidden="true" decoding="async" fetchpriority="high">@endif
            @if($openingTemplate === 'eternal-harmony')<p class="eh-opening-intro">{{ $openingText($openingEnglish ? 'With joy, we invite you to witness the beginning of our journey.' : 'Dengan sukacita, kami mengundang Anda untuk menyaksikan awal perjalanan kami.') }}</p>@endif
            <h1><span>{{ $openingNames[0] }}</span><em>&amp;</em><span>{{ $openingNames[1] }}</span></h1>
            @if($openingForma)
                <time class="rimba-opening-date" datetime="{{ $openingConfig['weddingDate'] ?? '' }}" aria-label="{{ $openingDate }}" data-ui>@if(count($openingStamp) === 3)@foreach($openingStamp as $part)<span>{{ $part }}</span>@endforeach @else{{ $openingDate }}@endif</time>
            @else
                <p class="rimba-opening-date">{{ $openingDate }}</p>
            @endif
            @if($openingBotanical)<span class="rimba-opening-divider" aria-hidden="true"></span>@endif
            @if($openingTemplate === 'serambi-kencana')</div><div class="serambi-opening-welcome">@endif
            @if($openingBotanical)</div><div class="rimba-opening-welcome">@endif
            @if($openingMinimalist)</div><div class="minimalist-cover-welcome">@endif
            @if($openingElegant)<span class="elegant-cover-divider" aria-hidden="true"></span></div><div class="elegant-cover-welcome">@endif
            <div class="rimba-opening-guest"><span>{{ $openingTemplate === 'eternal-harmony' ? ($openingEnglish ? 'Dear' : 'Kepada Yth.') : $openingText($openingEnglish ? 'With love, to' : 'Kepada yang terkasih') }}</span><strong>{{ $openingGuest }}</strong></div>
            <button type="button" class="rimba-opening-button" data-opening-button disabled>
                @if($openingTemplate === 'fleur-de-givre')
                    <svg class="givre-opening-envelope" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 6h18v13H3zM3 6l9 7 9-7"/></svg>
                @endif
                {{ $openingText($openingEnglish ? 'Open invitation' : 'Buka Undangan') }}
            </button>
            @if($settings['mode'] === 'catalog')<p class="rimba-opening-note">{{ $openingEnglish ? 'Warisan preview · Illustrative details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
            @if($openingRemoteArtwork)<p class="rimba-opening-art-notice" data-opening-art-notice role="status" hidden>{{ $openingEnglish ? 'Invitation illustrations are unavailable. You can still open the invitation.' : 'Ilustrasi undangan belum dapat dimuat. Undangan tetap dapat dibuka.' }}</p>@endif
            @if($openingBotanical)</div>@endif
            @if($openingMinimalist)</div>@endif
            @if($openingElegant)</div>@endif
            @if($openingTemplate === 'serambi-kencana')</div>@endif
        </div>
    </div>
    @endif
    @if($openingTemplate === 'sagara-pasundan')</div>@endif
</section>
