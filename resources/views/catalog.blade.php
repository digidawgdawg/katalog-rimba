<x-layout :title="__('Katalog Undangan')" :text-morph="false">
    @inject('thumbnailDelivery', 'App\Services\ThemeThumbnail')
    @push('metadata')
        {{-- Phones and tablets page through six designs (two columns, three rows); desktops through eight (four columns, two rows). --}}
        <script nonce="{{ request()->attributes->get('csp_nonce') }}" data-per-page="{{ $themes->perPage() }}" data-first-item="{{ $themes->firstItem() ?? 1 }}">
            (function (script) {
                var query = window.matchMedia('(max-width: 63.99rem)');
                var remember = function () { document.cookie = 'rimba_catalog_density=' + (query.matches ? 'compact' : 'regular') + '; path=/; max-age=31536000; samesite=lax'; };
                remember();
                if (query.addEventListener) { query.addEventListener('change', remember); }
                var wanted = query.matches ? 6 : 8;
                var drawn = Number(script.dataset.perPage);
                if (wanted === drawn || document.cookie.indexOf('rimba_catalog_density=') === -1) { return; }
                try { if (sessionStorage.getItem('rimba_catalog_density_reload') === location.href) { return; } sessionStorage.setItem('rimba_catalog_density_reload', location.href); } catch (error) { return; }
                var url = new URL(location.href);
                var page = Math.ceil(Number(script.dataset.firstItem) / wanted);
                if (page > 1) { url.searchParams.set('page', page); } else { url.searchParams.delete('page'); }
                location.replace(url.toString());
            })(document.currentScript);
        </script>
    @endpush
    <div class="container catalog-page" data-catalog-page>
        <div class="catalog-head">
            <h1>{{ __('Katalog Undangan') }}</h1>
        <ol class="catalog-ordering-path" role="list" aria-label="{{ __('Alur membuat undangan') }}">
            <li aria-current="step"><span class="catalog-step-number" aria-hidden="true">01</span><span class="catalog-step-label">{{ __('Pilih desain') }}</span></li>
            <li><span class="catalog-step-number" aria-hidden="true">02</span><span class="catalog-step-label">{{ __('Pilih paket & pesan') }}</span></li>
            <li><span class="catalog-step-number" aria-hidden="true">03</span><span class="catalog-step-label">{{ __('Isi, terbitkan & bagikan') }}</span></li>
        </ol>
        </div>

        <nav class="filter-bar" aria-label="{{ __('Kategori tema') }}">
            <div class="filters">
                @foreach(['Semua', 'Populer', 'Minimalis', 'Floral', 'Elegan', 'Adat'] as $category)
                    @continue($category === 'Populer' && !$hasPopularThemes && $filter !== 'Populer')
                    <a class="filter {{ $filter === $category ? 'active' : '' }}" href="{{ route('catalog', ['kategori' => $category]) }}" @if($filter === $category) aria-current="page" @endif>
                        <span>{{ __($category) }}</span>
                    </a>
                @endforeach
            </div>
        </nav>

        <div class="theme-grid">
            @forelse($themes as $theme)
                @php($previewUrl = route('preview', ['theme' => $theme->slug, ...$catalogContext]))
                @php($previewImage = $theme->catalogPreviewUrl())
                @php($publishedImage = $thumbnailDelivery->publishedUrl($theme))
                <article class="theme-card" id="theme-{{ $theme->slug }}" aria-labelledby="theme-name-{{ $theme->slug }}">
                    <a class="theme-card-cover" id="cover-{{ $theme->slug }}" href="{{ $previewUrl }}" target="_blank" rel="noopener" data-catalog-preview aria-label="{{ __('Lihat undangan :name', ['name' => $theme->name]) }} — {{ __('Terbuka di tab baru') }}">
                        @if($previewImage)
                            @if($publishedImage)<picture><source srcset="{{ $publishedImage }}">@endif
                            <img class="catalog-thumbnail" src="{{ $previewImage }}" alt="{{ __('Tampilan undangan :name', ['name' => $theme->name]) }}" width="1080" height="1350" loading="{{ $loop->index < 4 ? 'eager' : 'lazy' }}" decoding="async" @if($loop->first) fetchpriority="high" @endif>
                            @if($publishedImage)</picture>@endif
                        @elseif($theme->thumbnail_removed)
                            <span class="catalog-thumbnail-empty">{{ __('Gambar preview belum tersedia') }}</span>
                        @else
                            <x-theme-art :design="$theme->design" :name="$theme->name" />
                        @endif
                    </a>
                    <div class="theme-card-meta">
                        <h2 id="theme-name-{{ $theme->slug }}">{{ $theme->name }}</h2>
                        <span>{{ __($theme->category) }}</span>
                    </div>
                    <div class="theme-card-actions">
                        <a class="button catalog-choose" href="{{ route('home', ['tema' => $theme->slug]) }}#package" data-catalog-choose aria-label="{{ __('Pilih desain :name', ['name' => $theme->name]) }}">{{ __('Pilih desain') }}</a>
                        <a class="preview-link" id="preview-{{ $theme->slug }}" href="{{ $previewUrl }}" target="_blank" rel="noopener" data-catalog-preview aria-label="{{ __('Lihat undangan :name', ['name' => $theme->name]) }} — {{ __('Terbuka di tab baru') }}">{{ __('Lihat Undangan') }}</a>
                    </div>
                </article>
            @empty
                <div class="empty-state">
                    <h2>{{ __('Tema sedang disiapkan.') }}</h2>
                    <p>{{ __('Coba kategori lain untuk menemukan tema Anda.') }}</p>
                    <a class="text-link" href="{{ route('catalog') }}">{{ __('Lihat semua desain') }}</a>
                </div>
            @endforelse
        </div>

        {{ $themes->links('components.catalog-pagination') }}
    </div>
</x-layout>
