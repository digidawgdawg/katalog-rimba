@props(['config', 'english' => false, 'guest', 'date', 'mode' => 'public'])
<div class="celeste-opening-scene">
    <img class="celeste-opening-bloom celeste-opening-bloom-top" src="/assets/renderers/celeste-amour/images/celeste-florals.webp" width="1200" height="400" alt="" aria-hidden="true" decoding="async">
    <img class="celeste-opening-bloom celeste-opening-bloom-bottom" src="/assets/renderers/celeste-amour/images/celeste-florals.webp" width="1200" height="400" alt="" aria-hidden="true" decoding="async">
    <div class="celeste-opening-content">
        <header class="celeste-opening-identity">
            <p class="celeste-opening-title">{{ ($config['coverTitle'] ?? '') ?: ($english ? 'Wedding invitation' : 'Undangan pernikahan') }}</p>
            <h1><span>{{ $config['couple']['bride']['name'] }}</span><em>&amp;</em><span>{{ $config['couple']['groom']['name'] }}</span></h1>
            <p class="celeste-opening-date">{{ $date }}</p>
        </header>
        <div class="celeste-envelope-stage">
            <div class="celeste-envelope" aria-hidden="true">
                <div class="celeste-envelope-back"></div>
                <div class="celeste-envelope-letter" aria-hidden="true">
                    <img class="celeste-letter-flowers" src="/assets/renderers/celeste-amour/images/celeste-florals.webp" width="1200" height="400" alt="" decoding="async">
                    <span class="celeste-envelope-monogram">{{ mb_substr($config['couple']['bride']['name'], 0, 1) }}<em>&amp;</em>{{ mb_substr($config['couple']['groom']['name'], 0, 1) }}</span>
                    <span class="celeste-letter-date">{{ $date }}</span>
                </div>
                <div class="celeste-envelope-pocket">
                    <span class="celeste-envelope-fold celeste-envelope-fold-left"></span>
                    <span class="celeste-envelope-fold celeste-envelope-fold-right"></span>
                    <span class="celeste-envelope-fold celeste-envelope-fold-bottom"></span>
                </div>
                <div class="celeste-envelope-flap">
                    <div class="celeste-envelope-flap-leaf">
                        <div class="celeste-envelope-flap-front"><img class="celeste-envelope-lace" src="/assets/renderers/celeste-amour/images/celeste-lace.webp" width="1000" height="500" alt="" decoding="async"></div>
                        <div class="celeste-envelope-flap-back"><img class="celeste-flap-lining" src="/assets/renderers/celeste-amour/images/celeste-florals.webp" width="1200" height="400" alt="" decoding="async"></div>
                    </div>
                </div>
            </div>
            <button class="rimba-opening-button celeste-opening-seal" type="button" data-opening-button disabled>
                <span class="celeste-opening-seal-art" aria-hidden="true"><img src="/assets/renderers/celeste-amour/images/celeste-seal.webp" width="480" height="320" alt="" decoding="async"></span>
                <span class="celeste-opening-button-label">{{ $english ? 'Open invitation' : 'Buka undangan' }}</span>
            </button>
        </div>
        <div class="celeste-opening-guest"><span>{{ $english ? 'With love, to' : 'Kepada yang terkasih' }}</span><strong>{{ $guest }}</strong></div>
        @if($mode === 'catalog')<p class="celeste-opening-note">{{ $english ? 'Warisan preview · Illustrative details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
    </div>
</div>
