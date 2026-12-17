<section id="overview" class="admin-section" data-admin-live="overview">
    <section class="admin-attention" data-admin-attention data-has-attention="{{ array_sum($attention) > 0 ? 'true' : 'false' }}" aria-labelledby="admin-attention-title">
        <div class="admin-list-heading"><div><h2 id="admin-attention-title">Perlu ditangani</h2>@if(!array_sum($attention))<p>Tidak ada antrean yang perlu diperiksa.</p>@endif</div></div>
        <ul class="admin-attention-list">
            @foreach([
                ...app(\App\Services\AdminOrderInbox::class)->followUps(),
                'customers' => ['label' => 'Email pelanggan belum terverifikasi', 'description' => 'Lihat akun yang belum menyelesaikan verifikasi.', 'url' => route('admin.section', ['section' => 'customers', 'verification' => 'pending'])],
            ] as $key => $task)
                <li data-pending="{{ $attention[$key] ? 'true' : 'false' }}"><a href="{{ $task['url'] }}">
                    <span class="admin-attention-count" data-pending="{{ $attention[$key] ? 'true' : 'false' }}">{{ number_format($attention[$key], 0, ',', '.') }}</span>
                    <span class="admin-attention-task"><strong>{{ $task['label'] }}</strong><small>{{ $task['description'] }}</small></span>
                    <x-admin-icon/>
                </a></li>
            @endforeach
        </ul>
    </section>
    <div class="admin-overview-grid">
        <section class="admin-recent-panel" aria-labelledby="admin-recent-title">
            <div class="admin-list-heading"><h2 id="admin-recent-title">Pesanan terbaru</h2><a class="text-link" href="{{ route('admin.section', 'orders') }}">Lihat semua <x-admin-icon/></a></div>
            <ul class="admin-recent-orders">
                @forelse($recentOrders as $order)
                    <li><a href="{{ route('admin.section', ['section' => 'orders', 'q' => $order->reference]) }}">
                        <span class="admin-customer-avatar" aria-hidden="true">{{ mb_strtoupper(mb_substr($order->user->name, 0, 1)) }}</span>
                        <span class="admin-recent-identity"><strong>{{ $order->user->name }}</strong><small class="admin-meta"><span>{{ $order->plan_snapshot['name'] }}</span><span>{{ $order->created_at->format('d/m/Y') }}</span></small></span>
                        <span class="admin-status-group">@if($order->is_demo)<span class="admin-status" data-status="demo">Simulasi</span>@endif<span class="admin-status" data-status="{{ $order->status }}">{{ !config('rimba.payments_enabled') && in_array($order->status, ['pending', 'preview']) ? 'Akses langsung' : config('rimba.admin_order_labels.'.$order->status, 'Status lainnya') }}</span></span>
                        <x-admin-icon/>
                    </a></li>
                @empty
                    <li class="admin-empty"><x-admin-icon name="orders"/><strong>Belum ada pesanan.</strong><p>Pesanan pelanggan akan muncul di sini.</p><a class="text-link" href="{{ route('admin.section', 'themes') }}">Kelola desain undangan <x-admin-icon/></a></li>
                @endforelse
            </ul>
        </section>
        <div class="admin-glance-column">
            <div class="admin-overview-totals">
                <div class="admin-stats">
                    @foreach(['orders' => ['Pesanan', 'orders', 'Seluruh pesanan pelanggan'], 'customers' => ['Pelanggan', 'customers', 'Akun pelanggan terdaftar'], 'invitations' => ['Undangan', 'orders', 'Draf dan undangan diterbitkan']] as $key => [$label, $destination, $note])
                        <a href="{{ route('admin.section', $destination) }}"><span>{{ $label }}</span><strong>{{ number_format($stats[$key], 0, ',', '.') }}</strong><small>{{ $note }}</small></a>
                    @endforeach
                </div>
            </div>
            <section class="admin-publication-panel" aria-labelledby="admin-publication-title">
                <div class="admin-list-heading"><h2 id="admin-publication-title">Status undangan</h2></div>
                <div class="admin-publication-track" aria-hidden="true"><span style="width:{{ $stats['invitations'] ? round($stats['published'] / $stats['invitations'] * 100, 2) : 0 }}%"></span></div>
                <div class="admin-publication-summary">
                    <a href="{{ route('admin.section', ['section' => 'orders', 'publication' => 'published']) }}"><span class="admin-publication-label"><i aria-hidden="true"></i>Sudah diterbitkan</span><strong>{{ number_format($stats['published'], 0, ',', '.') }}</strong></a>
                    <a href="{{ route('admin.section', ['section' => 'orders', 'publication' => 'draft']) }}"><span class="admin-publication-label"><i aria-hidden="true"></i>Belum diterbitkan</span><strong>{{ number_format($stats['drafts'], 0, ',', '.') }}</strong></a>
                </div>
            </section>
        </div>
    </div>
</section>
