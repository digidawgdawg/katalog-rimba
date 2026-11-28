@if($reactRenderer ?? null)
    @include('react-invitation')
@elseif(!request()->boolean('_rimba_reader') && !request()->routeIs('invitations.preview*'))
    @include('native-invitation-desktop')
@else
@php
    $embeddedPreview = ($embeddedPreview ?? false) || request()->boolean('_rimba_reader');
@endphp
<x-layout :title="$demo && !$embeddedPreview ? __('Preview :name', ['name' => $theme->name]) : $details['bride'].' & '.$details['groom']" :bare="true" :text-morph="false" :language="$details['language'] ?? 'id'">
    @push('metadata')<link rel="stylesheet" href="{{ asset('assets/invitation.css') }}">@endpush
    @if($workspaceTheme ?? null)
        @push('metadata')<link rel="stylesheet" href="{{ asset('assets/workspace-invitation.css') }}">@endpush
    @endif
    @if($importedTemplate ?? null)
        @push('metadata')<link rel="stylesheet" href="{{ $importedTemplate['stylesheet'] }}">@endpush
    @endif
    @php
        $labels = config('rimba.invitation_strings.'.($details['language'] ?? 'id'));
        $rsvpClosed = isset($invitation) && !($privatePreview ?? false) && $invitation->rsvpIsClosed();
        $sectionEnabled = fn (string $id): bool => app(\App\Services\InvitationSectionVisibility::class)->isEnabled($details, $id) && !($id === 'rsvp' && $rsvpClosed);
        $coverPhoto = $sectionPhotos['cover'][0]['src'] ?? $photos[0] ?? ($demo ? asset('assets/hero-couple.webp') : null);
        $sectionCopy = app(\App\Services\InvitationTemplateContent::class)->copy($theme, $details);
        $appearance = $appearance ?? app(\App\Services\InvitationAppearance::class)->forDetails($details);
        $palette = $appearance['palette'];
        $legacyAccent = !array_key_exists('theme_palette', $details) && !array_key_exists('theme_colors_enabled', $details) && preg_match('/^#[0-9a-fA-F]{6}$/', $details['accent'] ?? '') ? $details['accent'] : null;
        $nativeStyles = [];
        if ($workspaceTheme ?? null) {
            $nativeStyles = ['--invite-bg' => $workspaceTheme['theme']['colors']['bg'], '--invite-panel' => $workspaceTheme['theme']['colors']['surface'], '--invite-color' => $workspaceTheme['theme']['colors']['text'], '--workspace-muted' => $workspaceTheme['theme']['colors']['textMuted'], '--workspace-accent' => $legacyAccent ?? $workspaceTheme['accent']];
        } elseif ($legacyAccent) {
            $nativeStyles['--invite-color'] = $legacyAccent;
        }
        if ($palette) {
            $nativeStyles = array_replace($nativeStyles, ['--invite-bg' => $palette['bg'], '--invite-panel' => $palette['surface'], '--invite-color' => $palette['text'], '--workspace-muted' => $palette['textMuted'], '--workspace-accent' => $palette['gold']]);
        }
        if ($appearance['fontFamily']) {
            $nativeStyles['--invite-heading'] = $appearance['fontFamily'];
        }
    @endphp
    @if($appearance['customColors'] ?? null)
        @push('metadata')<script src="{{ asset('assets/invitation-colors.js') }}?v={{ filemtime(public_path('assets/invitation-colors.js')) }}" defer></script>@endpush
        <script type="application/json" id="rimba-colors-config" nonce="{{ request()->attributes->get('csp_nonce') }}">{!! json_encode($appearance, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR) !!}</script>
    @endif
    @if(filled($details['loading_text'] ?? null))<div class="personal-loading" data-personal-loading hidden><span>{{ $details['loading_text'] }}</span></div>@endif
    <div class="invitation{{ ($importedTemplate ?? null) ? ' imported-template' : ' native-invitation' }}" data-design="{{ $theme->design }}" data-animation="{{ ($details['animation'] ?? true) ? 'true' : 'false' }}" data-font="{{ $details['font_style'] ?? 'classic' }}" data-palette="{{ $details['theme_palette'] ?? 'original' }}" style="{{ collect($nativeStyles)->map(fn ($value, $key) => $key.':'.$value)->implode(';') }}" @if($workspaceTheme ?? null) data-workspace-theme="{{ $workspaceTheme['key'] }}" @endif>
        @if($demo && ($adminPreview ?? false) && !($embeddedPreview ?? false))
            <nav class="demo-bar" aria-label="{{ __('Navigasi preview') }}">
                <a href="{{ $themeReturnUrl ?? route('admin.section', 'themes') }}">Kembali ke desain</a><span>{{ $theme->name }}</span><a href="{{ $themeEditorUrl ?? route('admin.themes.edit', $theme) }}">Edit Desain &#8594;</a>
            </nav>
        @endif
        @if($sectionEnabled('cover'))
        @if($importedTemplate ?? null)
            {{-- The importer validates this markup; the renderer escapes every customer value and never evaluates Blade. --}}
            {!! $importedTemplate['cover'] !!}
        @else
        <section data-section-id="cover" class="invitation-cover {{ $coverPhoto ? 'has-cover-photo' : '' }}" aria-labelledby="invitation-title">
            @if($workspaceTheme['ornament'] ?? null)<img class="workspace-ornament" src="{{ $workspaceTheme['ornament'] }}" alt="" aria-hidden="true" width="420" height="420">@endif
            <div class="invitation-cover-copy">
                <h1 id="invitation-title">{{ $details['bride'] }} <span>&amp;</span> {{ $details['groom'] }}</h1>
                <p class="invitation-cover-title">{{ $details['title'] ?? 'The Wedding of' }}</p>
                <p class="invitation-date">{{ filled($details['date'] ?? null) ? \Carbon\Carbon::parse($details['date'])->locale($details['language'] ?? 'id')->translatedFormat('d F Y') : $labels['date_tba'] }}</p>
                <p class="invitation-cover-venue">{{ $details['venue'] ?? $labels['venue_tba'] }}</p>
                @if(filled($details['date'] ?? null))<p class="invitation-countdown" data-countdown data-date="{{ $details['date'] }}T{{ $details['time'] ?? '09:00' }}:00+07:00" data-days="{{ $labels['days'] }}" data-today="{{ $labels['today'] }}"></p>@endif
                <div class="guest-address"><p>{{ $labels['salutation'] }}</p><strong>{{ $guest === 'Tamu Undangan' ? $labels['guest'] : $guest }}</strong></div>
                <a class="button" href="#invitation-content" data-open-invitation>{{ $labels['open'] }} <span aria-hidden="true">&darr;</span></a>
            </div>
            @if($coverPhoto)<figure class="invitation-cover-photo"><img src="{{ $coverPhoto }}" alt="{{ $demo ? 'Foto contoh desain undangan' : $details['bride'].' dan '.$details['groom'] }}" fetchpriority="high" width="800" height="1000"></figure>@endif
        </section>
        @endif
        @endif
        @if($sectionEnabled('cover') && ($importedTemplate ?? null) && filled($details['date'] ?? null))<p class="imported-countdown" data-countdown data-date="{{ $details['date'] }}T{{ $details['time'] ?? '09:00' }}:00+07:00" data-days="{{ $labels['days'] }}" data-today="{{ $labels['today'] }}"></p>@endif
        @if(!empty($audioUrl))<div class="invitation-audio"><audio controls loop preload="none" data-invitation-audio src="{{ $audioUrl }}">Browser Anda tidak mendukung audio.</audio></div>@endif
        <div id="invitation-content">@if($sectionEnabled('greeting'))<section data-section-id="greeting" class="invitation-section"><h2>{{ $sectionCopy['greeting']['heading'] }}</h2><p class="preserve-lines">{{ $sectionCopy['greeting']['text'] }}</p></section>@endif @if($sectionEnabled('couple'))<section data-section-id="couple" class="invitation-section"><h2>{{ $labels['couple_title'] }}</h2><p>{{ $details['introduction'] ?? $labels['introduction'] }}</p><div class="couple-names invitation-people">
            @foreach(['bride', 'groom'] as $person)
                @php($profileUrl = app(\App\Services\InstagramProfile::class)->url(array_key_exists($person.'_instagram', $details) ? $details[$person.'_instagram'] : ($details['instagram'] ?? null)))
                <article class="invitation-person">
                    @if($portraits[$person] ?? null)<img src="{{ $portraits[$person] }}" alt="Foto {{ $details[$person] }}" width="240" height="320" loading="lazy">@endif
                    <h3>{{ ($details[$person.'_full_name'] ?? null) ?: $details[$person] }}</h3>
                    @if(filled($details[$person.'_parents'] ?? null))<p class="preserve-lines">{{ $details[$person.'_parents'] }}</p>@endif
                    @if($profileUrl)<a class="invitation-profile-instagram" href="{{ $profileUrl }}" target="_blank" rel="noopener noreferrer">{{ '@'.app(\App\Services\InstagramProfile::class)->username($profileUrl) }}</a>@endif
                </article>
            @endforeach
        </div>@if(filled($details['couple_quote'] ?? null))<p class="preserve-lines">{{ $details['couple_quote'] }}</p>@endif</section>
        @endif
        @if($sectionEnabled('akad'))        <section data-section-id="akad" class="invitation-section event-section"><h2>{{ $labels['event_title'] }}</h2><p class="event-date">{{ filled($details['date'] ?? null) ? \Carbon\Carbon::parse($details['date'])->locale($details['language'] ?? 'id')->translatedFormat('l, d F Y') : $labels['date_tba'] }}</p><p>{{ $details['time'] ?? '09:00' }} {{ $labels['until_end'] }}</p><div class="event-venue">{{ $details['venue'] ?? $labels['venue_tba'] }}</div>@if(filled($details['map_url'] ?? null))<a class="button button-outline" href="{{ $details['map_url'] }}" target="_blank" rel="noopener noreferrer">{{ $labels['map'] }} ↗</a>@endif</section>@endif
        @if($sectionEnabled('resepsi') && filled($details['reception_venue'] ?? null))<section data-section-id="resepsi" class="invitation-section"><h2>{{ $labels['reception_title'] }}</h2><p>{{ $details['reception_time'] ?? '' }} WIB</p><p>{{ $details['reception_venue'] }}</p></section>@endif
        @if($sectionEnabled('akad') && isset($invitation) && $invitation->isPublic())<div class="centered"><a class="button button-outline" href="{{ route('invitations.calendar', $invitation->slug) }}">{{ $labels['calendar'] }}</a></div>@endif
        @if($sectionEnabled('dresscode') && filled($details['dresscode'] ?? null))<section data-section-id="dresscode" class="invitation-section"><h2>Dresscode</h2><p>{{ $details['dresscode'] }}</p></section>@endif
        @if($sectionEnabled('lovestory') && filled($details['story'] ?? null))<section data-section-id="lovestory" class="invitation-section"><h2>{{ $labels['story_title'] }}</h2><p class="preserve-lines">{{ $details['story'] }}</p></section>@endif
        @if($sectionEnabled('gallery') && !empty($photos ?? []))<section data-section-id="gallery" class="invitation-section"><h2>{{ $labels['moments_title'] }}</h2><div class="photo-grid">@foreach($photos as $photo)<img src="{{ $photo }}" alt="Foto kenangan {{ $loop->iteration }}" loading="lazy">@endforeach</div></section>@endif
