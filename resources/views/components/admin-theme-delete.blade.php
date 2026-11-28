@props(['theme', 'returnUrl' => null])
@if($theme->invitations_count > 0)
    <p class="theme-in-use" title="Desain yang sedang digunakan pelanggan tidak dapat dihapus. Sembunyikan dari katalog melalui Edit Desain.">Digunakan {{ $theme->invitations_count }} undangan</p>
@else
    <details class="theme-delete-control" name="theme-delete">
        <summary aria-label="Hapus desain {{ $theme->name }}"><span class="theme-delete-open">Hapus</span><span class="theme-delete-close">Batal</span></summary>
        <form class="theme-delete-panel" role="dialog" aria-labelledby="delete-theme-title-{{ $theme->id }}" method="POST" action="{{ route('admin.themes.destroy', $theme) }}" data-submit-once data-pending-label="Menghapus…">
            @csrf @method('DELETE')
            @if($returnUrl)<input type="hidden" name="return_to" value="{{ $returnUrl }}">@endif
            <p id="delete-theme-title-{{ $theme->id }}">Hapus desain <strong>{{ $theme->name }}</strong>?</p>
            <p>Desain akan dihapus permanen dari katalog dan dashboard admin. Tindakan ini tidak dapat dibatalkan.</p>
            <button class="button theme-delete-button" type="submit"><span data-submit-label>Hapus Permanen</span></button>
        </form>
    </details>
@endif
