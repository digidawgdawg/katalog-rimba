@props(['paginator'])
<div class="admin-pagination">
    <p>Menampilkan {{ $paginator->firstItem() ?? 0 }}–{{ $paginator->lastItem() ?? 0 }} dari {{ $paginator->total() }}</p>
    @if($paginator->hasPages())
        <nav aria-label="Halaman daftar">
            @if($paginator->previousPageUrl())<a href="{{ $paginator->previousPageUrl() }}" rel="prev">Sebelumnya</a>@endif
            <span aria-current="page">{{ $paginator->currentPage() }} / {{ $paginator->lastPage() }}</span>
            @if($paginator->nextPageUrl())<a href="{{ $paginator->nextPageUrl() }}" rel="next">Selanjutnya</a>@endif
        </nav>
    @endif
</div>
