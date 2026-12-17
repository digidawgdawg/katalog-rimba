@props(['names' => ['', '']])
@php($art = '/assets/renderers/arum-velours/images/arum/')
<div class="arum-opening" aria-hidden="true">
    <span class="arum-opening-corner arum-opening-corner-tl"><img src="{{ $art }}corner.webp" width="640" height="644" alt="" fetchpriority="high" decoding="async"></span>
    <span class="arum-opening-corner arum-opening-corner-tr"><img src="{{ $art }}corner.webp" width="640" height="644" alt="" decoding="async"></span>
    <span class="arum-opening-petals">@for($i = 0; $i < 12; $i++)<i></i>@endfor</span>
    <div class="arum-envelope">
        <span class="arum-envelope-back"></span>
        <span class="arum-envelope-spray"><img src="{{ $art }}floral-spray.webp" width="520" height="879" alt="" decoding="async"></span>
        {{-- The letter waits inside the pocket; opening lifts it out and carries it toward the reader. --}}
        <span class="arum-envelope-letter"><span class="arum-letter-card"><small>The Wedding of</small><b>{{ mb_substr($names[0] ?? '', 0, 1) }}<i>&amp;</i>{{ mb_substr($names[1] ?? '', 0, 1) }}</b><img src="{{ $art }}gold-swirl.webp" width="740" height="48" alt="" decoding="async"></span></span>
        <span class="arum-envelope-front"></span>
        <span class="arum-envelope-flap"></span>
        <span class="arum-envelope-cluster"><img src="{{ $art }}floral-cluster.webp" width="1000" height="375" alt="" decoding="async"></span>
        <span class="arum-envelope-seal">
            <img class="arum-seal-half arum-seal-half-left" src="{{ $art }}seal.webp" width="360" height="367" alt="" decoding="async">
            <img class="arum-seal-half arum-seal-half-right" src="{{ $art }}seal.webp" width="360" height="367" alt="" decoding="async">
            <span class="arum-seal-glint"></span>
        </span>
    </div>
    <span class="arum-opening-flood"></span>
</div>