@if($sectionEnabled('video') && !empty($videoUrl))
    <section data-section-id="video" class="invitation-section"><h2>{{ $labels['video_title'] }}</h2>
        @if($youtubeUrl = app(\App\Rules\YouTubeVideoUrl::class)->embedUrl($videoUrl))
            <iframe class="invitation-video" src="{{ $youtubeUrl }}" title="{{ $labels['video_title'] }}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" style="width:100%;aspect-ratio:16/9;min-height:200px;border:0"></iframe>
            <a href="{{ app(\App\Rules\YouTubeVideoUrl::class)->watchUrl($videoUrl) }}" target="_blank" rel="noopener">{{ ($details['language'] ?? 'id') === 'en' ? 'Watch on YouTube' : 'Tonton di YouTube' }}</a>
        @else
            <video controls preload="metadata" class="invitation-video" src="{{ $videoUrl }}"></video>
        @endif
    </section>
@endif
@if($rsvpClosed && app(\App\Services\InvitationSectionVisibility::class)->isEnabled($details, 'rsvp'))
    <section data-section-id="rsvp" class="invitation-section"><h2>{{ $labels['rsvp_title'] }}</h2><p role="status">{{ ($details['language'] ?? 'id') === 'en' ? 'Attendance confirmation is closed.' : 'Konfirmasi kehadiran sudah ditutup.' }}</p></section>
