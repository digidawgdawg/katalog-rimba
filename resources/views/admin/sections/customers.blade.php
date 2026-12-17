<section id="customers" class="admin-section">
    <form method="GET" action="{{ route('admin.section', 'customers') }}" class="admin-search">
        <label for="customer-search">Cari pelanggan<input id="customer-search" type="search" name="q" value="{{ $filters['q'] }}" placeholder="Nama atau email pelanggan" maxlength="100"></label>
        <label for="customer-verification">Verifikasi email<select id="customer-verification" name="verification"><option value="">Semua pelanggan</option><option value="pending" @selected($filters['verification'] === 'pending')>Belum verifikasi</option><option value="verified" @selected($filters['verification'] === 'verified')>Terverifikasi</option></select></label>
        <button class="button" type="submit">Cari</button>
        @if($filters['q'] !== '' || $filters['verification'] !== '' || $filters['customer'])<a class="text-link" href="{{ route('admin.section', 'customers') }}">Hapus filter</a>@endif
    </form>
    @if(app()->environment(['local', 'testing']))<p class="form-help admin-verification-help">Untuk akun dummy, admin dapat memverifikasi email langsung tanpa mengirim email.</p>@endif
    <div class="table-wrap"><table class="admin-table"><caption class="visually-hidden">Daftar akun pelanggan</caption>
        <thead><tr><th scope="col">Pelanggan</th><th scope="col">Email</th><th scope="col" class="admin-number">Pesanan</th><th scope="col">Verifikasi email</th></tr></thead>
        <tbody>@forelse($customers as $customer)<tr>
            <td data-label="Pelanggan"><strong>{{ $customer->name }}</strong><small>Bergabung {{ $customer->created_at->format('d/m/Y') }}</small></td>
            <td data-label="Email">{{ $customer->email }}</td>
            <td data-label="Pesanan" class="admin-number"><a class="text-link" href="{{ route('admin.section', ['section' => 'orders', 'q' => $customer->email]) }}">{{ $customer->orders_count }} pesanan</a></td>
            <td data-label="Verifikasi email"><div class="admin-verification-state">
                <span>{{ $customer->hasVerifiedEmail() ? 'Terverifikasi' : 'Belum verifikasi' }}</span>
                @if($customer->hasVerifiedEmail())<small>{{ $customer->email_verified_at->format('d/m/Y H:i') }}</small>
                @elseif(app()->environment(['local', 'testing']))
                    <form method="POST" action="{{ route('admin.customers.verify-email', $customer) }}" data-submit-once data-pending-label="Memverifikasi…">
                        @csrf @method('PATCH')
                        <button class="admin-verify-button" type="submit" aria-label="Verifikasi email {{ $customer->name }}"><span data-submit-label>Verifikasi Email</span></button>
                    </form>
                @endif
            </div></td>
        </tr>@empty<tr class="admin-empty-row"><td colspan="4">{{ $filters['q'] !== '' ? 'Pelanggan tidak ditemukan. Coba nama atau email lain.' : 'Belum ada akun pelanggan.' }}</td></tr>@endforelse</tbody>
    </table></div>
    <x-admin-pagination :paginator="$customers" />
</section>
