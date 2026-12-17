@php($thumbnailUrl = $theme->catalogPreviewUrl())
<x-photo-crop-dialog />
<section class="theme-thumbnail-panel" aria-labelledby="theme-thumbnail-title">
    <h2 id="theme-thumbnail-title">Thumbnail katalog</h2>
    <p class="form-help">Atur gambar preview yang tampil pada kartu desain di katalog.</p>
    <div class="theme-thumbnail-layout">
        <div class="theme-thumbnail-preview">
            @if($thumbnailUrl)<img src="{{ $thumbnailUrl }}" alt="Thumbnail {{ $theme->name }} saat ini" width="1080" height="1350" loading="lazy">
            @else<p>Belum ada thumbnail.</p>@endif
        </div>
        <div>
            @if($theme->masterCatalogPreviewUrl())
                <form method="POST" action="{{ route('admin.themes.thumbnail.source', $theme) }}" class="form-stack">
                    @csrf @method('PATCH')<input type="hidden" name="return_to" value="{{ $themeReturnUrl }}">
                    <div class="theme-field"><label for="thumbnail-source">Gambar yang ditampilkan</label><select id="thumbnail-source" name="thumbnail_source"><option value="master" @selected($theme->usesMasterCatalogPreview())>Cover asli template</option>@if($theme->thumbnail_path)<option value="upload" @selected(!$theme->usesMasterCatalogPreview())>Gambar unggahan admin</option>@endif</select><p class="form-help">Cover asli memperlihatkan desain lebih besar. Berganti sumber tidak menghapus gambar unggahan.</p></div>
                    <button class="button button-outline" type="submit">Simpan tampilan gambar</button>
                </form>
            @endif
            <form method="POST" action="{{ route('admin.themes.thumbnail.store', $theme) }}" enctype="multipart/form-data" class="form-stack" data-submit-once data-pending-label="Menyimpan…">
                @csrf
                <input type="hidden" name="return_to" value="{{ $themeReturnUrl }}">
                <div class="theme-field" data-photo-crop-field>
                    <label for="theme-thumbnail">{{ $thumbnailUrl ? 'Ganti thumbnail' : 'Tambah thumbnail' }}</label>
                    <input id="theme-thumbnail" name="thumbnail" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" required data-photo-crop-ratio="4:5" aria-describedby="thumbnail-help{{ $errors->has('thumbnail') ? ' thumbnail-error' : '' }}" @error('thumbnail') aria-invalid="true" @enderror>
                    <x-photo-crop-trigger />
                    <p id="thumbnail-help" class="form-help">Disarankan 1080 × 1350 piksel (4:5). Gambar memenuhi kartu; rasio lain dipotong dari tengah. JPG, PNG, atau WebP; maksimal 2 MB dan 6000 × 6000 piksel.</p>
                    @error('thumbnail')<p id="thumbnail-error" class="field-error" role="alert">{{ $message }}</p><p class="form-help">Pilih kembali gambar setelah diperbaiki.</p>@enderror
                </div>
                <div><button class="button" type="submit"><span data-submit-label>Simpan Thumbnail</span></button></div>
            </form>
            <div class="theme-thumbnail-actions">
                @if($thumbnailUrl || $theme->thumbnail_path)
                    <form method="POST" action="{{ route('admin.themes.thumbnail.destroy', $theme) }}" data-submit-once data-pending-label="Menghapus…">
                        @csrf @method('DELETE')
                        <input type="hidden" name="return_to" value="{{ $themeReturnUrl }}">
                        <button type="submit" class="button button-outline"><span data-submit-label>Hapus Thumbnail</span></button>
                    </form>
                @endif
                @if(($theme->thumbnail_removed || $theme->thumbnail_path) && !$theme->masterCatalogPreviewUrl())
                    <form method="POST" action="{{ route('admin.themes.thumbnail.restore', $theme) }}" data-submit-once data-pending-label="Memulihkan…">
                        @csrf @method('PATCH')
                        <input type="hidden" name="return_to" value="{{ $themeReturnUrl }}">
                        <button type="submit" class="button button-outline"><span data-submit-label>Pulihkan Bawaan</span></button>
                    </form>
                @endif
            </div>
        </div>
    </div>
</section>
