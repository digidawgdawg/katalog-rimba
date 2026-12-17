@php
    $desktopAppearance = $appearance ?? app(\App\Services\InvitationAppearance::class)->forDetails($details);
    $desktopPalette = $desktopAppearance['palette'] ?: ($workspaceTheme['theme']['colors'] ?? []);
@endphp
<x-layout :title="$demo && !($embeddedPreview ?? false) ? __('Preview :name', ['name' => $theme->name]) : ($details['bride'] ?? '').' & '.($details['groom'] ?? '')" :bare="true" :text-morph="false" :language="$details['language'] ?? 'id'">
    @push('metadata')
        <link rel="stylesheet" href="{{ asset('assets/react-invitation.css') }}">
        <link rel="stylesheet" href="{{ asset('assets/invitation-desktop.css') }}">
        <link rel="stylesheet" href="{{ asset('assets/invitation-preview-phone.css') }}?v={{ filemtime(public_path('assets/invitation-preview-phone.css')) }}">
    @endpush
    <section class="react-invitation invitation-native-page">
        @if($demo && ($adminPreview ?? false) && !($embeddedPreview ?? false))
            <nav class="react-invitation-nav" aria-label="{{ __('Navigasi preview') }}">
                <a href="{{ $themeReturnUrl ?? route('admin.section', 'themes') }}">Kembali ke desain</a>
                <span>{{ $theme->name }}</span>
                <a href="{{ $themeEditorUrl ?? route('admin.themes.edit', $theme) }}">Edit Desain</a>
            </nav>
        @endif
        <div @class(['react-invitation-stage', 'invitation-phone-stage' => $demo && !($embeddedPreview ?? false)])>
            <x-invitation-preview-phone :enabled="$demo && !($embeddedPreview ?? false)" :showroom="($adminPreview ?? false) ? null : ($showroom ?? null)" :theme="$theme" :guest="$guest ?? ''" :palette="$desktopPalette">
            <x-invitation-desktop-layout :details="$details" :guest="$guest ?? ''" :palette="$desktopPalette" :font-family="$desktopAppearance['fontFamily']">
                <iframe data-native-reader src="{{ request()->fullUrlWithQuery(['_rimba_reader' => '1']) }}" title="Undangan {{ $theme->name }}" allow="autoplay" referrerpolicy="strict-origin"></iframe>
            </x-invitation-desktop-layout>
            </x-invitation-preview-phone>
        </div>
    </section>
</x-layout>
