@props(['person', 'label', 'photo' => null, 'removeForm' => null, 'maxSize', 'field' => null, 'inputLabel' => 'Foto potret', 'help' => null, 'cutout' => false])
@php($photoField = $field ?? $person.'_photo')
<div @class(['editor-portrait', 'editor-portrait--cutout' => $cutout]) data-portrait-upload>
    <div class="editor-portrait-image">
        @if($photo)<img data-portrait-preview src="{{ $photo }}" alt="Foto {{ $label }}" width="104" height="136">@endif
        <span data-portrait-placeholder data-preview-alt="Foto {{ $label }}" @if($photo) hidden @endif>Foto<br>{{ $label }}</span>
    </div>
    <div class="editor-portrait-control" data-photo-crop-field>
        <div class="editor-portrait-label"><label for="{{ $person }}-photo">{{ $inputLabel }}</label>@if($removeForm)<button class="editor-remove-photo" type="submit" form="{{ $removeForm }}">Hapus</button>@endif</div>
        <label class="editor-portrait-picker">Pilih dari galeri
            <input id="{{ $person }}-photo" type="file" name="{{ $photoField }}" accept="{{ $cutout ? 'image/png,image/webp' : 'image/*' }}" data-portrait-file data-photo-crop-ratio="{{ $field === null ? '3:4' : 'original' }}" aria-label="Pilih foto {{ $label }} dari galeri perangkat" aria-describedby="{{ $person }}-photo-help" @error($photoField) aria-invalid="true" @enderror>
        </label>
        <p id="{{ $person }}-photo-help" class="form-help">{{ $help ?? 'Foto potret, terpisah dari galeri.' }} {{ $cutout ? 'PNG atau WebP transparan' : 'JPG, PNG, WebP' }}; maksimal {{ $maxSize }} MB.</p>
        <span class="form-help" data-portrait-filename></span>
        <x-photo-crop-trigger :label="$label" />
        <p class="field-error" data-upload-field-error="{{ $photoField }}" hidden></p>
        @error($photoField)<p class="field-error" role="alert">{{ $message }}</p>@enderror
    </div>
</div>
