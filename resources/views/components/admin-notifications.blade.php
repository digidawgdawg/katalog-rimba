@php($inbox = app(\App\Services\AdminOrderInbox::class)->summary(auth('admin')->user()))
<details class="admin-inbox" data-admin-inbox data-feed-url="{{ route('admin.notifications.feed', absolute: false) }}">
    <summary aria-label="Notifikasi{{ $inbox['unread_count'] ? ', '.$inbox['unread_count'].' belum dibaca' : '' }}{{ $inbox['action_count'] ? ', '.$inbox['action_count'].' perlu tindakan' : '' }}" data-inbox-toggle>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
        <span class="admin-inbox-count" data-inbox-count @if(!$inbox['unread_count']) hidden @endif>{{ $inbox['unread_count'] > 99 ? '99+' : $inbox['unread_count'] }}</span>
        <span class="admin-inbox-action-dot" data-inbox-action-dot @if(!$inbox['action_count']) hidden @endif></span>
    </summary>
    <div class="admin-inbox-panel">
        <div class="admin-inbox-heading"><h2>Notifikasi</h2><a href="{{ route('admin.notifications.index') }}">Lihat riwayat</a></div>
        <p class="admin-inbox-status" data-inbox-status role="status">Pesanan, pembayaran, dan aktivitas pelanggan terbaru.</p>
        <section class="admin-inbox-follow-ups" aria-labelledby="admin-inbox-follow-ups-title">
            <h3 id="admin-inbox-follow-ups-title">Perlu tindak lanjut</h3>
            <div data-inbox-follow-ups>@include('admin.partials.notification-follow-ups', ['followUps' => $inbox['follow_ups']])</div>
        </section>
        <a class="admin-inbox-login" href="{{ route('admin.login') }}" data-inbox-login hidden>Masuk kembali</a>
        <ul class="admin-inbox-list" data-inbox-list>@include('admin.partials.notification-items', ['items' => $inbox['items']])</ul>
    </div>
</details>
<div class="admin-order-toast" data-admin-order-toast role="status" aria-atomic="true" hidden></div>
