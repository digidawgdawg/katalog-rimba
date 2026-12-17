<section id="plans" class="admin-section">
    <p class="form-help">Perubahan berlaku pada pembelian berikutnya. Pesanan yang sudah dibayar menyimpan ketentuan lamanya.</p>
    <div class="admin-editor-list">@foreach($plans as $plan)
        @php($editing = old('_editing_plan') == $plan->id)
        <details class="admin-disclosure" name="plan-editor" @if($editing) open @endif>
            <summary><span><strong>{{ $plan->name }}</strong><small class="admin-meta"><span>Rp{{ number_format($plan->price, 0, ',', '.') }}</span><span>{{ $plan->duration_years ? $plan->duration_years.' tahun' : 'Selamanya' }}</span><span @class(['admin-meta-hidden' => !$plan->is_active])>{{ $plan->is_active ? 'Ditampilkan' : 'Disembunyikan' }}</span></small></span><span class="disclosure-toggle" aria-hidden="true">+</span></summary>
            <form class="form-panel form-stack" method="POST" action="{{ route('admin.plans.update', $plan) }}" data-submit-once data-pending-label="Menyimpan…">
                @csrf @method('PUT')<input type="hidden" name="_editing_plan" value="{{ $plan->id }}">
                <label>Nama paket<input name="name" value="{{ $editing ? old('name', $plan->name) : $plan->name }}" required maxlength="100"></label>
                <label>Harga sebelum diskon (Rupiah)<input name="original_price" type="number" min="1000" max="100000000" value="{{ $editing ? old('original_price', $plan->original_price) : $plan->original_price }}" @error('original_price') @if($editing) aria-invalid="true" aria-describedby="original-price-error-{{ $plan->id }}" @endif @enderror></label>
                @if($editing) @error('original_price')<p id="original-price-error-{{ $plan->id }}" class="field-error">{{ $message }}</p>@enderror @endif
                <p class="form-help">Ditampilkan dengan coretan di atas harga jual. Harus lebih tinggi dari harga jual; kosongkan untuk menghapus diskon.</p>
                <label>Harga jual / dibayar pelanggan (Rupiah)<input name="price" type="number" min="1000" max="100000000" value="{{ $editing ? old('price', $plan->price) : $plan->price }}" required></label>
                <label>Masa aktif (tahun)<input name="duration_years" type="number" min="1" max="100" value="{{ $editing ? old('duration_years', $plan->duration_years) : $plan->duration_years }}"></label>
                <p class="form-help">Kosongkan masa aktif untuk selamanya. Masa aktif dimulai saat undangan terbit.</p>
                <label>Manfaat yang tertulis di website (satu per baris)<textarea name="features_text" rows="5" required maxlength="5000">{{ $editing ? old('features_text', implode("\n", $plan->features)) : implode("\n", $plan->features) }}</textarea></label>
                <label>Batas jumlah foto<input name="photos" type="number" min="1" max="100000" value="{{ $editing ? old('photos', $plan->limits['photos'] ?? '') : ($plan->limits['photos'] ?? '') }}"></label>
                <p class="form-help">Kosongkan batas foto untuk tanpa batas jumlah.</p>
                <fieldset class="admin-fieldset"><legend>Fitur di dashboard pelanggan</legend><p class="form-help">Centang fitur yang dapat digunakan pelanggan. Daftar manfaat di atas mengatur teks di website.</p>
                    @foreach(['story' => 'Cerita pasangan, dresscode & resepsi', 'custom_music' => 'Unggah musik sendiri', 'video' => 'Unggah video', 'custom_style' => 'Warna/font, turut mengundang & rundown'] as $key => $label)<label class="checkbox-label"><input type="checkbox" name="{{ $key }}" value="1" @checked($editing ? old($key, false) : ($plan->limits[$key] ?? false))>{{ $label }}</label>@endforeach
                </fieldset>
                <label class="checkbox-label"><input type="checkbox" name="is_active" value="1" @checked($editing ? old('is_active', false) : $plan->is_active)>Tampilkan paket di website</label>
                <button class="button" type="submit"><span data-submit-label>Simpan Paket</span></button>
            </form>
        </details>
    @endforeach</div>
    <details class="admin-disclosure" id="ordering-guide-editor" @if(old('_editing_guide')) open @endif>
        <summary><span><strong>Panduan Pemesanan</strong><small>Isi panduan yang dapat dibaca dan dicetak pelanggan</small></span><span class="disclosure-toggle" aria-hidden="true">+</span></summary>
        <form class="form-panel form-stack" method="POST" action="{{ route('admin.ordering-guide.update') }}" data-submit-once data-pending-label="Menyimpan…">
            @csrf @method('PUT')<input type="hidden" name="_editing_guide" value="1">
            <label>Judul panduan<input name="title" value="{{ old('_editing_guide') ? old('title', $orderingGuide['title']) : $orderingGuide['title'] }}" maxlength="150" required></label>
            <label>Pengantar<textarea name="introduction" rows="3" maxlength="1000" required>{{ old('_editing_guide') ? old('introduction', $orderingGuide['introduction']) : $orderingGuide['introduction'] }}</textarea></label>
            <label>Langkah pemesanan (satu langkah per baris)<textarea name="steps_text" rows="8" maxlength="5000" required>{{ old('_editing_guide') ? old('steps_text', $orderingGuide['steps_text']) : $orderingGuide['steps_text'] }}</textarea></label>
            <p class="form-help">Tulis tanpa penomoran dan tanpa HTML. Nomor ditampilkan otomatis; keterangan akses dashboard mengikuti mode pembayaran website.</p>
            <div class="form-actions"><button class="button" type="submit"><span data-submit-label>Simpan Panduan</span></button><a class="text-link" href="{{ route('ordering-guide') }}" target="_blank" rel="noopener">Lihat panduan</a></div>
        </form>
    </details>
</section>
