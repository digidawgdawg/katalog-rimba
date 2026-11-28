@if($paginator->hasPages())
    @php($startPage = max(1, min($paginator->currentPage() - 2, $paginator->lastPage() - 4)))
    <div class="catalog-pagination-wrap">
        <p class="catalog-pagination-summary">{{ __('Halaman :current dari :total', ['current' => $paginator->currentPage(), 'total' => $paginator->lastPage()]) }}</p>
        <nav class="catalog-pagination" aria-label="{{ __('Halaman katalog') }}">
            @if($paginator->onFirstPage())
                <span class="catalog-page-step is-previous" role="link" aria-disabled="true" aria-label="{{ __('Sebelumnya') }}">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6M8 12h13"/></svg>
                </span>
            @else
                <a class="catalog-page-step is-previous" href="{{ $paginator->previousPageUrl() }}" rel="prev" aria-label="{{ __('Sebelumnya') }}">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6M8 12h13"/></svg>
                </a>
            @endif
            <ol class="catalog-page-numbers">
                @foreach(range($startPage, min($startPage + 4, $paginator->lastPage())) as $page)
                    <li>
                        @if($page === $paginator->currentPage())
                            <span class="catalog-page-number is-current" aria-current="page" aria-label="{{ __('Halaman :page', ['page' => $page]) }}">{{ $page }}</span>
                        @else
                            <a class="catalog-page-number" href="{{ $paginator->url($page) }}" aria-label="{{ __('Halaman :page', ['page' => $page]) }}">{{ $page }}</a>
                        @endif
                    </li>
                @endforeach
            </ol>
            @if($paginator->hasMorePages())
                <a class="catalog-page-step is-next" href="{{ $paginator->nextPageUrl() }}" rel="next" aria-label="{{ __('Selanjutnya') }}">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10 6 6 6-6 6M3 12h13"/></svg>
                </a>
            @else
                <span class="catalog-page-step is-next" role="link" aria-disabled="true" aria-label="{{ __('Selanjutnya') }}">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10 6 6 6-6 6M3 12h13"/></svg>
                </span>
            @endif
        </nav>
    </div>
@endif
