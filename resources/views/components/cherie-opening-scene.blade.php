@props(['config', 'english', 'guest', 'date', 'mode'])
<div class="cr-opening-scene" data-cherie-opening>
    <header class="cr-opening-heading">
        <h1><span>{{ $config['couple']['bride']['name'] }}</span><em>&amp;</em><span>{{ $config['couple']['groom']['name'] }}</span></h1>
        <p>{{ $config['coverTitle'] ?: ($english ? 'Our wedding invitation' : 'Undangan pernikahan') }}</p>
        <time datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
    </header>
    <div class="cr-opening-welcome">
        <p>{{ $english ? 'A letter, with love, for' : 'Sepucuk cerita, untuk' }}<strong>{{ $guest }}</strong></p>
    </div>
    <button type="button" class="cr-envelope-trigger" data-opening-button disabled>
        <span class="cr-opening-stationery" data-cherie-envelope aria-hidden="true">
            <span class="cr-opening-envelope-back"><img src="/assets/renderers/cherie-rouge-scroll/images/rouge-envelope-v1.webp" alt="" width="1000" height="750" fetchpriority="high" decoding="async"></span>
            <span class="cr-opening-envelope-front"><img src="/assets/renderers/cherie-rouge-scroll/images/rouge-envelope-v1.webp" alt="" width="1000" height="750" decoding="async"></span>
            <span class="cr-opening-flap"><span class="cr-flap-face cr-flap-outer"></span><span class="cr-flap-face cr-flap-inner"></span></span>
            <span class="cr-opening-seal"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M16 25S5 18 5 11c0-6 8-7 11-1 3-6 11-5 11 1 0 7-11 14-11 14Z"/></svg></span>
        </span>
        <span class="cr-opening-action">{{ $english ? 'Open invitation' : 'Buka Undangan' }}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span>
    </button>
    @if($mode === 'catalog')<p class="cr-opening-demo">{{ $english ? 'Warisan preview · Fictional details' : 'Preview Warisan · Data ilustratif' }}</p>@endif
</div>
<div class="cr-opening-letter-viewport" data-cherie-letter-viewport aria-hidden="true">
    <div class="cr-opening-letter" data-cherie-letter>
        <div class="cr-opening-letter-copy">
            <p>{{ $config['coverTitle'] ?: ($english ? 'Our wedding invitation' : 'Undangan pernikahan') }}</p>
            <div class="cr-opening-letter-names"><span>{{ $config['couple']['bride']['name'] }}</span><em>&amp;</em><span>{{ $config['couple']['groom']['name'] }}</span></div>
            <time datetime="{{ $config['weddingDate'] ?? '' }}">{{ $date }}</time>
            <svg class="cr-opening-heart" viewBox="0 0 160 76" fill="none"><path pathLength="1" d="M5 57c24 12 43 13 65-1C109 32 115 6 97 7 76 8 76 30 80 37 91 12 65-6 56 12 45 37 91 66 154 53" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
        </div>
    </div>
</div>
