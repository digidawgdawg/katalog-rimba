@pushOnce('metadata', 'photo-crop')
    <link rel="stylesheet" href="{{ asset('assets/photo-crop.css') }}?v={{ filemtime(public_path('assets/photo-crop.css')) }}">
    <script src="{{ asset('assets/photo-crop.js') }}?v={{ filemtime(public_path('assets/photo-crop.js')) }}" defer></script>
@endPushOnce

<dialog id="photo-crop-dialog" class="photo-crop-dialog" data-photo-crop-dialog aria-labelledby="photo-crop-title">
    <h2 id="photo-crop-title">Pangkas foto</h2>
    <p class="photo-crop-help">Geser foto atau gunakan pengatur posisi untuk memilih bagian yang akan disimpan.</p>
    <div class="photo-crop-stage" data-crop-stage>
        <canvas data-crop-preview role="img" aria-label="Pratinjau hasil pangkasan"></canvas>
    </div>
    <fieldset class="photo-crop-controls" data-crop-controls aria-label="Pengaturan pangkasan">
        <label>Bingkai
            <select data-crop-ratio>
                <option value="original">Rasio asli</option>
                <option value="1:1">Persegi (1:1)</option>
                <option value="3:4">Potret (3:4)</option>
                <option value="4:5">Potret (4:5)</option>
                <option value="4:3">Lanskap (4:3)</option>
                <option value="16:9">Lebar (16:9)</option>
            </select>
        </label>
        <label>Perbesaran<input type="range" min="1" max="4" step="0.05" value="1" data-crop-zoom></label>
        <label>Posisi horizontal<input type="range" min="0" max="100" value="50" data-crop-x></label>
        <label>Posisi vertikal<input type="range" min="0" max="100" value="50" data-crop-y></label>
    </fieldset>
    <p class="photo-crop-feedback" role="status" data-crop-feedback hidden></p>
    <div class="photo-crop-actions">
        <button type="button" class="button button-outline" data-crop-cancel autofocus>Batal</button>
        <button type="button" class="button" data-crop-apply>Gunakan hasil pangkasan</button>
    </div>
</dialog>
