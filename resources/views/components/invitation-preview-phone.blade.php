@props(['enabled' => false, 'palette' => [], 'showroom' => null, 'theme' => null, 'guest' => ''])
@if($enabled)
    @php
        $previewColors = is_array($palette) ? $palette : [];
        $previewColor = fn (mixed $value, string $fallback): string => is_string($value) && preg_match('/^#[a-f0-9]{6}$/iD', $value) ? $value : $fallback;
        $previewBackground = $previewColor($previewColors['bg'] ?? null, '#FAF9F6');
        $previewSurface = $previewColor($previewColors['surface'] ?? null, $previewBackground);
        $previewAccent = $previewColor($previewColors['accent'] ?? $previewColors['gold'] ?? null, '#346739');
        $previewLuminance = function (string $hex): float {
            $channels = array_map(fn (string $pair): float => hexdec($pair) / 255, str_split(ltrim($hex, '#'), 2));
            $linear = array_map(fn (float $channel): float => $channel <= 0.03928 ? $channel / 12.92 : (($channel + 0.055) / 1.055) ** 2.4, $channels);

            return 0.2126 * $linear[0] + 0.7152 * $linear[1] + 0.0722 * $linear[2];
        };
        $previewDarkBackground = $previewLuminance($previewBackground) < 0.2;
        $previewInk = $previewDarkBackground ? '#F4F1EA' : '#1F2420';
        $previewOnAccent = $previewLuminance($previewAccent) < 0.3 ? '#FFFFFF' : '#16140F';
        $hasShowroom = is_array($showroom) && $theme;
        $showroomGuest = is_string($guest) && $guest !== 'Tamu Undangan' ? $guest : '';
        $neighbourQuery = array_filter(['kategori' => $showroom['context']['kategori'] ?? null, 'to' => $showroomGuest ?: null]);
    @endphp
    <div @class(['invitation-preview-scene', 'has-showroom' => $hasShowroom]) data-invitation-phone-preview data-preview-tone="{{ $previewDarkBackground ? 'dark' : 'light' }}" style="--preview-bg:{{ $previewBackground }};--preview-surface:{{ $previewSurface }};--preview-accent:{{ $previewAccent }};--preview-ink:{{ $previewInk }};--preview-on-accent:{{ $previewOnAccent }}">
        <div class="invitation-preview-backdrop" data-preview-phone-backdrop aria-hidden="true"></div>
        @if($hasShowroom)
            <aside class="invitation-preview-showroom" data-preview-showroom aria-labelledby="preview-showroom-title">
                <a class="showroom-back" href="{{ $showroom['catalogUrl'] }}">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>
                    <span>{{ __('Kembali ke katalog') }}</span>
                </a>
                <div class="showroom-heading">
                    <h2 id="preview-showroom-title">{{ $theme->name }}</h2>
                    <p>{{ __('Kategori :category. Nama, foto dan tanggal di sini hanya contoh, semuanya diganti dengan milik Anda.', ['category' => __($theme->category)]) }}</p>
                </div>
                <form class="showroom-guest" method="GET" action="{{ route('preview', $theme->slug) }}">
                    @foreach($showroom['context'] as $contextKey => $contextValue)<input type="hidden" name="{{ $contextKey }}" value="{{ $contextValue }}">@endforeach
                    <label for="preview-guest-name">{{ __('Coba dengan nama tamu Anda') }}</label>
                    <div class="showroom-guest-row">
                        <input id="preview-guest-name" name="to" maxlength="100" autocomplete="off" value="{{ $showroomGuest }}" placeholder="{{ __('Bapak Budi sekeluarga') }}">
                        <button type="submit">{{ __('Terapkan') }}</button>
                    </div>
                </form>
                <a class="showroom-choose" href="{{ $showroom['chooseUrl'] }}" data-preview-choose>{{ __('Pilih desain ini') }}</a>
                @if($showroom['previous'] || $showroom['next'])
                    <nav class="showroom-neighbours" aria-label="{{ __('Desain lain') }}">
                        @if($showroom['previous'])
                            <a class="showroom-previous" href="{{ route('preview', ['theme' => $showroom['previous']->slug, ...$neighbourQuery]) }}" rel="prev" aria-label="{{ __('Desain sebelumnya: :name', ['name' => $showroom['previous']->name]) }}">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>
                                <span class="showroom-neighbour-text"><span>{{ __('Sebelumnya') }}</span><strong>{{ $showroom['previous']->name }}</strong></span>
                            </a>
                        @endif
                        @if($showroom['next'])
                            <a class="showroom-next" href="{{ route('preview', ['theme' => $showroom['next']->slug, ...$neighbourQuery]) }}" rel="next" aria-label="{{ __('Desain berikutnya: :name', ['name' => $showroom['next']->name]) }}">
                                <span class="showroom-neighbour-text"><span>{{ __('Berikutnya') }}</span><strong>{{ $showroom['next']->name }}</strong></span>
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
                            </a>
                        @endif
                    </nav>
                @endif
            </aside>
        @endif
        <div class="invitation-preview-device">
            <div class="invitation-preview-screen" data-preview-phone-screen>{{ $slot }}</div>
            <img class="invitation-preview-device-art" data-preview-phone-art src="{{ asset('assets/invitation-phone-burgundy.webp') }}" alt="" aria-hidden="true" width="784" height="1600" decoding="async" draggable="false">
        </div>
    </div>
@else
    {{ $slot }}
@endif
