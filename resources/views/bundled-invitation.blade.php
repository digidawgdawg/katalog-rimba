<!DOCTYPE html>
<html lang="id" class="h-full">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }} — Rimba</title>
    <x-invitation-fonts :theme="$key" />
    <link rel="stylesheet" href="{{ $stylesheetUrl ?? asset('assets/renderers/'.$bundlePath.'/renderer.css') }}?v={{ $version }}">
    <script defer data-invitation-media data-template="{{ $key }}" src="{{ asset('assets/invitation-media.js') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/invitation-media.js')) }}"></script>
    <script defer src="{{ $scriptUrl ?? asset('assets/renderers/'.$bundlePath.'/renderer.js') }}?v={{ $version }}"></script>
</head>
<body class="{{ $bodyClass }}">
    <div id="rimba-renderer-root"></div>
    <noscript>Aktifkan JavaScript untuk membuka undangan interaktif.</noscript>
</body>
</html>
