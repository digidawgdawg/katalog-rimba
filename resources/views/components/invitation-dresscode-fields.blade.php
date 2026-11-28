@props(['invitation', 'sample'])
@php
    $preset = $sample['dressCode'] ?? [];
    $savedColors = array_key_exists('dresscode_colors', $invitation->details) ? ($invitation->details['dresscode_colors'] ?? []) : ($preset['colors'] ?? []);
    $colors = collect(old('dresscode_colors', $savedColors))->filter(fn ($color) => is_array($color))->take(6)->values();
    $colorCount = $colors->count();
    $avoidText = array_key_exists('dresscode_avoid', $invitation->details) ? ($invitation->details['dresscode_avoid'] ?? '') : implode(PHP_EOL, $preset['avoid'] ?? []);
    $avoidEnabled = (bool) old('dresscode_avoid_enabled', $invitation->details['dresscode_avoid_enabled'] ?? filled($avoidText));
@endphp
<x-invitation-editor-field name="dresscode_theme" label="Tema busana" :value="$invitation->details['dresscode_theme'] ?? $preset['theme'] ?? ''" :max="100" hint="Saran awal mengikuti master yang dipilih; semua isian dapat diubah." />
<x-invitation-editor-field name="dresscode" label="Pesan untuk tamu" type="textarea" :value="$invitation->details['dresscode'] ?? $preset['description'] ?? ''" :max="200" hint="Tema dan pesan kosong memakai teks bawaan master." />
<div class="editor-dresscode-colors" data-dresscode-colors>
    <div class="editor-dresscode-heading"><div><h3>Warna busana tamu</h3><p id="editor-dresscode-colors-help" class="form-help">Pilih jumlah warna, tekan kotaknya untuk mengubah warna, lalu beri nama yang akan dibaca tamu. Pilih Tanpa pilihan warna jika tidak ada anjuran warna busana.</p></div>
        <label class="editor-dresscode-count" for="dresscode-color-count">Jumlah warna<select id="dresscode-color-count" data-dresscode-color-count aria-controls="dresscode-color-options" aria-describedby="editor-dresscode-colors-help">@for($count = 0; $count <= 6; $count++)<option value="{{ $count }}" @selected($count === $colorCount)>{{ $count === 0 ? 'Tanpa pilihan warna' : $count.' warna' }}</option>@endfor</select></label>
    </div>
    <input type="hidden" name="dresscode_colors" value="" data-dresscode-empty @disabled($colorCount > 0)>
    <div id="dresscode-color-options" class="editor-dresscode-palette">
    @for($index = 0; $index < 6; $index++)
        @php
            $color = $colors->get($index, []);
            $hex = is_string($color['hex'] ?? null) && preg_match('/^#[0-9a-fA-F]{6}$/D', $color['hex']) ? $color['hex'] : '#A9BDA8';
            $name = is_scalar($color['name'] ?? '') ? ($color['name'] ?? '') : '';
        @endphp
        <fieldset class="editor-dresscode-color" data-dresscode-color-row @if($index >= $colorCount) hidden disabled @endif>
            <legend class="editor-option-label">Pilihan warna {{ $index + 1 }}</legend>
            <label class="editor-dresscode-swatch" for="dresscode-color-{{ $index }}"><span class="editor-option-label">Warna {{ $index + 1 }}</span><input id="dresscode-color-{{ $index }}" type="color" name="dresscode_colors[{{ $index }}][hex]" value="{{ $hex }}" aria-describedby="editor-dresscode-colors-help"></label>
            <label class="editor-dresscode-name" for="dresscode-color-name-{{ $index }}"><span class="editor-option-label">Nama warna {{ $index + 1 }}</span><input id="dresscode-color-name-{{ $index }}" name="dresscode_colors[{{ $index }}][name]" value="{{ $name }}" placeholder="Nama warna, misalnya Sage" maxlength="40" aria-describedby="editor-dresscode-colors-help" required></label>
            @error('dresscode_colors.'.$index.'.hex')<p class="field-error editor-dresscode-row-error" role="alert">{{ $message }}</p>@enderror
            @error('dresscode_colors.'.$index.'.name')<p class="field-error editor-dresscode-row-error" role="alert">{{ $message }}</p>@enderror
        </fieldset>
    @endfor
    </div>
    @error('dresscode_colors')<p class="field-error" role="alert">{{ $message }}</p>@enderror
</div>
<div class="editor-dresscode-avoid" data-dresscode-avoid>
    <input type="hidden" name="dresscode_avoid_enabled" value="0">
    <label class="editor-section-switch editor-dresscode-avoid-switch" for="dresscode-avoid-enabled"><span>Hindari warna pengantin</span><input type="checkbox" role="switch" id="dresscode-avoid-enabled" name="dresscode_avoid_enabled" value="1" data-dresscode-avoid-toggle aria-controls="dresscode-avoid-fields" aria-describedby="editor-dresscode-avoid-help" @checked($avoidEnabled)><span class="editor-section-switch-track" aria-hidden="true"><i></i></span><span class="editor-section-switch-state" aria-hidden="true"><span class="is-on">Aktif</span><span class="is-off">Nonaktif</span></span></label>
    <p id="editor-dresscode-avoid-help" class="form-help">Aktifkan jika ada warna atau busana yang tidak disarankan. Saat nonaktif, anjuran ini tidak ditampilkan kepada tamu.</p>
    <fieldset id="dresscode-avoid-fields" class="editor-dresscode-avoid-fields" data-dresscode-avoid-fields @if(!$avoidEnabled) hidden inert @endif>
        <x-invitation-editor-field name="dresscode_avoid" label="Warna atau busana yang dihindari" type="textarea" :value="$avoidText" :max="1000" hint="Satu anjuran per baris. Contoh: warna putih khusus pengantin." />
    </fieldset>
    @error('dresscode_avoid_enabled')<p class="field-error" role="alert">{{ $message }}</p>@enderror
</div>
