@php
    $sections = config('rimba.admin_content_sections');
    $selected = $sections[$contentSection];
    $fieldLabels = ['hero_title' => 'Kalimat utama', 'benefit_title' => 'Judul manfaat', 'benefit_description' => 'Deskripsi manfaat', 'catalog_title' => 'Judul katalog', 'catalog_description' => 'Deskripsi katalog', 'package_title' => 'Judul bagian paket', 'package_description' => 'Deskripsi bagian paket', 'footer_description' => 'Deskripsi Rimba'];
@endphp
@if($contentSection === 'hero')
    <x-photo-crop-dialog />
@endif
<div class="content-workspace">
    <nav class="content-section-nav" aria-label="Bagian beranda">
        @foreach($sections as $key => $sectionCopy)
            <a href="{{ route('admin.section', ['section' => 'content', 'bagian' => $key]) }}" @if($contentSection === $key) aria-current="page" @endif>{{ $sectionCopy['label'] }}</a>
        @endforeach
        <a href="{{ route('admin.section', 'reviews') }}">Ulasan Pelanggan</a>
    </nav>
    <div class="content-editor">
        <form class="content-section-picker" method="GET" action="{{ route('admin.section', 'content') }}">
            <label for="content-section-choice">Pilih bagian<select id="content-section-choice" name="bagian">@foreach($sections as $key => $sectionCopy)<option value="{{ $key }}" @selected($contentSection === $key)>{{ $sectionCopy['label'] }}</option>@endforeach</select></label>
            <button class="button button-outline" type="submit">Buka</button>
        </form>
        <header class="content-editor-heading">
            <div><h2>{{ $selected['label'] }}</h2><p>{{ $selected['description'] }}</p></div>
            <a class="text-link" href="{{ route('home') }}{{ $selected['anchor'] ? '#'.$selected['anchor'] : '' }}" target="_blank" rel="noopener">Lihat di website <span aria-hidden="true">↗</span></a>
        </header>
        <form method="POST" action="{{ route('admin.content') }}" enctype="multipart/form-data" class="admin-content-form form-stack" data-admin-content-form data-submit-once data-pending-label="Menyimpan…">
            @csrf @method('PUT')
            <input type="hidden" name="_content_section" value="{{ $contentSection }}">
            @foreach($selected['fields'] as $field)
                @if(isset($fieldLabels[$field]))
                    <x-admin-content-field :path="$field" :label="$fieldLabels[$field]" :value="$copy[$field]" :multiline="true" />
                @endif
            @endforeach
            @if($contentSection === 'hero')
                <div class="content-hero-image">
                    <p class="content-field-label">Gambar pembuka saat ini</p>
                    <img src="{{ $heroImageUrl ?? asset('assets/hero-couple.webp') }}" alt="Gambar pembuka saat ini" width="800" height="450">
                    <div class="content-field" data-photo-crop-field>
                        <label for="hero-image">Ganti gambar pembuka</label>
                        <input id="hero-image" type="file" name="hero_image" accept="image/jpeg,image/png,image/webp" data-photo-crop-ratio="16:9" aria-describedby="hero-image-help{{ $errors->has('hero_image') ? ' hero-image-error' : '' }}" @error('hero_image') aria-invalid="true" @enderror>
                        <x-photo-crop-trigger />
                        <p id="hero-image-help" class="form-help">JPG, PNG, atau WebP, maksimal 2 MB dan 6000 × 6000 piksel. Disarankan foto mendatar 1600 × 900 piksel. Gambar baru digunakan di desktop dan mobile setelah disimpan. Kosongkan jika hanya mengubah judul.</p>
                        @error('hero_image')<p id="hero-image-error" class="field-error" role="alert">{{ $message }} Pilih kembali file sebelum menyimpan.</p>@enderror
                        <p class="form-help">Gambar unggahan sebelumnya akan dihapus setelah penggantian berhasil.</p>
                    </div>
                </div>
            @endif
            @if(in_array($contentSection, ['benefits', 'process']))
                @foreach($copy[$contentSection] as $index => $item)
                    <fieldset class="content-text-item">
                        <legend>{{ $contentSection === 'benefits' ? 'Manfaat' : 'Langkah' }} {{ $index + 1 }}</legend>
                        <x-admin-content-field :path="$contentSection.'.'.$index.'.title'" label="Judul" :value="$item['title']" :max="150" />
                        @if($contentSection === 'process' && $index > 0 && !config('rimba.payments_enabled'))
                            <div class="content-field"><span class="content-field-label">Penjelasan dalam mode akses langsung</span><p class="content-readonly">{{ config('rimba.direct_process_text.'.$index) }}</p></div>
                            <input type="hidden" name="content[process][{{ $index }}][text]" value="{{ $item['text'] }}">
                        @else
                            <x-admin-content-field :path="$contentSection.'.'.$index.'.text'" label="Penjelasan" :value="$item['text']" :multiline="true" :max="1000" />
                        @endif
                    </fieldset>
                @endforeach
                @if($contentSection === 'process' && !config('rimba.payments_enabled'))
                    <p class="form-help">Penjelasan langkah 2 dan 3 mengikuti alur akses langsung selama pembayaran dinonaktifkan.</p>
                @endif
            @endif
            @if($contentSection === 'faq')
                @php
                    $items = old('content.'.$contentSection, $copy[$contentSection] ?? []);
                    $items = is_array($items) && count($items) ? array_values($items) : [[]];
                    $minimum = 1;
                    $maximum = 15;
                @endphp
                <div class="content-repeat" data-content-repeat data-group="{{ $contentSection }}" data-min="{{ $minimum }}" data-max="{{ $maximum }}" data-empty-title="Pertanyaan baru">
                    <div class="content-items" data-content-items>
                        @foreach($items as $index => $item)
                            <x-admin-content-item :group="$contentSection" :index="$index" :item="$item" :expanded="count($items) === 1 || $errors->has('content.'.$contentSection.'.'.$index.'.*')" />
                        @endforeach
                    </div>
                    <p class="content-empty" data-content-empty hidden>Tambahkan setidaknya satu pertanyaan.</p>
                    <button class="button button-outline content-add-item" type="button" data-content-add hidden>Tambah Pertanyaan</button>
                    <p class="form-help">Simpan setidaknya satu pertanyaan. Maksimal {{ $maximum }} pertanyaan.</p>
                    <template data-content-template><x-admin-content-item :group="$contentSection" index="__INDEX__" :expanded="true" /></template>
                </div>
            @endif
            <div class="content-editor-actions">
                <button class="button" type="submit"><span data-submit-label>Simpan {{ $selected['label'] }}</span></button>
                <a class="text-link" href="{{ route('admin.section', ['section' => 'content', 'bagian' => $contentSection]) }}">Batalkan</a>
            </div>
        </form>
    </div>
</div>
