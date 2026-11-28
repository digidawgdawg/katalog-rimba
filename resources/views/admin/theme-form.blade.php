@php
    $editing = old('_editing_theme') == ($theme?->id ?? 'new');
    $standalone = $standalone ?? false;
    $themeReturnUrl = $themeReturnUrl ?? route('admin.section', 'themes', absolute: false);
    $selectedDesign = $editing ? old('design', $theme?->design ?? 'botanical') : ($theme?->design ?? 'botanical');
@endphp
@if(!$standalone)
<details class="admin-disclosure" name="theme-editor" open>
    <summary><span><strong>{{ $theme?->name ?? 'Tambah Desain Baru' }}</strong><small>Periksa kembali kolom yang ditandai.</small></span><span class="disclosure-toggle" aria-hidden="true">+</span></summary>
@endif
<form method="POST" action="{{ $theme ? route('admin.themes.update', $theme) : route('admin.themes.store') }}" class="form-panel form-stack theme-edit-form" data-theme-form @if(!$theme) data-theme-new @endif data-submit-once data-pending-label="Menyimpan…">
    @csrf
    <input type="hidden" name="return_to" value="{{ $themeReturnUrl }}">
    <input type="hidden" name="_editing_theme" value="{{ $theme?->id ?? 'new' }}">
    @if($theme) @method('PUT') @endif
    <div class="theme-field"><label for="theme-name">Nama desain</label><input id="theme-name" name="name" value="{{ $editing ? old('name', $theme?->name) : $theme?->name }}" required maxlength="100" data-theme-name @error('name') aria-invalid="true" aria-describedby="theme-name-error" @enderror>@error('name')<p id="theme-name-error" class="field-error" role="alert">{{ $message }}</p>@enderror</div>
    <div class="theme-field"><label for="theme-slug">Alamat preview</label><input id="theme-slug" name="slug" value="{{ $editing ? old('slug', $theme?->slug) : $theme?->slug }}" required maxlength="80" pattern="[a-z0-9]+(-[a-z0-9]+)*" data-theme-slug aria-describedby="theme-slug-help{{ $errors->has('slug') ? ' theme-slug-error' : '' }}" @error('slug') aria-invalid="true" @enderror><p id="theme-slug-help" class="form-help">Contoh: senandung. Huruf kecil, angka, dan tanda hubung.</p>@error('slug')<p id="theme-slug-error" class="field-error" role="alert">{{ $message }}</p>@enderror</div>
    <div class="theme-field"><label for="theme-edit-category">Kategori</label><select id="theme-edit-category" name="category" @error('category') aria-invalid="true" aria-describedby="theme-category-error" @enderror>@foreach(['Minimalis', 'Floral', 'Elegan', 'Adat'] as $category)<option value="{{ $category }}" @selected(($editing ? old('category', $theme?->category) : $theme?->category) === $category)>{{ $category }}</option>@endforeach</select>@error('category')<p id="theme-category-error" class="field-error" role="alert">{{ $message }}</p>@enderror</div>
    @if($theme?->isWorkspace())
        @if(app(\App\Services\ReactInvitationRenderer::class)->origin($theme))<p class="form-help">Pratinjau, editor pelanggan, dan undangan terbit memakai tampilan asli {{ $theme->name }}.</p>@endif
        <input type="hidden" name="design" value="{{ $theme->design }}">
        <p class="form-help">Palet dan ornamen mengikuti desain {{ $theme->name }}. Nama, kategori, dan penayangannya dapat diubah di sini.</p>
    @else
        <div class="theme-field"><label for="theme-design">{{ $theme?->isImported() ? 'Palet dasar' : 'Tampilan undangan' }}</label><select id="theme-design" name="design" data-theme-design @error('design') aria-invalid="true" aria-describedby="theme-design-error" @enderror>@foreach(config('rimba.base_designs') as $key => $option)<option value="{{ $key }}" data-cover="{{ asset('assets/themes/'.$option['thumbnail'].'.webp') }}" @selected($selectedDesign === $key)>{{ $option['label'] }}</option>@endforeach</select>@error('design')<p id="theme-design-error" class="field-error" role="alert">{{ $message }}</p>@enderror</div>
    @endif
    <fieldset class="theme-publication-fields"><legend>Penayangan</legend><label class="checkbox-label"><input type="checkbox" name="is_active" value="1" @checked($editing ? old('is_active', false) : ($theme?->is_active ?? false))>Tampilkan di katalog</label><p class="form-help">Desain yang disembunyikan tetap tersedia untuk undangan pelanggan yang sudah menggunakannya.</p><label class="checkbox-label"><input type="checkbox" name="is_popular" value="1" @checked($editing ? old('is_popular', false) : ($theme?->is_popular ?? false))>Masukkan ke pilihan populer</label>@foreach(['is_active', 'is_popular'] as $field) @error($field)<p class="field-error" role="alert">{{ $message }}</p>@enderror @endforeach</fieldset>
    <div class="theme-form-actions"><button class="button" type="submit"><span data-submit-label>Simpan Desain</span></button><a class="text-link" href="{{ $themeReturnUrl }}">Batal</a></div>
</form>
@if(!$standalone)</details>@endif
