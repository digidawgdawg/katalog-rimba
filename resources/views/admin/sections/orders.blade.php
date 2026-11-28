<section id="orders" class="admin-section">
    <nav class="admin-order-presets" aria-label="Filter cepat pesanan">
        <a href="{{ route('admin.section', ['section' => 'orders', 'q' => $filters['q']]) }}" @if(!$filters['payment'] && !$filters['publication']) aria-current="page" @endif>Semua</a>
        <a href="{{ route('admin.section', ['section' => 'orders', 'q' => $filters['q'], 'payment' => 'awaiting_confirmation']) }}" @if($filters['payment'] === 'awaiting_confirmation' && !$filters['publication']) aria-current="page" @endif>Periksa pembayaran</a>
        <a href="{{ route('admin.section', ['section' => 'orders', 'q' => $filters['q'], 'publication' => 'published']) }}" @if($filters['publication'] === 'published' && !$filters['payment']) aria-current="page" @endif>Terbit</a>
        <a href="{{ route('admin.section', ['section' => 'orders', 'q' => $filters['q'], 'publication' => 'draft']) }}" @if($filters['publication'] === 'draft' && !$filters['payment']) aria-current="page" @endif>Draf</a>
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
