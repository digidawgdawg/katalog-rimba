@if($followUps === [])
    <p class="admin-inbox-follow-up-clear">Tidak ada antrean yang menunggu tindakan.</p>
@else
    <ul>
        @foreach($followUps as $queue)
            <li><a href="{{ $queue['url'] }}" data-follow-up="{{ $queue['key'] }}"><span><strong>{{ $queue['label'] }}</strong><small>{{ $queue['description'] }}</small></span><span class="admin-inbox-follow-up-count">{{ $queue['count'] > 99 ? '99+' : $queue['count'] }}</span></a></li>
        @endforeach
    </ul>
@endif
