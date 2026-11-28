<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1000" viewBox="0 0 600 1000" role="img" aria-labelledby="title">
    <title id="title">{{ $workspaceTheme['name'] }} — contoh desain undangan</title>
    <rect width="600" height="1000" fill="{{ $workspaceTheme['theme']['colors']['bg'] }}"/>
    <rect x="28" y="28" width="544" height="944" rx="{{ in_array($workspaceTheme['key'], ['soft-bloom', 'pavilion-romance']) ? '220' : '0' }}" fill="none" stroke="{{ $workspaceTheme['accent'] }}" stroke-opacity=".5"/>
    <path d="M275 160h50M300 135v50M275 815h50" stroke="{{ $workspaceTheme['accent'] }}" stroke-width="1"/>
    <g fill="{{ $workspaceTheme['theme']['colors']['text'] }}" text-anchor="middle" font-family="Georgia,serif">
        <text x="300" y="300" font-size="15" letter-spacing="5">THE WEDDING OF</text>
        <text x="300" y="425" font-size="70">Liber</text>
        <text x="300" y="495" font-size="38" font-style="italic" fill="{{ $workspaceTheme['accent'] }}">&amp;</text>
        <text x="300" y="580" font-size="70">Sari</text>
        <text x="300" y="680" font-size="18" letter-spacing="3">20 · 06 · 2027</text>
        <text x="300" y="875" font-size="21">{{ $workspaceTheme['name'] }}</text>
        <text x="300" y="915" font-size="12" letter-spacing="4">RIMBA</text>
    </g>
</svg>
