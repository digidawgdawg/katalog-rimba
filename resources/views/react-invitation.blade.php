@php($assetVersions = app(\App\Services\InvitationAssetVersion::class))
<x-layout :title="$demo && !($embeddedPreview ?? false) ? __('Preview :name', ['name' => $theme->name]) : $reactRenderer['config']['couple']['bride']['name'].' & '.$reactRenderer['config']['couple']['groom']['name']" :bare="true" :text-morph="false" :language="$details['language'] ?? 'id'">
    @push('metadata')
        <x-invitation-fonts :theme="$reactRenderer['config']['templateId'] ?? null" />
        @if(($reactRenderer['config']['templateId'] ?? '') === 'pavilion-romance')
            <link rel="stylesheet" href="{{ asset('assets/renderers/pavilion-romance/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/pavilion-romance/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'nusa-pranaya')
            <link rel="stylesheet" href="{{ asset('assets/renderers/nusa-pranaya/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/nusa-pranaya/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'sagara-pasundan')
            <link rel="stylesheet" href="{{ asset('assets/renderers/sagara-pasundan/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/sagara-pasundan/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'laras-pradipta')
            <link rel="stylesheet" href="{{ asset('assets/renderers/laras-pradipta/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/laras-pradipta/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'joglo-sogan')
            <link rel="stylesheet" href="{{ asset('assets/renderers/joglo-sogan/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/joglo-sogan/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'arum-velours')
            <link rel="stylesheet" href="{{ asset('assets/renderers/arum-velours/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/arum-velours/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'serambi-kencana')
            <link rel="stylesheet" href="{{ asset('assets/serambi-kencana.css') }}?v={{ $assetVersions->file(public_path('assets/serambi-kencana.css')) }}">
        @endif
        <meta name="csrf-token" content="{{ csrf_token() }}">
        @if(($reactRenderer['config']['templateId'] ?? '') === 'emerald-bloom-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/emerald-bloom-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/emerald-bloom-scroll/opening.css')) }}">
        @endif
        <link rel="stylesheet" href="{{ asset('assets/react-invitation.css') }}?v={{ $assetVersions->file(public_path('assets/react-invitation.css')) }}">
        @if(($reactRenderer['config']['templateId'] ?? '') === 'cherie-rouge-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/cherie-rouge-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/cherie-rouge-scroll/opening.css')) }}">
            <script src="{{ asset('assets/renderers/cherie-rouge-scroll/opening.js') }}?v={{ $assetVersions->file(public_path('assets/renderers/cherie-rouge-scroll/opening.js')) }}" defer></script>
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'roseraie-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/roseraie-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/roseraie-scroll/opening.css')) }}">
        @endif
        <link rel="stylesheet" href="{{ asset('assets/invitation-desktop.css') }}?v={{ $assetVersions->file(public_path('assets/invitation-desktop.css')) }}">
        <link rel="stylesheet" href="{{ asset('assets/invitation-motion.css') }}?v={{ $assetVersions->file(public_path('assets/invitation-motion.css')) }}">
        @if(($reactRenderer['config']['templateId'] ?? '') === 'jardin-reverie-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/jardin-reverie-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/jardin-reverie-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'bleuet-jardin-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/bleuet-jardin-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/bleuet-jardin-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'pinto-seulanga-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/pinto-seulanga-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/pinto-seulanga-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'clair-obscur-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/clair-obscur-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/clair-obscur-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'perle-azure-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/perle-azure-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/perle-azure-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'maison-monochrome-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/maison-monochrome-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/maison-monochrome-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'villa-serene-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/villa-serene-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/villa-serene-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'timeless-romance')
            <link rel="stylesheet" href="{{ asset('assets/renderers/timeless-romance/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/timeless-romance/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'flower-garden')
            <link rel="stylesheet" href="{{ asset('assets/renderers/flower-garden/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/flower-garden/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'conte-fleuri-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/conte-fleuri-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/conte-fleuri-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'orangerie-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/orangerie-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/orangerie-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'salvia-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/salvia-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/salvia-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'paon-bordeaux-scroll')
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Marcellus&amp;family=Playfair+Display:ital,wght@0,400;0,600;1,400&amp;display=swap">
            <link rel="stylesheet" href="{{ asset('assets/renderers/paon-bordeaux-scroll/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/paon-bordeaux-scroll/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'elan-noir')
            <link rel="stylesheet" href="{{ asset('assets/renderers/elan-noir/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/elan-noir/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'jardin-soleil')
            <link rel="stylesheet" href="{{ asset('assets/renderers/jardin-soleil/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/jardin-soleil/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'fleur-de-givre')
            <link rel="stylesheet" href="{{ asset('assets/renderers/fleur-de-givre/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/fleur-de-givre/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'violette-lettre')
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Great+Vibes&amp;display=swap" media="print" onload="this.media='all'">
            <link rel="stylesheet" href="{{ asset('assets/renderers/violette-lettre/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/violette-lettre/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'celeste-amour')
            <link rel="stylesheet" href="{{ asset('assets/renderers/celeste-amour/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/celeste-amour/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'sienna-tapestry')
            <link rel="stylesheet" href="{{ asset('assets/renderers/sienna-tapestry/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/sienna-tapestry/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'dayak')
            <link rel="stylesheet" href="{{ asset('assets/dayak-invitation.css') }}?v={{ $assetVersions->file(public_path('assets/dayak-invitation.css')) }}">
        @endif
        @if($reactRenderer['coverMode'] === 'adat')
            <link rel="stylesheet" href="{{ asset('assets/adat-opening.css') }}?v={{ $assetVersions->file(public_path('assets/adat-opening.css')) }}">
        @endif
        <link rel="stylesheet" href="{{ asset('assets/invitation-preview-phone.css') }}?v={{ $assetVersions->file(public_path('assets/invitation-preview-phone.css')) }}">
        @if(($reactRenderer['config']['templateId'] ?? '') === 'bleuet-jardin-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/bleuet-jardin-scroll/opening-refresh.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/bleuet-jardin-scroll/opening-refresh.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'serambi-kencana')
            <link rel="stylesheet" href="{{ asset('assets/renderers/serambi-kencana/opening-refresh.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/serambi-kencana/opening-refresh.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'swan-reverie-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/swan-reverie-scroll/opening-refresh.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/swan-reverie-scroll/opening-refresh.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'soft-bloom')
            <link rel="stylesheet" href="{{ asset('assets/renderers/soft-bloom/opening-refresh.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/soft-bloom/opening-refresh.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'lentera-xi-scroll')
            <link rel="stylesheet" href="{{ asset('assets/renderers/lentera-xi-scroll/opening-refresh.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/lentera-xi-scroll/opening-refresh.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'eternal-harmony')
            <link rel="stylesheet" href="{{ asset('assets/renderers/eternal-harmony/opening.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/eternal-harmony/opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'warm-narrative')
            <link rel="stylesheet" href="{{ asset('assets/renderers/warm-narrative/warm-refresh.css') }}?v={{ $assetVersions->file(public_path('assets/renderers/warm-narrative/warm-refresh.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'aurea-vow-scroll')
            <link rel="stylesheet" href="{{ asset('assets/aurea-opening.css') }}?v={{ $assetVersions->file(public_path('assets/aurea-opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'forma-vow-scroll')
            <link rel="stylesheet" href="{{ asset('assets/forma-opening.css') }}?v={{ $assetVersions->file(public_path('assets/forma-opening.css')) }}">
        @endif
        @if(($reactRenderer['config']['templateId'] ?? '') === 'vellum-vow-scroll')
            <link rel="stylesheet" href="{{ asset('assets/vellum-opening.css') }}?v={{ $assetVersions->file(public_path('assets/vellum-opening.css')) }}">
            <script src="{{ asset('assets/vellum-opening.js') }}?v={{ $assetVersions->file(public_path('assets/vellum-opening.js')) }}" defer></script>
        @endif
        <script src="{{ asset('assets/invitation-motion-policy.js') }}?v={{ $assetVersions->file(public_path('assets/invitation-motion-policy.js')) }}" defer></script>
        <script src="{{ asset('assets/invitation-colors.js') }}?v={{ $assetVersions->file(public_path('assets/invitation-colors.js')) }}" defer></script>
        <script src="{{ asset('assets/react-invitation.js') }}?v={{ $assetVersions->file(public_path('assets/react-invitation.js')) }}" defer></script>
    @endpush
    @if($reactRenderer['config']['rsvp']['closed'] ?? false)
        <p class="form-help" role="status">{{ ($details['language'] ?? 'id') === 'en' ? 'Attendance confirmation is closed.' : 'Konfirmasi kehadiran sudah ditutup.' }}</p>
    @endif
    <section class="react-invitation" data-react-invitation data-cover-mode="{{ $reactRenderer['coverMode'] }}" data-workspace-theme="{{ $theme->template_package['theme_id'] }}">
        @if($demo && ($adminPreview ?? false) && !($embeddedPreview ?? false))
            <nav class="react-invitation-nav" aria-label="Navigasi preview">
                <a href="{{ $themeReturnUrl ?? route('admin.section', 'themes') }}">Kembali ke desain</a>
                <span>{{ $theme->name }} · Preview Warisan</span>
                <a href="{{ $themeEditorUrl ?? route('admin.themes.edit', $theme) }}">Edit desain</a>
            </nav>
        @endif
        @php($showOpening = ($reactRenderer['showOpening'] ?? $reactRenderer['mode'] !== 'private') && ($reactRenderer['config']['sections']['enabled']['cover'] ?? true))
        <div @class(['react-invitation-stage', 'invitation-phone-stage' => $demo && !($embeddedPreview ?? false)])>
            <x-invitation-preview-phone :enabled="$demo && !($embeddedPreview ?? false)" :showroom="($adminPreview ?? false) ? null : ($showroom ?? null)" :theme="$theme" :guest="$guest ?? ''" :palette="($reactRenderer['style']['palette'] ?? null) ?: ($reactRenderer['config']['theme']['colors'] ?? [])">
            <x-invitation-desktop-layout :settings="$reactRenderer" :guest="$guest ?? ''" :opened="!$showOpening">
                <iframe data-react-frame @if($showOpening) inert aria-hidden="true" @endif src="{{ $reactRenderer['url'] }}" title="Undangan {{ $theme->name }}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
            </x-invitation-desktop-layout>
            @if($showOpening)<x-invitation-opening :settings="$reactRenderer" />@endif
            <x-invitation-loading :message="$reactRenderer['loadingText'] ?? null" :english="($reactRenderer['config']['locale'] ?? 'id') === 'en'" :motion="($reactRenderer['style']['animation'] ?? true) !== false" />
            </x-invitation-preview-phone>
        </div>
        <script type="application/json" id="rimba-renderer-config" nonce="{{ request()->attributes->get('csp_nonce') }}">{!! json_encode($reactRenderer, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR) !!}</script>
    </section>
</x-layout>
