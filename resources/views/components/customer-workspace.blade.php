@props(['title' => 'Dashboard'])
<x-layout :title="$title" :bare="true" :text-morph="false">
    @push('metadata')<link rel="stylesheet" href="{{ asset('assets/customer-workspace.css') }}?v={{ filemtime(public_path('assets/customer-workspace.css')) }}"><script defer src="{{ asset('assets/invitation-share.js') }}?v={{ filemtime(public_path('assets/invitation-share.js')) }}"></script>@endpush
    <div class="customer-workspace">
        <header class="customer-workspace-header" role="banner">
            <div class="container">
                <a class="brand" href="{{ route('dashboard') }}" aria-label="{{ __('Rimba dashboard') }}"><img src="{{ asset('assets/rimba-wordmark.webp') }}" alt="Rimba" width="112" height="56"></a>
                <nav aria-label="{{ __('Akun') }}">
                    <a href="{{ route('dashboard') }}" @if(request()->routeIs('dashboard')) aria-current="page" @endif>Dashboard</a>
                    <a href="{{ route('ordering-guide') }}">{{ __('Panduan') }}</a>
                    <form method="POST" action="{{ route('logout') }}">@csrf<button type="submit">{{ __('Keluar') }}</button></form>
                </nav>
            </div>
        </header>
        <div class="container customer-canvas">{{ $slot }}</div>
    </div>
</x-layout>
