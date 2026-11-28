@props(['invitation', 'media', 'fields', 'section', 'maxSize'])
@if($section === 'cover' && ($invitation->theme->template_package['theme_id'] ?? '') === 'cherie-rouge-scroll')
    <p class="form-help">Sampul Chérie Rouge memakai dua foto terpisah tanpa latar. Gunakan satu orang pada setiap foto, dengan tubuh utuh dan kaki terlihat agar susunannya mengikuti master. Foto ini terpisah dari foto profil mempelai dan galeri. Simpan perubahan untuk menerapkan foto pada pratinjau dan undangan.</p>
@endif
@foreach($fields as $field => $definition)
    @if($definition['section'] === $section)
        @php($photoIndex = $media->search(fn ($file) => $file['kind'] === $field))
        @php($isCutout = ($definition['presentation'] ?? null) === 'cutout')
        @php($isLegacy = $definition['legacy'] ?? false)
        @continue($isLegacy && $photoIndex === false)
        @if($isLegacy)<details class="editor-legacy-cover-photo"><summary>Foto sampul sebelumnya</summary><p class="form-help">Foto tunggal lama tetap dapat dipakai jika kedua foto tanpa latar belum diunggah.</p>@endif
        <div class="editor-section-photo" data-photo-section="{{ $section }}">
            @if($section === 'cover' && in_array($invitation->theme->template_package['theme_id'] ?? '', ['roseraie-scroll', 'pavilion-romance'], true))<p class="form-help">Foto ini tampil pada section sampul di dalam undangan, setelah gerbang dibuka. Bunga dan gorden tetap mengikuti desain template.</p>@endif
            <x-invitation-portrait-field :person="$field" :field="$field" :label="strtolower(preg_replace('/^Foto /', '', $definition['label']))" :input-label="$definition['label']" :photo="$photoIndex !== false ? route('invitations.media', [$invitation, $photoIndex]) : null" :remove-form="$photoIndex !== false ? 'remove-media-'.$photoIndex : null" :max-size="$maxSize" :cutout="$isCutout" :help="$isCutout ? 'Gunakan foto yang sudah dihapus latarnya. Ditampilkan utuh pada sampul dan ikut kuota foto paket; tidak mengambil foto profil atau galeri secara otomatis.' : ($section === 'event' ? 'Opsional. Foto lokasi ditampilkan pada akad dan resepsi. Kosongkan untuk menyembunyikannya; tidak mengambil foto galeri. Foto ini ikut kuota paket.' : 'Khusus bagian ini. Jika kosong, mengikuti foto galeri yang tersedia. Foto ini ikut kuota paket; penggantian tidak menambah jumlah foto.')" />
        </div>
        @if($isLegacy)</details>@endif
    @endif
@endforeach
