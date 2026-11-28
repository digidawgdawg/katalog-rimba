<section id="overview" class="admin-section" data-admin-live="overview">
    <div class="admin-overview-totals">
        <div class="admin-stats">
            @foreach(['orders' => ['Pesanan', 'orders', 'Seluruh pesanan pelanggan'], 'customers' => ['Pelanggan', 'customers', 'Akun pelanggan terdaftar'], 'invitations' => ['Undangan', 'orders', 'Draf dan undangan diterbitkan']] as $key => [$label, $destination, $note])
                <a href="{{ route('admin.section', $destination) }}"><span>{{ $label }}</span><strong>{{ number_format($stats[$key], 0, ',', '.') }}</strong><small>{{ $note }}</small></a>
            @endforeach
        </div>
    </div>
    <nav class="admin-quick-actions" aria-label="Akses cepat">
        @foreach(['themes' => 'Desain undangan', 'content' => 'Edit beranda', 'plans' => 'Paket & harga'] as $key => $label)
            <a href="{{ route('admin.section', $key) }}"><x-admin-icon :name="$key"/><span>{{ $label }}</span><x-admin-icon/></a>
        @endforeach
    </nav>
    <div class="admin-overview-grid">
        <div class="admin-attention-column">
            <section class="admin-attention" data-admin-attention aria-labelledby="admin-attention-title">
                <div class="admin-list-heading"><div><h2 id="admin-attention-title">Perlu ditangani</h2><p>{{ array_sum($attention) ? 'Pilih pekerjaan untuk membuka daftar terkait.' : 'Tidak ada antrean yang perlu diperiksa.' }}</p></div></div>
                <ul class="admin-attention-list">
                    @foreach([
                        'payments' => ['label' => 'Konfirmasi pembayaran', 'description' => 'Cocokkan bukti transfer dengan dana masuk.', 'url' => route('admin.section', ['section' => 'orders', 'payment' => 'awaiting_confirmation'])],
                        'reviews' => ['label' => 'Ulasan menunggu persetujuan', 'description' => 'Periksa sebelum ditampilkan di beranda.', 'url' => route('admin.section', ['section' => 'reviews', 'status' => 'pending'])],
                        'customers' => ['label' => 'Email pelanggan belum terverifikasi', 'description' => 'Lihat akun yang belum menyelesaikan verifikasi.', 'url' => route('admin.section', ['section' => 'customers', 'verification' => 'pending'])],
                    ] as $key => $task)
                        <li><a href="{{ $task['url'] }}"><span><strong>{{ $task['label'] }}</strong><small>{{ $task['description'] }}</small></span><span class="admin-attention-count" data-pending="{{ $attention[$key] ? 'true' : 'false' }}">{{ number_format($attention[$key], 0, ',', '.') }}</span><x-admin-icon/></a></li>
                    @endforeach
                </ul>
            </section>
            <section class="admin-publication-panel" aria-labelledby="admin-publication-title">
                <div class="admin-list-heading"><h2 id="admin-publication-title">Status undangan</h2></div>
                <div class="admin-publication-track" aria-hidden="true"><span style="width:{{ $stats['invitations'] ? round($stats['published'] / $stats['invitations'] * 100, 2) : 0 }}%"></span></div>
                <div class="admin-publication-summary">
                    <a href="{{ route('admin.section', ['section' => 'orders', 'publication' => 'published']) }}"><span class="admin-publication-label"><i aria-hidden="true"></i>Sudah diterbitkan</span><strong>{{ number_format($stats['published'], 0, ',', '.') }}</strong></a>
                    <a href="{{ route('admin.section', ['section' => 'orders', 'publication' => 'draft']) }}"><span class="admin-publication-label"><i aria-hidden="true"></i>Belum diterbitkan</span><strong>{{ number_format($stats['drafts'], 0, ',', '.') }}</strong></a>
                </div>
            </section>
        </div>
        <section class="admin-recent-panel" aria-labelledby="admin-recent-title">
            <div class="admin-list-heading"><div><h2 id="admin-recent-title">Pesanan terbaru</h2><p>Lima pesanan terakhir dari pelanggan.</p></div><a class="text-link" href="{{ route('admin.section', 'orders') }}">Lihat semua <x-admin-icon/></a></div>
            <ul class="admin-recent-orders">
                @forelse($recentOrders as $order)
                    <li><a href="{{ route('admin.section', ['section' => 'orders', 'q' => $order->reference]) }}">
                        <span class="admin-customer-avatar" aria-hidden="true">{{ mb_strtoupper(mb_substr($order->user->name, 0, 1)) }}</span>
                        <span class="admin-recent-identity"><strong>{{ $order->user->name }}</strong><small>{{ $order->plan_snapshot['name'] }} · {{ $order->created_at->format('d/m/Y') }}</small></span>
                        <span class="admin-status" data-status="{{ $order->status }}">@if($order->is_demo) Simulasi · @endif{{ !config('rimba.payments_enabled') && in_array($order->status, ['pending', 'preview']) ? 'Akses langsung' : config('rimba.admin_order_labels.'.$order->status, 'Status lainnya') }}</span>
                        <x-admin-icon/>
                    </a></li>
                @empty
                    <li class="admin-empty"><x-admin-icon name="orders"/><strong>Belum ada pesanan.</strong><p>Pesanan pelanggan akan muncul di sini.</p><a class="text-link" href="{{ route('admin.section', 'themes') }}">Kelola desain undangan <x-admin-icon/></a></li>
                @endforelse
            </ul>
        </section>
    </div>
</section>
