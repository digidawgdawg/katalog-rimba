@props(['invitation', 'themes'])
@php
    $choices = $themes->sortBy(fn ($theme) => [$theme->id === $invitation->theme_id ? 0 : 1, mb_strtolower($theme->name)]);
    $categories = $choices->pluck('category')->filter()->unique()->sort()->values();
    $requested = old('theme_id', $invitation->theme_id);
    $selected = is_scalar($requested) ? $choices->first(fn ($theme) => (string) $theme->id === (string) $requested) : null;
    $selected ??= $choices->firstWhere('id', $invitation->theme_id);
    $current = $invitation->theme;
    $currentImage = $current->catalogPreviewUrl();
@endphp
<div class="template-picker" data-template-picker data-current-id="{{ $invitation->theme_id }}" data-template-errors="{{ $errors->has('theme_id') ? 'true' : 'false' }}">
    <div class="template-current">
        <div class="template-current-image">
            @if($currentImage)<img src="{{ $currentImage }}" alt="" width="1080" height="1350" decoding="async" data-template-image>@endif
            <span class="template-image-empty" data-template-image-fallback @if($currentImage) hidden @endif>Preview belum tersedia</span>
        </div>
        <div class="template-current-copy"><span>Template saat ini</span><strong>{{ $current->name }}</strong><p>{{ $current->category }}</p>
            @unless($current->is_active)<p>Template ini tidak tersedia untuk dipilih kembali.</p>@endunless
        </div>
    </div>
    <p id="template-picker-help" class="template-picker-help">Preview memakai data contoh. Mengganti desain tetap menyimpan isi dan foto Anda, dengan fitur paket {{ $invitation->order->plan_snapshot['name'] }}. Gunakan pencarian atau kategori untuk menyaring, lalu pilih satu desain dan tekan Terapkan.</p>
    <div class="template-picker-tools" data-template-tools hidden>
        <label for="template-search">Cari template<input id="template-search" type="search" placeholder="Cari nama…" autocomplete="off" data-template-search aria-describedby="template-picker-help"></label>
        @if($categories->count() > 1)
            <label for="template-category">Kategori<select id="template-category" data-template-category aria-describedby="template-picker-help"><option value="">Semua</option>@foreach($categories as $category)<option value="{{ $category }}">{{ $category }}</option>@endforeach</select></label>
        @endif
    </div>
    <div class="template-result-line"><p data-template-count role="status" aria-live="polite">{{ $choices->count() }} desain tersedia</p><button class="text-link" type="button" data-template-reset hidden>Hapus filter</button></div>
    @error('theme_id')<p class="field-error" role="alert" data-template-validation>{{ $message }}</p>@enderror
    <fieldset class="template-choice-fieldset">
        <legend class="sr-only">Pilih satu template undangan</legend>
        <div class="template-choice-grid">
            @foreach($choices as $theme)
                @php($thumbnail = $theme->catalogPreviewUrl())
                <article class="template-choice" data-template-card data-template-id="{{ $theme->id }}" data-name="{{ $theme->name }}" data-category="{{ $theme->category }}">
                    <label class="template-choice-select" for="template-choice-{{ $theme->id }}">
                        <span class="template-choice-image">
                            @if($thumbnail)<img src="{{ $thumbnail }}" alt="" loading="lazy" decoding="async" width="1080" height="1350" data-template-image>@endif
                            <span class="template-image-empty" data-template-image-fallback @if($thumbnail) hidden @endif>Preview belum tersedia</span>
                            @if($theme->id === $invitation->theme_id)<span class="template-current-label">Digunakan</span>@endif
                        </span>
                        <span class="template-choice-info"><span><strong>{{ $theme->name }}</strong><small>{{ $theme->category }}</small></span><input type="radio" name="theme_id" value="{{ $theme->id }}" data-template-choice id="template-choice-{{ $theme->id }}" aria-describedby="template-picker-help" @checked($selected?->id === $theme->id) required></span>
                    </label>
                    <a class="template-choice-preview" href="{{ route('preview', $theme->slug) }}" target="_blank" rel="noopener" aria-label="Lihat undangan {{ $theme->name }} (tab baru)">Lihat undangan<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M14 4h6v6M20 4 10 14M10 4H4v16h16v-6"/></svg></a>
                </article>
            @endforeach
        </div>
    </fieldset>
    <div class="template-empty" data-template-empty hidden><h3>Template tidak ditemukan</h3><p>Coba nama lain atau hapus filter untuk melihat semua desain.</p><button class="text-link" type="button" data-template-reset>Hapus filter</button></div>
    @if($choices->isEmpty())<p>Belum ada template pengganti yang tersedia. Template Anda saat ini tetap digunakan.</p>@endif
    <button class="button button-outline template-load-more" type="button" data-template-more hidden>Tampilkan lebih banyak</button>
    <div class="template-unsaved" data-template-unsaved role="alert" tabindex="-1" hidden><p>Ada isian undangan yang belum disimpan. Simpan dahulu agar perubahan Anda tidak hilang.</p><button class="text-link" type="submit" form="invitation-details-form">Simpan isian dahulu</button></div>
    <div class="template-selection-bar">
        <div><span>Desain yang dipilih</span><strong data-template-selected-name>{{ $selected?->name ?? 'Pilih desain baru' }}</strong></div>
        <div class="template-selection-actions"><button class="button" type="submit" data-template-apply @disabled($choices->isEmpty())><span data-submit-label>Terapkan</span></button><button class="text-link" type="button" data-template-cancel hidden>Batalkan pilihan</button></div>
        <p data-template-selection-help>{{ $selected?->id === $invitation->theme_id ? 'Pilih desain lain untuk mengganti template.' : 'Pilihan belum diterapkan.' }}</p>
    </div>
    <noscript><p class="form-help">Pilih salah satu gambar lalu tekan Terapkan. Simpan isian undangan sebelum mengganti desain.</p></noscript>
</div>
