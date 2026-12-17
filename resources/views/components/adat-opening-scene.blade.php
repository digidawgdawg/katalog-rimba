@props(['template'])
@php
    $sceneAssets = match ($template) {
        'dayak' => [
            ['dayak-weave.webp', 'texture'],
            ['dayak-fern-v3.webp', 'dayak-fern'],
            ['dayak-beads-v3.webp', 'dayak-beads'],
            ['dayak-corner-v3.webp', 'dayak-corner left'],
            ['dayak-corner-v3.webp', 'dayak-corner right'],
        ],
        'melayu' => [
            ['melayu-gallery-garland-v5.webp', 'canopy'],
            ['melayu-songket-v2.webp', 'hem'],
            ['melayu-jasmine-petal-v4.webp', 'petal one'],
            ['melayu-jasmine-petal-v4.webp', 'petal two'],
        ],
        'lentera-xi-scroll' => [
            ['refresh/xi-moon-gate-v2.webp', 'xi-moon'],
            ['refresh/xi-silk-lantern-v2.webp', 'xi-lantern left'],
            ['refresh/xi-silk-lantern-v2.webp', 'xi-lantern right'],
            ['refresh/xi-peony-spray-v2.webp', 'xi-peony'],
            ['refresh/xi-peony-spray-v2.webp', 'xi-peony left'],
            ['plum-blossom.webp', 'xi-plum'],
        ],
        'eternal-harmony' => [
            ['gate-left.webp', 'eh-gate left'],
            ['gate-right.webp', 'eh-gate right'],
            ['lattice-corner.webp', 'eh-corner left'],
            ['lattice-corner.webp', 'eh-corner right'],
        ],
        'warm-narrative' => [
            ['refresh/warm-portal-v2.webp', 'warm-portal'],
            ['refresh/warm-sakura-v2.webp', 'warm-sakura left'],
            ['refresh/warm-sakura-v2.webp', 'warm-sakura right'],
        ],
        'prada-melati' => [
            ['CeplokKawung.svg', 'texture'],
            ['AktorGunungan.svg', 'crest'],
            ['RonceanMelatiL.svg', 'jasmine left'],
            ['RonceanMelatiR.svg', 'jasmine right'],
            ['TumpalBand.svg', 'hem'],
            ['PojokPraba.svg', 'corner left'],
            ['PojokPraba.svg', 'corner right'],
        ],
        'insang-kencana' => [
            ['LatarBokeh.webp', 'scenery'],
            ['BingkaiAtas.webp', 'canopy'],
            ['kencana-pendant-v1.webp', 'crest'],
            ['RantingSamping.webp', 'branch left'],
            ['RantingSamping.webp', 'branch right'],
            ['GarlandBunga.webp', 'hem'],
            ['Kupu.webp', 'bird one'],
            ['Kupu2.webp', 'bird two'],
        ],
        default => [],
    };
@endphp
<div class="adat-opening-scene" aria-hidden="true">
    <div class="adat-opening-architecture"></div>
    @foreach($sceneAssets as [$filename, $layer])
        <div class="adat-cover-layer {{ $layer }}"><img src="/assets/renderers/{{ $template }}/images/{{ $filename }}" alt="" decoding="async" draggable="false"></div>
    @endforeach
    <span class="adat-opening-glint one"></span><span class="adat-opening-glint two"></span><span class="adat-opening-glint three"></span>
</div>
