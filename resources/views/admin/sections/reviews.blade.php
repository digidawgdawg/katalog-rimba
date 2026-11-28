<section id="reviews" class="admin-section">
    <form method="GET" action="{{ route('admin.section', 'reviews') }}" class="admin-search admin-review-search">
        <label for="review-search">Cari ulasan<input id="review-search" type="search" name="q" value="{{ $filters['q'] }}" placeholder="Nama pelanggan atau isi ulasan" maxlength="100"></label>
        <label for="review-status-filter">Status ulasan<select id="review-status-filter" name="status">
            <option value="" @selected($filters['status'] === '')>Semua ulasan</option>
            @foreach(\App\Models\CustomerReview::STATUSES as $value => $label)<option value="{{ $value }}" @selected($filters['status'] === $value)>{{ $label }}</option>@endforeach
        </select></label>
        <button class="button" type="submit">Tampilkan</button>
        <a class="text-link" href="{{ route('home') }}#review" target="_blank" rel="noopener">Lihat ulasan di beranda</a>
    </form>
    <p class="form-help">Ulasan dikirim oleh pelanggan yang sudah membayar dan menerbitkan undangan. Periksa pengalaman mereka sebelum menampilkannya di beranda. Beranda menampilkan maksimal 10 ulasan terakhir yang disetujui.</p>
    <div class="admin-customer-reviews">
        @forelse($reviews as $review)
            @php($eligible = $review->user->can('review', $review->invitation))
            <article class="admin-customer-review" aria-labelledby="review-title-{{ $review->id }}">
                <header><div><h2 id="review-title-{{ $review->id }}">{{ $review->display_name }}</h2><p>{{ $review->user->email }} · {{ $review->updated_at->timezone('Asia/Jakarta')->format('d/m/Y H:i') }} WIB</p></div><span class="admin-status" data-status="{{ $review->status }}">{{ \App\Models\CustomerReview::STATUSES[$review->status] }}</span></header>
                <p class="admin-review-rating" aria-label="{{ $review->rating }} dari 5 bintang"><span aria-hidden="true">{{ str_repeat('★', $review->rating) }}{{ str_repeat('☆', 5 - $review->rating) }}</span> <span>{{ $review->rating }} dari 5 bintang</span></p>
                <blockquote>{{ $review->text }}</blockquote>
                <p class="form-help">Undangan: {{ $review->invitation->details['title'] ?? $review->invitation->slug }}</p>
                @unless($eligible)<p class="form-help">Ulasan ini tidak tampil karena akun atau pesanan tidak lagi memenuhi syarat publikasi.</p>@endunless
                <div class="card-actions">
                    @if($review->status !== 'approved' && $eligible)
                        <form method="POST" action="{{ route('admin.reviews.moderate', $review) }}" data-submit-once data-pending-label="Menyetujui…">@csrf @method('PATCH')<input type="hidden" name="action" value="approve"><input type="hidden" name="revision" value="{{ $review->revision }}"><button class="button" type="submit"><span data-submit-label>Setujui &amp; Tampilkan</span></button></form>
                    @endif
                    @if($review->status !== 'hidden')
                        <form method="POST" action="{{ route('admin.reviews.moderate', $review) }}" data-submit-once data-pending-label="Menyembunyikan…">@csrf @method('PATCH')<input type="hidden" name="action" value="hide"><input type="hidden" name="revision" value="{{ $review->revision }}"><button class="button button-outline" type="submit"><span data-submit-label>Sembunyikan Ulasan</span></button></form>
                    @endif
                </div>
            </article>
        @empty
            <div class="empty-state"><h2>Belum ada ulasan {{ $filters['status'] === 'pending' ? 'yang menunggu persetujuan' : 'pada pilihan ini' }}.</h2><p>Ulasan akan muncul setelah pelanggan mengirimkannya dari dashboard. Gunakan filter untuk melihat status lainnya.</p></div>
        @endforelse
    </div>
    <x-admin-pagination :paginator="$reviews" />
</section>
