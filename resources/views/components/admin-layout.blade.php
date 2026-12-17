@props(['title' => 'Admin Rimba', 'guest' => false, 'themeLibrary' => false, 'inlineNotifications' => false, 'themeReturnUrl' => null])
<x-layout :title="$title" :bare="true" :inline-notifications="$guest || $inlineNotifications">
    @if($themeLibrary) @push('metadata')<link rel="stylesheet" href="{{ asset('assets/admin-themes.css') }}?v={{ filemtime(public_path('assets/admin-themes.css')) }}">@endpush @endif
    @unless($guest) @push('metadata')<link rel="stylesheet" href="{{ asset('assets/admin-workspace.css') }}?v={{ filemtime(public_path('assets/admin-workspace.css')) }}"><link rel="stylesheet" href="{{ asset('assets/admin-notifications.css') }}?v={{ filemtime(public_path('assets/admin-notifications.css')) }}"><script src="{{ asset('assets/admin-workspace.js') }}?v={{ filemtime(public_path('assets/admin-workspace.js')) }}" defer></script><script type="module" src="{{ asset('assets/admin-notifications.js') }}?v={{ filemtime(public_path('assets/admin-notifications.js')) }}"></script>@endpush @endunless
    @if($guest)
        {{ $slot }}
    @else
        <div @class(['admin-shell', 'theme-library-shell' => $themeLibrary]) data-admin-shell data-text-morph-ignore>
            <aside class="admin-sidebar">
                <div class="admin-sidebar-header">
                    <a class="brand" href="{{ route('admin.index') }}" aria-label="Rimba Admin"><img src="{{ asset('assets/rimba-wordmark.webp') }}" alt="Rimba" width="150" height="72"></a>
                    <span class="admin-workspace-label">Admin</span>
                    <button class="admin-menu-toggle" type="button" data-admin-menu-toggle aria-controls="admin-navigation" aria-expanded="true" hidden>Menu admin <span aria-hidden="true">−</span></button>
                </div>
                <div id="admin-navigation" class="admin-navigation" data-admin-navigation>
                    <nav aria-label="Navigasi admin">
                        @php($navFollowUps = app(\App\Services\AdminOrderInbox::class)->followUps())
                        <div class="admin-nav-group"><p>Operasional</p>
                            <a href="{{ route('admin.index') }}" @if(request()->routeIs('admin.index')) aria-current="page" @endif><x-admin-icon name="overview"/><span>Ringkasan</span></a>
                            @foreach(['orders' => ['Pesanan', 'payments'], 'customers' => ['Pelanggan', null], 'reviews' => ['Ulasan', 'reviews']] as $key => [$label, $queue])<a href="{{ route('admin.section', $key) }}" @if(request()->route('section') === $key) aria-current="page" @endif><x-admin-icon :name="$key"/><span>{{ $label }}</span>@if($queue)<span class="admin-nav-count" data-nav-follow-up="{{ $queue }}" @unless($navFollowUps[$queue]['count']) hidden @endunless><span class="visually-hidden">, </span><span data-nav-follow-up-count>{{ number_format($navFollowUps[$queue]['count'], 0, ',', '.') }}</span><span class="visually-hidden"> menunggu</span></span>@endif</a>@endforeach
                        </div>
                        <div class="admin-nav-group"><p>Katalog</p>
                            @foreach(['themes' => 'Desain undangan', 'plans' => 'Paket & harga', 'music' => 'Musik'] as $key => $label)<a href="{{ $key === 'themes' && $themeReturnUrl ? $themeReturnUrl : route('admin.section', $key) }}" @if(request()->route('section') === $key || ($key === 'themes' && request()->routeIs('admin.themes.*'))) aria-current="page" @endif><x-admin-icon :name="$key"/><span>{{ $label }}</span></a>@endforeach
                        </div>
                        <div class="admin-nav-group"><p>Pengaturan</p>
                            @foreach(['content' => 'Beranda', 'auth-pages' => 'Login & daftar', 'payments' => 'Rekening transfer', 'contacts' => 'Kontak & sosial'] as $key => $label)<a href="{{ route('admin.section', $key) }}" @if(request()->route('section') === $key) aria-current="page" @endif><x-admin-icon :name="$key"/><span>{{ $label }}</span></a>@endforeach
                        </div>
                    </nav>
                    <div class="admin-sidebar-bottom">
                        <div class="admin-account"><span class="admin-account-avatar" aria-hidden="true">{{ mb_strtoupper(mb_substr(auth('admin')->user()->name, 0, 1)) }}</span><div><strong>{{ auth('admin')->user()->name }}</strong><small>Administrator</small></div></div>
                        <form method="POST" action="{{ route('admin.logout') }}">@csrf<button type="submit"><x-admin-icon name="logout"/>Keluar Admin</button></form>
                    </div>
                </div>
            </aside>
            <div class="admin-main" data-admin-feed-section="{{ request()->routeIs('admin.index') ? 'overview' : (request()->route('section') === 'orders' ? 'orders' : '') }}">
                <div class="admin-topbar">
                    <span class="admin-topbar-context"><strong>{{ \Illuminate\Support\Str::before($title, ' ·') }}</strong></span>
                    <form class="admin-global-search" action="{{ route('admin.section', 'orders') }}" method="GET" role="search" aria-label="Pencarian pesanan">
                        <label class="visually-hidden" for="admin-global-query">Cari nama, email, atau nomor pesanan</label><x-admin-icon name="search"/><input id="admin-global-query" name="q" type="search" maxlength="100" placeholder="Cari pesanan atau pelanggan…" value="{{ request()->route('section') === 'orders' ? request('q') : '' }}"><button type="submit" aria-label="Cari pesanan"><x-admin-icon/></button>
                    </form>
                    <div class="admin-topbar-actions"><x-admin-notifications /><a href="{{ route('home') }}" target="_blank" rel="noopener">Lihat website <x-admin-icon name="external"/></a></div>
                </div>
                <div class="admin-workspace">{{ $slot }}</div>
            </div>
        </div>
    @endif
</x-layout>
