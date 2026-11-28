@props(['id', 'title', 'description' => '', 'fields' => [], 'expanded' => false, 'group' => 'content', 'visibility' => []])
@aware(['invitation' => null])
@php
    $photoFields = array_filter(\App\Services\InvitationTemplateContent::PHOTO_FIELDS, fn ($field) => str_starts_with($field, $id.'_'));
    $visibilityFields = array_map(fn ($control) => 'section_visibility.'.$control['id'], $visibility);
    $hasError = collect(array_merge($fields, $photoFields, $visibilityFields))->contains(fn ($field) => $errors->has($field) || $errors->has($field.'.*')) || ($id === 'cover' && $errors->has('section_visibility'));
    $subject = $invitation ?? request()->route('invitation');
    $textFields = $subject instanceof \App\Models\Invitation ? app(\App\Services\InvitationTextOverrides::class)->fields($subject->theme) : [];
    $textScope = $subject instanceof \App\Models\Invitation ? ($subject->theme->template_package['theme_id'] ?? '') : '';
    $textFields = array_filter($textFields, fn ($field) => $field['section'] === $id && (!isset($field['locale']) || $field['locale'] === ($subject->details['language'] ?? 'id')));
    $hasError = $hasError || collect(array_keys($textFields))->contains(fn ($key) => $errors->has('template_text.'.$textScope.'.'.$key));
    $sectionEnabled = !$visibility || collect($visibility)->contains(fn ($control) => $control['enabled']);
@endphp
<details id="{{ $id }}" class="invitation-editor-section" name="invitation-editor" aria-labelledby="editor-heading-{{ $id }}" data-invitation-section data-section-title="{{ $title }}" data-section-group="{{ $group }}" data-section-errors="{{ $hasError ? 'true' : 'false' }}" @if($expanded || $hasError) open @endif>
    <summary><div><h2 id="editor-heading-{{ $id }}">{{ $title }}</h2>@if($hasError)<p class="editor-section-error">Periksa isian bagian ini.</p>@elseif($description)<p>{{ $description }}</p>@endif</div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
    <div class="invitation-section-body form-stack">
        @if($visibility)
            <fieldset class="editor-section-visibility" data-section-visibility-controls><legend>Tampilkan di undangan</legend>
                @foreach($visibility as $control)
                    <input type="hidden" name="section_visibility[{{ $control['id'] }}]" value="0">
                    <label class="editor-section-switch" for="section-visibility-{{ $control['id'] }}">
                        <span>{{ $control['label'] }}</span>
                        <input id="section-visibility-{{ $control['id'] }}" type="checkbox" role="switch" name="section_visibility[{{ $control['id'] }}]" value="1" @checked($control['enabled']) aria-label="Tampilkan {{ $control['label'] }}" aria-controls="editor-fields-{{ $id }}" aria-describedby="editor-visibility-help-{{ $id }}" data-section-toggle="{{ $control['id'] }}">
                        <span class="editor-section-switch-track" aria-hidden="true"><i></i></span><span class="editor-section-switch-state" aria-hidden="true"><span class="is-on">Aktif</span><span class="is-off">Nonaktif</span></span>
                    </label>
                    @error('section_visibility.'.$control['id'])<p class="field-error" role="alert">{{ $message }}</p>@enderror
                @endforeach
                <p id="editor-visibility-help-{{ $id }}" class="form-help">Simpan perubahan untuk menerapkan pilihan. Menonaktifkan bagian tidak menghapus isi dan foto yang sudah tersimpan.</p>
                @if($id === 'cover')@error('section_visibility')<p class="field-error" role="alert">{{ $message }}</p>@enderror @endif
            </fieldset>
            <p class="editor-section-off-note form-help" data-section-disabled-note @if($sectionEnabled) hidden @endif>@if($hasError)Aktifkan bagian ini untuk memperbaiki isian yang belum sesuai.@else Bagian ini nonaktif. Aktifkan sakelar di atas untuk mengisi atau mengubahnya.@endif</p>
        @endif
        <fieldset class="editor-section-content" id="editor-fields-{{ $id }}" aria-label="{{ $title }}" data-section-fields @if(!$sectionEnabled) hidden inert @endif>
            {{ $slot }}
            @if($textFields)
                <details class="editor-section-copy" @if($hasError) open @endif><summary>Teks & label pada bagian ini <span>{{ count($textFields) }}</span></summary><p id="editor-copy-help-{{ $id }}" class="form-help">Sesuai template {{ $subject->theme->name }}. Isian kosong memakai teks asli; perubahan tidak mengganti data pasangan, tanggal, atau tujuan tautan.</p><div class="editor-copy-fields">
                @foreach($textFields as $textId => $textField)
                    <x-invitation-editor-field :name="'template_text['.$textScope.']['.$textId.']'" :label="\Illuminate\Support\Str::limit($textField['original'], 70)" :value="$subject->details['template_text'][$textScope][$textId] ?? ''" :placeholder="$textField['original']" :default-text="$textField['original']" :hint-id="'editor-copy-help-'.$id" :type="mb_strlen($textField['original']) > 100 ? 'textarea' : 'text'" :max="1500" />
                @endforeach
                </div></details>
            @endif
        </fieldset>
    </div>
</details>