@endif
@if($sectionEnabled('gift') && filled($details['bank_number'] ?? null))<section data-section-id="gift" class="invitation-section"><h2>{{ $labels['gift_title'] }}</h2><p>{{ $details['bank_name'] ?? '' }}</p><p><strong>{{ $details['bank_number'] }}</strong></p><p>{{ $labels['account_holder'] }} {{ $details['bank_holder'] ?? '' }}</p></section>@endif
@if($sectionEnabled('turut') && filled($details['inviting'] ?? null))<section data-section-id="turut" class="invitation-section"><h2>{{ $labels['inviting'] }}</h2><p class="preserve-lines">{{ $details['inviting'] }}</p></section>@endif
@if($sectionEnabled('rundown') && filled($details['rundown'] ?? null))<section data-section-id="rundown" class="invitation-section"><h2>{{ $labels['rundown'] }}</h2><p class="preserve-lines">{{ $details['rundown'] }}</p></section>@endif
        @if($sectionEnabled('rsvp'))        <section data-section-id="rsvp" class="invitation-section"><h2>{{ $labels['rsvp_title'] }}</h2>@if($demo)<p>Konfirmasi kehadiran dan ucapan akan tersedia pada undangan pelanggan. Preview ini menggunakan data contoh.</p>@elseif(isset($invitation) && !($privatePreview ?? false))<form class="form-stack" method="POST" action="{{ route('rsvp.store', $invitation->slug) }}">@csrf<label>{{ $labels['name'] }}<input name="name" required maxlength="100" value="{{ old('name', $guest === 'Tamu Undangan' ? '' : $guest) }}"></label><label>{{ $labels['attendance'] }}<select name="attendance"><option value="yes">{{ $labels['yes'] }}</option><option value="no">{{ $labels['no'] }}</option><option value="maybe">{{ $labels['maybe'] }}</option></select></label><label>{{ $labels['guests'] }}<input type="number" name="guests" min="1" max="10" value="1" required></label><label>{{ $labels['wishes'] }}<textarea name="message" maxlength="1000" rows="3">{{ old('message') }}</textarea></label><button class="button" type="submit">{{ $labels['submit'] }}</button></form>@endif</section>@endif
        @if($sectionEnabled('closing'))        <section data-section-id="closing" class="invitation-section closing"><h2>{{ $sectionCopy['closing']['heading'] }}</h2><p>{{ $sectionCopy['closing']['text'] }}</p>@if($sectionCopy['closing']['source'])<p>{{ $sectionCopy['closing']['source'] }}</p>@endif<h2>{{ $details['bride'] }} & {{ $details['groom'] }}</h2><footer class="invitation-credit" aria-label="Rimba Digital"><span class="invitation-brand-logo" role="img" aria-label="Rimba Digital"></span></footer></section>@endif</div>
    </div>
</x-layout>
@endif
