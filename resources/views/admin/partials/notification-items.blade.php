@forelse($items as $item)
    <li class="admin-inbox-item" data-notification-id="{{ $item['id'] }}" data-unread="{{ $item['read_at'] ? 'false' : 'true' }}" data-priority="{{ $item['priority'] ?? 'info' }}" @if($item['follow_up'] ?? null) data-follow-up="{{ $item['follow_up'] }}" @endif>
        <form method="POST" action="{{ $item['open_url'] }}">
            @csrf
            <button type="submit">
                <span class="admin-inbox-item-heading"><strong>{{ $item['title'] }}</strong>@if($item['label'])<span class="admin-inbox-label">{{ $item['label'] }}</span>@endif</span>
                <span>{{ $item['description'] }}</span>
                @if($item['follow_up'] ?? null)
                    <span class="admin-inbox-action">{{ $item['follow_up'] === 'pending' ? 'Perlu tindakan: '.$item['action'] : 'Sudah ditindaklanjuti' }}</span>
                @endif
                <small class="admin-meta"><time datetime="{{ $item['created_at'] }}">{{ \Illuminate\Support\Carbon::parse($item['created_at'])->timezone(config('app.timezone'))->format('d/m/Y H:i') }}</time><span>{{ $item['read_at'] ? 'Sudah dibaca' : 'Belum dibaca' }}</span></small>
            </button>
        </form>
    </li>
@empty
    <li class="admin-inbox-empty">Belum ada notifikasi. Pesanan, pembayaran, dan aktivitas pelanggan akan muncul di sini.</li>
@endforelse
