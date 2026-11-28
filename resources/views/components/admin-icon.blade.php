@props(['name' => 'arrow-right'])
<svg {{ $attributes->class(['admin-icon']) }} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    @switch($name)
        @case('overview') <rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="11" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="18" width="7" height="3" rx="1"/> @break
        @case('orders') <path d="M6 3h12l2 5v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8l2-5Zm-2 5h16M9 12a3 3 0 0 0 6 0"/> @break
        @case('customers') <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/> @break
        @case('reviews') <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/> @break
        @case('themes') <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12m-3-15h.01M9 6h.01"/> @break
        @case('plans') <path d="M20 13 13 20a2 2 0 0 1-2.8 0L3 12.8V3h9.8L20 10.2a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r=".5"/> @break
        @case('music') <path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="18" cy="16" rx="3" ry="3"/> @break
        @case('content') <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z"/> @break
        @case('auth-pages') <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m21 15-6-6L3 21"/> @break
        @case('payments') <path d="m3 9 9-6 9 6H3Zm0 12h18M5 12v6m7-6v6m7-6v6"/> @break
        @case('contacts') <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/> @break
        @case('logout') <path d="M9 21H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5m7 14 5-5-5-5m5 5H9"/> @break
        @case('search') <circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/> @break
        @case('external') <path d="M15 3h6v6m0-6L10 14m-1-11H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-5"/> @break
        @default <path d="M4 12h16m-6-6 6 6-6 6"/>
    @endswitch
</svg>
