<section id="music" class="admin-section"><div class="admin-editor-list">
    <details class="admin-disclosure" name="music-editor" @if($tracks->isEmpty() || old('_editing_music') === 'new') open @endif>
        <summary><span><strong>Tambah Lagu Baru</strong><small>MP3, OGG, atau M4A · maksimal 10 MB</small></span><span class="disclosure-toggle" aria-hidden="true">+</span></summary>
        <form class="form-panel form-stack" method="POST" action="{{ route('admin.music.store') }}" enctype="multipart/form-data" data-submit-once data-pending-label="Mengunggah…">
            @csrf<input type="hidden" name="_editing_music" value="new">
            <label>Judul lagu<input name="name" value="{{ old('_editing_music') === 'new' ? old('name') : '' }}" required maxlength="100"></label>
            <label>File musik<input type="file" name="music" required accept="audio/mpeg,audio/ogg,audio/mp4"></label>
            <p class="form-help">MP3, OGG atau M4A. Maksimal 10 MB. Jika unggahan gagal, pilih kembali file musiknya.</p>
            <button class="button" type="submit"><span data-submit-label>Tambahkan Musik</span></button>
        </form>
    </details>
    @foreach($tracks as $track)
        @php($editing = old('_editing_music') == $track->id)
        <details class="admin-disclosure" name="music-editor" @if($editing) open @endif>
            <summary><span><strong>{{ $track->name }}</strong><small>{{ $track->is_active ? 'Dapat dipilih pelanggan' : 'Disembunyikan' }}</small></span><span class="disclosure-toggle" aria-hidden="true">+</span></summary>
            <form class="form-panel form-stack" method="POST" action="{{ route('admin.music.update', $track) }}" data-submit-once data-pending-label="Menyimpan…">
                @csrf @method('PUT')<input type="hidden" name="_editing_music" value="{{ $track->id }}">
                <label>Judul lagu<input name="name" value="{{ $editing ? old('name', $track->name) : $track->name }}" maxlength="100" required></label>
                <label class="checkbox-label"><input type="checkbox" name="is_active" value="1" @checked($editing ? old('is_active', false) : $track->is_active)>Tampilkan lagu</label>
                @if($track->is_active)<audio controls preload="none" src="{{ route('music.show', $track) }}"></audio>@endif
                <button class="button" type="submit"><span data-submit-label>Simpan Lagu</span></button>
            </form>
        </details>
    @endforeach
</div><x-admin-pagination :paginator="$tracks" /></section>
