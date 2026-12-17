@push('metadata')
    <link rel="stylesheet" href="{{ asset('assets/admin-auth-photos.css') }}?v={{ filemtime(public_path('assets/admin-auth-photos.css')) }}">
    <script src="{{ asset('assets/admin-auth-photos.js') }}?v={{ filemtime(public_path('assets/admin-auth-photos.js')) }}" defer></script>
@endpush
<x-photo-crop-dialog />
<section id="auth-pages" class="admin-auth-photos" aria-label="Foto halaman akun">
    @if(session('status'))<p class="auth-photo-feedback" role="status">{{ session('status') }}</p>@endif
    @foreach(['login' => 'login', 'register' => 'daftar'] as $page => $label)
        @php
            $custom = $authPhotoUrls[$page] !== asset('assets/hero-couple.webp');
            $photoErrors = $errors->getBag($page);
        @endphp
        <article class="auth-photo-editor" aria-labelledby="{{ $page }}-photo-title" data-auth-photo-editor>
            <figure class="auth-photo-preview">
                <img src="{{ $authPhotoUrls[$page] }}" alt="Foto halaman {{ $label }} saat ini" width="400" height="500" decoding="async" data-auth-photo-preview>
                <figcaption data-auth-photo-status role="status" aria-live="polite">{{ $custom ? 'Foto tersimpan' : 'Foto bawaan' }}</figcaption>
            </figure>
            <div class="auth-photo-controls">
                <header><h2 id="{{ $page }}-photo-title">Foto halaman {{ $label }}</h2><p>{{ $page === 'login' ? 'Ditampilkan di samping formulir masuk pelanggan.' : 'Ditampilkan di samping formulir pembuatan akun pelanggan.' }}</p></header>
                <form method="POST" action="{{ route('admin.auth-photos.update', $page) }}" enctype="multipart/form-data" class="form-stack" data-submit-once data-pending-label="Menyimpan foto…">
                    @csrf
                    <div class="auth-photo-field" data-photo-crop-field>
                        <label for="{{ $page }}-photo">Pilih foto baru untuk {{ $label }}</label>
                        <input id="{{ $page }}-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required data-auth-photo-input data-photo-crop-ratio="4:5" aria-describedby="{{ $page }}-photo-help{{ $photoErrors->has('photo') ? ' '.$page.'-photo-error' : '' }}" @if($photoErrors->has('photo')) aria-invalid="true" @endif>
                        <x-photo-crop-trigger :label="'halaman '.$label" />
                        <p id="{{ $page }}-photo-help" class="form-help">JPG, PNG, atau WebP, maksimal 2 MB dan 6000 × 6000 piksel. Periksa posisi subjek pada pratinjau; tepi foto mengikuti bingkai halaman.</p>
                        @if($photoErrors->has('photo'))<p id="{{ $page }}-photo-error" class="field-error" role="alert">{{ $photoErrors->first('photo') }} Pilih kembali foto sebelum menyimpan.</p>@endif
                    </div>
                    <div class="auth-photo-actions"><button class="button" type="submit"><span data-submit-label>Simpan foto {{ $label }}</span></button><a class="text-link" href="{{ route($page) }}" target="_blank" rel="noopener">Lihat halaman {{ $label }} <x-admin-icon name="external"/></a></div>
                </form>
                @if($custom)
                    <form method="POST" action="{{ route('admin.auth-photos.destroy', $page) }}" class="auth-photo-reset" data-submit-once data-pending-label="Mengembalikan…">
                        @csrf @method('DELETE')
                        <button type="submit"><span data-submit-label>Gunakan foto bawaan untuk {{ $label }}</span></button>
                    </form>
                @endif
                <p class="form-help auth-photo-note">Foto berubah setelah disimpan. Foto beranda dan halaman {{ $page === 'login' ? 'daftar' : 'login' }} tetap dikelola terpisah.</p>
            </div>
        </article>
    @endforeach
</section>
