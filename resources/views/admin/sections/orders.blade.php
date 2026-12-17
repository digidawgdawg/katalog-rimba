<section id="orders" class="admin-section">
    @php($presetCounts ??= [])
    <nav class="admin-order-presets" aria-label="Filter cepat pesanan">
        @foreach([
            'all' => ['Semua', [], !$filters['payment'] && !$filters['publication']],
            'awaiting_confirmation' => ['Periksa pembayaran', ['payment' => 'awaiting_confirmation'], $filters['payment'] === 'awaiting_confirmation' && !$filters['publication']],
            'published' => ['Terbit', ['publication' => 'published'], $filters['publication'] === 'published' && !$filters['payment']],
            'draft' => ['Draf', ['publication' => 'draft'], $filters['publication'] === 'draft' && !$filters['payment']],
        ] as $preset => [$label, $query, $current])
            <a href="{{ route('admin.section', ['section' => 'orders', 'q' => $filters['q'], ...$query]) }}" @if($current) aria-current="page" @endif data-preset="{{ $preset }}">{{ $label }}@isset($presetCounts[$preset])<span class="admin-preset-count" @if($preset === 'awaiting_confirmation' && $presetCounts[$preset] > 0) data-pending="true" @endif><span class="visually-hidden">, </span>{{ number_format($presetCounts[$preset], 0, ',', '.') }}@if($preset === 'awaiting_confirmation')<span class="visually-hidden"> menunggu</span>@endif</span>@endisset</a>
        @endforeach
    </nav>
    <form method="GET" action="{{ route('admin.section', 'orders') }}" class="admin-search admin-order-search">
        <label for="order-search">Cari pesanan<input id="order-search" type="search" name="q" value="{{ $filters['q'] }}" placeholder="Nama, email, kode pesanan, atau tautan" maxlength="100"></label>
        <button class="button" type="submit">Cari</button>
        <details class="admin-advanced-filters"><summary>Filter status{{ $filters['publication'] || $filters['payment'] ? ' (aktif)' : '' }}</summary><div>
        <label for="publication-filter">Status undangan<select id="publication-filter" name="publication">
            @foreach(['' => 'Semua undangan', 'draft' => 'Belum diterbitkan', 'published' => 'Sudah diterbitkan', 'none' => 'Belum dibuat'] as $value => $label)<option value="{{ $value }}" @selected($filters['publication'] === $value)>{{ $label }}</option>@endforeach
        </select></label>
        <label for="payment-filter">Status pembayaran<select id="payment-filter" name="payment">
            <option value="">Semua pembayaran</option>
            @foreach(config('rimba.admin_order_labels') as $value => $label)<option value="{{ $value }}" @selected($filters['payment'] === $value)>{{ $label }}</option>@endforeach
        </select></label>
        </div></details>
        @if($filters['q'] !== '' || $filters['publication'] !== '' || $filters['payment'] !== '')<a class="text-link" href="{{ route('admin.section', 'orders') }}">Hapus filter</a>@endif
    </form>
    @include('admin.partials.orders-live')
</section>
