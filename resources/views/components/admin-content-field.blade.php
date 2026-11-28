@props(['path', 'label', 'value' => '', 'multiline' => false, 'max' => 2000, 'required' => true])
@php
    $fieldName = 'content['.str_replace('.', '][', $path).']';
    $fieldId = 'content-'.str_replace('.', '-', $path);
    $errorKey = 'content.'.$path;
    $fieldValue = old($errorKey, $value);
    $fieldValue = is_scalar($fieldValue) ? $fieldValue : '';
@endphp
<div class="content-field">
    <label for="{{ $fieldId }}">{{ $label }}</label>
    @if($multiline)
        <textarea id="{{ $fieldId }}" name="{{ $fieldName }}" rows="3" maxlength="{{ $max }}" @if($required) required @endif @error($errorKey) aria-invalid="true" aria-describedby="{{ $fieldId }}-error" @enderror>{{ $fieldValue }}</textarea>
    @else
        <input id="{{ $fieldId }}" name="{{ $fieldName }}" value="{{ $fieldValue }}" maxlength="{{ $max }}" @if($required) required @endif @error($errorKey) aria-invalid="true" aria-describedby="{{ $fieldId }}-error" @enderror>
    @endif
    @error($errorKey)<p id="{{ $fieldId }}-error" class="field-error" role="alert">{{ $message }}</p>@enderror
</div>
