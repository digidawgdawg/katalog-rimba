@php($themeReturnUrl = request()->getRequestUri())
<section id="themes" class="admin-themes" aria-label="Daftar desain undangan" data-theme-library>
    <form class="theme-library-filters" method="GET" action="{{ route('admin.section', 'themes') }}" data-theme-filter-form>
        <div class="theme-search-field"><label for="theme-search">Cari desain</label><div class="theme-search-controls"><input id="theme-search" name="q" type="search" value="{{ $filters['q'] }}" placeholder="Nama atau alamat desain" maxlength="100"></div></div>
        <div><label for="theme-category">Kategori</label><select id="theme-category" name="category"><option value="">Semua kategori</option>@foreach(['Minimalis', 'Floral', 'Elegan', 'Adat'] as $category)<option value="{{ $category }}" @selected($filters['category'] === $category)>{{ $category }}</option>@endforeach</select></div>
        <div><label for="theme-visibility">Status katalog</label><select id="theme-visibility" name="visibility"><option value="">Semua status</option><option value="visible" @selected($filters['visibility'] === 'visible')>Ditampilkan</option><option value="hidden" @selected($filters['visibility'] === 'hidden')>Disembunyikan</option></select></div>
    </form>
    <p class="sr-only" data-theme-filter-status role="status" aria-live="polite" aria-atomic="true"></p>
    <div data-theme-results>
    <div class="theme-library-summary"><p>{{ number_format($themes->total(), 0, ',', '.') }} desain</p>@if($filters['q'] || $filters['category'] || $filters['visibility'])<a class="text-link" href="{{ route('admin.section', 'themes') }}">Hapus filter</a>@endif</div>
    @if($themes->isNotEmpty())<div class="theme-library-columns" aria-hidden="true"><span>Desain</span><span>Status katalog</span><span>Aksi</span></div>@endif
    <div class="theme-library-list">
        @forelse($themes as $theme)
            <article class="theme-library-row" aria-labelledby="theme-title-{{ $theme->id }}">
                <a class="theme-library-cover" href="{{ route('admin.themes.preview', ['theme' => $theme, 'return_to' => $themeReturnUrl]) }}" target="_blank" rel="noopener" aria-label="Pratinjau {{ $theme->name }}">
                    @if($theme->catalogPreviewUrl())<img src="{{ $theme->catalogPreviewUrl() }}" alt="" width="1080" height="1350" loading="lazy">@else<x-theme-art :design="$theme->design" :name="$theme->name" />@endif
                </a>
                <div class="theme-library-identity">
                    <h2 id="theme-title-{{ $theme->id }}"><a href="{{ route('admin.themes.edit', ['theme' => $theme, 'return_to' => $themeReturnUrl]) }}">{{ $theme->name }}</a></h2>
                    <p class="admin-meta"><span>{{ $theme->category }}</span>@if($theme->is_popular)<span>Populer</span>@endif</p>
                </div>
                <span class="theme-visibility {{ $theme->is_active ? 'is-visible' : '' }}">{{ $theme->is_active ? 'Ditampilkan' : 'Disembunyikan' }}</span>
                <div class="theme-library-actions"><a class="text-link" href="{{ route('admin.themes.preview', ['theme' => $theme, 'return_to' => $themeReturnUrl]) }}" target="_blank" rel="noopener">Pratinjau<span class="sr-only"> {{ $theme->name }} (tab baru)</span></a><a class="button button-outline" href="{{ route('admin.themes.edit', ['theme' => $theme, 'return_to' => $themeReturnUrl]) }}">Edit<span class="sr-only"> {{ $theme->name }}</span></a></div>
            </article>
            @if(old('_editing_theme') == $theme->id)<div class="theme-inline-recovery">@include('admin.theme-form', ['theme' => $theme])</div>@endif
        @empty
            <div class="theme-library-empty"><h2>{{ $filters['q'] || $filters['category'] || $filters['visibility'] ? 'Tidak ada desain yang cocok.' : 'Belum ada desain undangan.' }}</h2><p>{{ $filters['q'] || $filters['category'] || $filters['visibility'] ? 'Coba nama lain atau hapus filter yang dipilih.' : 'Tambahkan desain pertama melalui tombol Tambah Desain atau hubungkan koleksi Rimba di bawah.' }}</p></div>
        @endforelse
    </div>
    <x-admin-pagination :paginator="$themes" />
    </div>
    <details class="theme-collection-tools" @if($errors->has('workspace')) open @endif><summary>Alat koleksi</summary><div class="theme-collection-content">
        <a class="text-link" href="{{ route('admin.themes.create', ['source' => 'zip', 'return_to' => $themeReturnUrl]) }}">Panduan ZIP master</a>
        <form method="POST" action="{{ route('admin.themes.workspace') }}" class="theme-collection-sync" data-submit-once data-pending-label="Menghubungkan…">
        @csrf
        <div><h2>Sinkronkan koleksi Rimba</h2><p>Tambahkan desain baru yang belum tersedia. Desain yang pernah dihapus tidak akan ditambahkan kembali.</p></div>
        <button class="button button-outline" type="submit"><span data-submit-label>Hubungkan Koleksi Rimba</span></button>
        @error('workspace')<p class="field-error" role="alert">{{ $message }}</p>@enderror
        </form>
    </div></details>
</section>
