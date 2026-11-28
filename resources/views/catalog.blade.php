<x-layout :title="__('Katalog Undangan')" :text-morph="false">
    @push('metadata')
        <link rel="stylesheet" href="{{ asset('assets/marketing-refinement.css') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/marketing-refinement.css')) }}">
        <link rel="stylesheet" href="{{ asset('assets/catalog-cards.css') }}?v={{ filemtime(public_path('assets/catalog-cards.css')) }}">
    @endpush
    @inject('thumbnailDelivery', 'App\Services\ThemeThumbnail')
    <div class="container section catalog-page" data-catalog-page>
        <div class="page-heading">
            <h1>{{ __('Katalog Undangan') }}</h1>
        </div>
        <ol class="catalog-ordering-path" role="list" aria-label="{{ __('Alur membuat undangan') }}">
            <li aria-current="step"><span class="catalog-step-number" aria-hidden="true">01</span><span class="catalog-step-label">{{ __('Pilih desain') }}</span></li>
            <li><span class="catalog-step-number" aria-hidden="true">02</span><span class="catalog-step-label">{{ __('Pilih paket & pesan') }}</span></li>
            <li><span class="catalog-step-number" aria-hidden="true">03</span><span class="catalog-step-label">{{ __('Isi, terbitkan & bagikan') }}</span></li>
        </ol>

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
                        <a class="preview-link" id="preview-{{ $theme->slug }}" href="{{ $previewUrl }}" target="_blank" rel="noopener" data-catalog-preview aria-label="{{ __('Lihat undangan :name', ['name' => $theme->name]) }} — {{ __('Terbuka di tab baru') }}">{{ __('Lihat Undangan') }} <span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M6 6h12v12"/></svg></span></a>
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
