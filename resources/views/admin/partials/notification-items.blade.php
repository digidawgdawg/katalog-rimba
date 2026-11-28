@forelse($items as $item)
    <li class="admin-inbox-item" data-notification-id="{{ $item['id'] }}" data-unread="{{ $item['read_at'] ? 'false' : 'true' }}">
        <form method="POST" action="{{ $item['open_url'] }}">
            @csrf
            <button type="submit">
                <span class="admin-inbox-item-heading"><strong>{{ $item['title'] }}</strong>@if($item['label'])<span class="admin-inbox-label">{{ $item['label'] }}</span>@endif</span>
                <span>{{ $item['description'] }}</span>
                <small><time datetime="{{ $item['created_at'] }}">{{ \Illuminate\Support\Carbon::parse($item['created_at'])->timezone(config('app.timezone'))->format('d/m/Y H:i') }}</time> · {{ $item['read_at'] ? 'Sudah dibaca' : 'Belum dibaca' }}</small>
            </button>
        </form>
    </li>
@empty
    <li class="admin-inbox-empty">Belum ada notifikasi. Pesanan, pembayaran, dan aktivitas pelanggan akan muncul di sini.</li>
@endforelse
