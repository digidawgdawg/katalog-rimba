@php($editorTitle = $theme ? 'Edit Desain' : ($source === 'zip' ? 'Upload Master ZIP' : 'Tambah Desain'))
<x-admin-layout :title="$editorTitle.' · Admin'" :theme-library="true" :inline-notifications="true" :theme-return-url="$themeReturnUrl">
    <section class="container section admin-page-content theme-editor-page">
        <a class="theme-back-link" href="{{ $themeReturnUrl }}">← Desain Undangan</a>
        <header class="admin-page-heading"><h1>{{ $editorTitle }}</h1><p>{{ $theme ? $theme->name : ($source === 'zip' ? 'Gunakan ZIP siap unggah dari master yang sudah tersedia.' : 'Siapkan desain yang akan dipilih pelanggan Anda.') }}</p></header>
        @if(session('status'))<p class="theme-editor-status" role="status">{{ session('status') }}</p>@endif
        @if(!$theme)
            <nav class="theme-source-tabs" aria-label="Sumber desain"><a href="{{ route('admin.themes.create', ['return_to' => $themeReturnUrl]) }}" @if($source === 'builtin') aria-current="page" @endif>Desain bawaan</a><a href="{{ route('admin.themes.create', ['source' => 'zip', 'return_to' => $themeReturnUrl]) }}" @if($source === 'zip') aria-current="page" @endif>Upload ZIP</a></nav>
        @endif
        <div @class(['theme-editor-layout', 'theme-import-layout' => !$theme && $source === 'zip'])>
            <div>
                @if(!$theme && $source === 'zip')
                    <form method="POST" action="{{ route('admin.themes.import') }}" enctype="multipart/form-data" class="form-panel form-stack theme-edit-form theme-import-form" data-submit-once data-pending-label="Mengimpor…">
                        @csrf
                        <input type="hidden" name="return_to" value="{{ $themeReturnUrl }}">
                        <div class="theme-field theme-upload-control" data-template-upload>
                            <label for="template-zip">File template</label>
                            <input id="template-zip" name="template_zip" type="file" accept=".zip,application/zip" required data-template-file aria-describedby="template-zip-help{{ $errors->has('template_zip') ? ' template-zip-error template-zip-retry' : '' }}" @error('template_zip') aria-invalid="true" @enderror>
                            <label class="theme-file-picker" for="template-zip" data-template-picker hidden><span class="theme-file-select" data-template-choose>Pilih File ZIP</span><span class="theme-file-name" data-template-name>Belum ada file dipilih</span></label>
                            <p class="form-help theme-file-size" data-template-selection role="status" aria-live="polite" hidden></p>
                            <p id="template-zip-help" class="form-help">ZIP master beserta renderer hasil build, maksimal {{ $maxZipMb }} MB pada server ini. Unduh paket acuan di bagian panduan sebelum menyiapkan desain baru.</p>
                            @if($maxZipMb < 10)<p class="form-help">Beberapa master lengkap melebihi batas server saat ini. Minta pengelola server menaikkan batas upload ke 10 MB sebelum mengunggah ZIP yang lebih besar.</p>@endif
                            @error('template_zip')<p id="template-zip-error" class="field-error" role="alert">{{ $message }}</p><p id="template-zip-retry" class="form-help">Pilih kembali file setelah diperbaiki. Browser tidak menyimpan file dari unggahan sebelumnya.</p>@enderror
                        </div>
                        <details class="theme-import-options" @if($errors->hasAny(['name', 'slug', 'category'])) open @endif><summary>Ubah nama atau kategori <span>Opsional</span></summary><div class="form-stack">
                            <div class="theme-field"><label for="import-name">Nama desain</label><input id="import-name" name="name" @error('name') aria-invalid="true" aria-describedby="import-name-error" @enderror value="{{ old('name') }}" maxlength="100"><p class="form-help">Kosongkan untuk mengikuti nama di dalam ZIP.</p>@error('name')<p id="import-name-error" class="field-error" role="alert">{{ $message }}</p>@enderror</div>
                            <div class="theme-field"><label for="import-slug">Alamat preview</label><input id="import-slug" name="slug" @error('slug') aria-invalid="true" aria-describedby="import-slug-error" @enderror value="{{ old('slug') }}" maxlength="80" pattern="[a-z0-9]+(-[a-z0-9]+)*">@error('slug')<p id="import-slug-error" class="field-error" role="alert">{{ $message }}</p>@enderror</div>
                            <div class="theme-field"><label for="import-category">Kategori</label><select id="import-category" name="category" @error('category') aria-invalid="true" aria-describedby="import-category-error" @enderror><option value="">Ikuti template</option>@foreach(['Minimalis', 'Floral', 'Elegan', 'Adat'] as $category)<option value="{{ $category }}" @selected(old('category') === $category)>{{ $category }}</option>@endforeach</select>@error('category')<p id="import-category-error" class="field-error" role="alert">{{ $message }}</p>@enderror</div>
                        </div></details>
                        <p class="theme-import-note">Desain belum ditampilkan di katalog. Anda bisa memeriksa pratinjau setelah impor.</p>
                        <div class="theme-form-actions"><button class="button" type="submit"><span data-submit-label>Impor Desain</span></button><a class="text-link" href="{{ $themeReturnUrl }}">Batal</a></div>
                    </form>
                @else
                    @if($theme?->isImported())<p class="theme-import-note">Template ZIP terpasang. Nama, kategori, dan penayangannya dapat diubah di sini.</p>@endif
                    @if($theme) @include('admin.theme-thumbnail', ['theme' => $theme]) @endif
                    @include('admin.theme-form', ['theme' => $theme, 'standalone' => true])
                    @if($theme)<div class="theme-editor-delete"><x-admin-theme-delete :theme="$theme" :return-url="$themeReturnUrl" /></div>@endif
                @endif
            </div>
            <aside class="theme-editor-preview">
                @if(!$theme && $source === 'zip')
                    <div class="theme-import-guide"><h2>Mulai dari master yang tersedia</h2><p>Pilih master acuan. ZIP sudah memuat konfigurasi, renderer hasil build, dan aset yang diperlukan.</p>
                    <form method="GET" action="{{ route('admin.themes.example') }}" class="form-stack">
                        <input type="hidden" name="format" value="master">
                        <div class="theme-field"><label for="master-example">Master acuan</label><select id="master-example" name="theme">@foreach($masterChoices as $key => $name)<option value="{{ $key }}" @selected($key === 'minimalis-burgundy')>{{ $name }}</option>@endforeach</select></div>
                        <button type="submit" class="button">Unduh ZIP Master Siap Upload</button>
                    </form>
                    <h3>Isi ZIP master</h3><dl class="theme-required-files"><div><dt><code>template.manifest.json</code></dt><dd>Nama, ID desain, renderer acuan, kategori, dan thumbnail</dd></div><div><dt><code>invitation.config.json</code></dt><dd>Contoh isi dan palet desain</dd></div><div><dt><code>renderer.json</code></dt><dd>Identitas hasil build</dd></div><div><dt><code>renderer.js</code> + <code>renderer.css</code></dt><dd>Renderer siap pakai</dd></div><div><dt><code>public/</code> + thumbnail</dt><dd>Gambar, musik, video, dan font lokal</dd></div></dl>
                    <p class="form-help">Ubah nama dan <code>templateId</code> agar unik. Pertahankan <code>rendererId</code> acuan. Letakkan isi ZIP di folder utama atau dalam satu folder pembungkus.</p>
                    <details class="theme-format-help"><summary>Ketentuan master baru</summary><p>Isi ZIP maksimal 60 MB, setiap file maksimal 20 MB, hingga 512 file/folder. Gambar baru memakai JPG, PNG, atau WebP. Audio: MP3/WAV; video: MP4/WebM; font: TTF/OTF/WOFF/WOFF2.</p><p>Jangan ZIP folder source langsung. <code>src/</code>, <code>node_modules/</code>, PHP, dan Blade tidak diterima. Renderer JS/CSS dan SVG harus sesuai build master terdaftar. Perubahan kode desain perlu dibuild dan didaftarkan oleh pengembang terlebih dahulu.</p><p>Data pelanggan dan batas fitur tetap mengikuti paket yang dibeli. Impor disimpan tersembunyi sampai Anda memeriksa preview dan mengaktifkannya.</p></details>
                    <details class="theme-format-help"><summary>Format lama: sampul HTML / WordPress</summary><p>Format sampul lama tetap dapat diimpor. Gunakan contoh berikut khusus untuk <code>template.json</code>, <code>cover.html</code>, <code>style.css</code>, dan gambar <code>assets/</code>. JavaScript tambahan tidak diterima pada format lama.</p><div class="theme-example-downloads"><a class="text-link" href="{{ route('admin.themes.example') }}">Unduh Contoh ZIP</a><a class="text-link" href="{{ route('admin.themes.example', ['format' => 'wordpress']) }}">Contoh WordPress</a></div></details></div>
                @else
                    <h2>{{ $theme ? 'Desain tersimpan' : 'Contoh tampilan' }}</h2>
                    @if($theme)<a class="theme-preview-action text-link" href="{{ route('admin.themes.preview', ['theme' => $theme, 'return_to' => $themeReturnUrl]) }}" target="_blank" rel="noopener">Pratinjau di tab baru ↗</a><iframe title="Pratinjau desain {{ $theme->name }}" src="{{ route('admin.themes.preview', ['theme' => $theme, 'embedded' => 1, 'return_to' => $themeReturnUrl]) }}" loading="lazy"></iframe>
                    @else<img data-theme-cover src="{{ asset('assets/themes/'.config('rimba.base_designs.botanical.thumbnail').'.webp') }}" alt="Contoh tampilan undangan" width="280" height="560">@endif
                    <p>{{ $theme ? 'Pratinjau mengikuti perubahan yang sudah disimpan.' : 'Nama pasangan pada contoh akan diganti oleh pelanggan.' }}</p>
                @endif
            </aside>
        </div>
    </section>
</x-admin-layout>
