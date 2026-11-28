@props(['number'])
<div class="editor-gallery-slot" data-gallery-slot>
    <span class="editor-gallery-label" data-gallery-number>Foto ke-{{ $number }}</span>
    <label class="editor-gallery-choose" for="gallery-photo-{{ $number }}">
        <input id="gallery-photo-{{ $number }}" type="file" name="photos[]" accept="image/*" data-gallery-file aria-label="Pilih foto galeri {{ $number }} dari perangkat" aria-describedby="editor-photo-help gallery-selection-error">
        <span class="editor-gallery-placeholder" data-gallery-placeholder data-preview-alt="Pratinjau foto galeri {{ $number }}">
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="4" y="5" width="24" height="22" rx="2"/><circle cx="11" cy="12" r="2.5"/><path d="m5 23 7-7 5 5 4-4 6 6"/></svg>
            <span>Pilih dari galeri</span>
        </span>
    </label>
    <div class="editor-gallery-caption"><span data-gallery-filename>Belum dipilih</span><button type="button" data-gallery-clear aria-label="Batalkan foto galeri {{ $number }}" hidden>Batalkan</button></div>
</div>
