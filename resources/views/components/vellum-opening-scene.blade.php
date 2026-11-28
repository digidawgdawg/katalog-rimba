@props(['config', 'english', 'guest', 'date', 'mode'])
<div class="vv-opening-scene">
    <header @class(['vv-opening-heading', 'vv-opening-long-names' => mb_strlen($config['couple']['bride']['name']) + mb_strlen($config['couple']['groom']['name']) > 26])>
        <h1><span>{{ $config['couple']['bride']['name'] }}</span><em>&amp;</em><span>{{ $config['couple']['groom']['name'] }}</span></h1>
        <p>{{ ($config['coverTitle'] ?? '') ?: ($english ? 'Wedding invitation' : 'Undangan pernikahan') }}</p>
        <time datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
    </header>
    <button type="button" class="vv-opening-trigger" data-opening-button disabled>
        <span class="vv-opening-envelope-wrap" data-vellum-envelope aria-hidden="true">
            <span class="vv-opening-back"></span>
            <span class="vv-opening-pocket"></span>
            <span class="vv-opening-flap"><span class="vv-flap-outer"></span><span class="vv-flap-inner"></span></span>
            <span class="vv-opening-seal"><img src="/assets/renderers/vellum-vow-scroll/images/ivory-envelope.webp" width="1000" height="690" alt="" decoding="async"></span>
            <img class="vv-opening-envelope" src="/assets/renderers/vellum-vow-scroll/images/ivory-envelope.webp" width="1000" height="690" alt="" decoding="async" fetchpriority="high">
        </span>
        <span class="vv-opening-action">{{ $english ? 'Open invitation' : 'Buka Undangan' }}<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span>
    </button>
    <div class="vv-opening-guest"><span>{{ $english ? 'With love, to' : 'Kepada yang terkasih' }}</span><strong>{{ $guest }}</strong></div>
    @if($mode === 'catalog')<p class="vv-opening-note">{{ $english ? 'Warisan preview · Illustrative details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
</div>
<div class="vv-opening-letter-viewport" data-vellum-letter-viewport aria-hidden="true">
    <div class="vv-opening-letter" data-vellum-letter>
        <div class="vv-opening-letter-copy">
            <div class="vv-opening-letter-names"><span>{{ $config['couple']['bride']['name'] }}</span><em>&amp;</em><span>{{ $config['couple']['groom']['name'] }}</span></div>
            <time datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
            <p>{{ ($config['coverTitle'] ?? '') ?: ($english ? 'Wedding invitation' : 'Undangan pernikahan') }}</p>
        </div>
    </div>
</div>
