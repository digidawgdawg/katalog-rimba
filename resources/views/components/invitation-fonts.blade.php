@props(['theme'])

@if(in_array($theme, ['emerald-bloom-scroll', 'bleu-vow-scroll', 'aurea-vow-scroll', 'vellum-vow-scroll', 'jardin-soleil', 'fleur-de-givre', 'eternal-harmony', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'salvia-scroll'], true))
    <link rel="stylesheet" href="{{ asset('assets/fonts/invitation-fonts.css') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/fonts/invitation-fonts.css')) }}">
@endif
