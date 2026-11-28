@props(['code', 'heading', 'message', 'art'])
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}" data-text-morph-site>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>{{ $code }} — {{ $heading }} — Rimba</title>
    <link rel="icon" href="{{ asset('assets/rimba-favicon.png') }}">
    <link rel="stylesheet" href="{{ asset('assets/site-states.css') }}?v={{ filemtime(public_path('assets/site-states.css')) }}">
    <script src="{{ asset('assets/site-states.js') }}?v={{ filemtime(public_path('assets/site-states.js')) }}"></script>
    <link rel="stylesheet" href="{{ asset('assets/text-morph.css') }}?v={{ filemtime(public_path('assets/text-morph.css')) }}">
    <script src="{{ asset('assets/text-morph.js') }}?v={{ filemtime(public_path('assets/text-morph.js')) }}" async></script>
</head>
<body class="rimba-error-page" data-error-code="{{ $code }}">
    <a class="rimba-error-skip" href="#main">{{ __('Lewati ke isi halaman') }}</a>
    <header class="rimba-error-header"><a href="/" aria-label="{{ __('Rimba beranda') }}"><span class="rimba-state-wordmark" role="img" aria-label="Rimba"></span></a><a href="{{ route('catalog') }}">{{ __('Jelajahi katalog') }}</a></header>
    <main id="main" class="rimba-error-scene">
        <div class="rimba-error-art" aria-hidden="true"><span class="rimba-error-code">{{ $code }}</span><img src="{{ asset('assets/states/state-'.$art.'.webp') }}" alt="" width="600" height="600"><svg viewBox="0 0 400 38" fill="none"><path d="M2 27C74 27 69 6 152 6s83 24 146 24 64-17 100-17" pathLength="1"/></svg></div>
        <div class="rimba-error-copy"><h1>{{ __($heading) }}</h1><p>{{ __($message) }}</p>{{ $slot }}</div>
    </main>
    <footer class="rimba-error-footer"><span>your journey</span><span>© {{ date('Y') }} Rimba</span></footer>
</body>
</html>
