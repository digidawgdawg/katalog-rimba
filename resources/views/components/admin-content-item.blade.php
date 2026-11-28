@props(['group', 'index', 'item' => [], 'expanded' => false])
@php
    $item = is_array($item) ? $item : [];
    $titleField = $group === 'faq' ? 'question' : 'name';
    $caption = old('content.'.$group.'.'.$index.'.'.$titleField, $item[$titleField] ?? '');
    $caption = is_string($caption) && trim($caption) !== '' ? $caption : ($group === 'faq' ? 'Pertanyaan baru' : 'Ulasan baru');
@endphp
<details class="content-repeat-item" name="content-item" data-content-item @if($expanded) open @endif>
    <summary><span data-content-item-title>{{ \Illuminate\Support\Str::limit($caption, 80) }}</span><span class="content-item-affordance">Ubah</span></summary>
    <div class="content-item-fields form-stack">
        @if($group === 'faq')
            @if(!config('rimba.payments_enabled') && preg_match('/pembayaran|qris|payment/i', (is_string($item['question'] ?? null) ? $item['question'] : '').' '.(is_string($item['answer'] ?? null) ? $item['answer'] : '')))
                <p class="form-help content-context-note">Pertanyaan tentang pembayaran belum tampil selama pembayaran dinonaktifkan.</p>
            @endif
            <x-admin-content-field :path="'faq.'.$index.'.question'" label="Pertanyaan" :value="$item['question'] ?? ''" :max="200" />
            <x-admin-content-field :path="'faq.'.$index.'.answer'" label="Jawaban" :value="$item['answer'] ?? ''" :multiline="true" />
        @else
            <x-admin-content-field :path="'reviews.'.$index.'.name'" label="Nama pasangan" :value="$item['name'] ?? ''" :max="100" :required="false" />
            <x-admin-content-field :path="'reviews.'.$index.'.text'" label="Ulasan" :value="$item['text'] ?? ''" :max="1000" :multiline="true" :required="false" />
            <div class="content-field">
                <label for="content-reviews-{{ $index }}-rating">Penilaian</label>
                <select id="content-reviews-{{ $index }}-rating" name="content[reviews][{{ $index }}][rating]" @error('content.reviews.'.$index.'.rating') aria-invalid="true" aria-describedby="content-reviews-{{ $index }}-rating-error" @enderror>
                    <option value="">Belum dinilai</option>@foreach(range(1, 5) as $rating)<option value="{{ $rating }}" @selected(old('content.reviews.'.$index.'.rating', $item['rating'] ?? '') == $rating)>{{ $rating }} bintang</option>@endforeach
                </select>
                @error('content.reviews.'.$index.'.rating')<p id="content-reviews-{{ $index }}-rating-error" class="field-error" role="alert">{{ $message }}</p>@enderror
            </div>
        @endif
        <button class="content-remove-item" type="button" data-content-remove hidden>{{ $group === 'faq' ? 'Hapus pertanyaan' : 'Hapus ulasan' }}</button>
    </div>
</details>
