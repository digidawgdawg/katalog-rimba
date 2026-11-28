@props(['name', 'label', 'value' => '', 'type' => 'text', 'max' => null, 'required' => false, 'publishRequired' => false, 'defaultText' => null, 'rows' => 3, 'hint' => null, 'hintId' => null, 'placeholder' => null, 'prefix' => null, 'useOld' => true])
@php
    if (!$hintId) {
        $hint ??= app(\App\Services\InvitationEditorHelp::class)->forField($name, $type, $defaultText);
    }
    $errorKey = rtrim(str_replace(['[', ']'], ['.', ''], $name), '.');
    $fieldValue = $useOld ? old($errorKey, $value) : $value;
    $fieldValue = is_scalar($fieldValue) ? $fieldValue : '';
    if ($prefix && str_starts_with((string) $fieldValue, $prefix)) {
        $fieldValue = substr((string) $fieldValue, strlen($prefix));
    }
    $description = trim(($hintId ? $hintId.' ' : ($hint ? 'invitation-'.$name.'-hint ' : '')).($errors->has($errorKey) ? 'invitation-'.$name.'-error' : ''));
@endphp
<div class="invitation-field">
    <label for="invitation-{{ $name }}">{{ $label }} @if($required)<span class="editor-field-required"><span aria-hidden="true">*</span> Wajib diisi</span>@elseif($publishRequired)<span class="editor-field-publication">Wajib sebelum terbit</span>@endif</label>
    @if($type === 'textarea')
        <textarea id="invitation-{{ $name }}" name="{{ $name }}" rows="{{ $rows }}" @if($placeholder) placeholder="{{ $placeholder }}" @endif @if($max) maxlength="{{ $max }}" @endif @if($required) required @endif @if($description) aria-describedby="{{ $description }}" @endif @error($errorKey) aria-invalid="true" @enderror>{{ $fieldValue }}</textarea>
    @else
        @if($prefix)<div class="editor-input-prefix"><span aria-hidden="true">{{ $prefix }}</span>@endif
        <input id="invitation-{{ $name }}" type="{{ $type === 'time' ? 'text' : $type }}" name="{{ $name }}" value="{{ $fieldValue }}" @if($type === 'time') inputmode="decimal" maxlength="5" pattern="(?:[01]?[0-9]|2[0-3])[:.,][0-5][0-9]" placeholder="{{ $placeholder ?? '09.00' }}" title="Ketik jam 24 jam, misalnya 09.00 atau 09:00." data-manual-time @elseif($placeholder) placeholder="{{ $placeholder }}" @endif @if($max && $type !== 'time') maxlength="{{ $max }}" @endif @if($required) required @endif @if($description) aria-describedby="{{ $description }}" @endif @error($errorKey) aria-invalid="true" @enderror>
        @if($prefix)</div>@endif
    @endif
    @if($hint && !$hintId)<p class="form-help" id="invitation-{{ $name }}-hint">{{ $hint }}</p>@endif
    @if($defaultText !== null)
        <details class="editor-original-copy"><summary>Teks asli template</summary><p data-original-copy>{{ $defaultText === '' ? '(Kosong pada template asli)' : $defaultText }}</p><button type="button" data-restore-copy="invitation-{{ $name }}">Gunakan teks asli</button><p class="form-help">Kosongkan isian untuk mengikuti teks asli template. Simpan untuk menerapkan perubahan.</p></details>
    @endif
    @error($errorKey)<p id="invitation-{{ $name }}-error" class="field-error" role="alert">{{ $message }}</p>@enderror
</div>
