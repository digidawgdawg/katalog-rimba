@props(['invitation', 'review' => null])
@php
    $coupleName = trim(($invitation->details['bride'] ?? '').' & '.($invitation->details['groom'] ?? ''), ' &');
    $hasReviewErrors = $errors->hasAny(['display_name', 'rating', 'text', 'consent']);
    $displayName = old('display_name', $review?->display_name ?? ($coupleName ?: auth()->user()->name));
    $reviewText = old('text', $review?->text);
@endphp
<section id="review" class="customer-review-section" aria-labelledby="customer-review-title">
    <div class="customer-review-heading"><h2 id="customer-review-title">Ulasan Anda</h2>
        @if($review)<p class="customer-status" data-review-status="{{ $review->status }}">{{ \App\Models\CustomerReview::STATUSES[$review->status] }}</p>@endif
    </div>
    <p id="review-form-help">Bagikan pengalaman Anda menggunakan Rimba. Nama tampil, penilaian, dan ulasan akan muncul di beranda setelah disetujui admin.</p>
    @if($review)<blockquote class="customer-review-copy">{{ $review->text }}</blockquote>@endif
    <details class="customer-review-editor" @if(!$review || $hasReviewErrors) open @endif>
        <summary>{{ $review ? 'Ubah Ulasan' : 'Berikan Ulasan' }}</summary>
        <form method="POST" action="{{ route('reviews.store', $invitation) }}" class="form-stack" data-submit-once data-pending-label="Mengirim ulasan…">
            @csrf
            <label for="review-display-name">Nama tampil</label>
            <input id="review-display-name" name="display_name" value="{{ is_string($displayName) ? $displayName : '' }}" required maxlength="100" aria-describedby="review-name-help{{ $errors->has('display_name') ? ' review-name-error' : '' }}" @error('display_name') aria-invalid="true" @enderror>
            <p id="review-name-help" class="form-help">Gunakan nama yang boleh dilihat pengunjung, misalnya nama pasangan.</p>
            @error('display_name')<span id="review-name-error" class="field-error">{{ $message }}</span>@enderror
            <label for="review-rating">Penilaian Anda</label>
            <select id="review-rating" name="rating" required aria-describedby="review-rating-help{{ $errors->has('rating') ? ' review-rating-error' : '' }}" @error('rating') aria-invalid="true" @enderror>
                <option value="">Pilih jumlah bintang</option>
                @foreach([5 => 'Sangat puas', 4 => 'Puas', 3 => 'Cukup', 2 => 'Kurang puas', 1 => 'Tidak puas'] as $rating => $label)
                    <option value="{{ $rating }}" @selected(old('rating', $review?->rating) == $rating)>{{ $rating }} bintang · {{ $label }}</option>
                @endforeach
            </select>
            <p id="review-rating-help" class="form-help">Pilih 1–5 bintang sesuai pengalaman Anda. Lima bintang berarti sangat puas.</p>
            @error('rating')<span id="review-rating-error" class="field-error">{{ $message }}</span>@enderror
            <label for="review-text">Pengalaman menggunakan Rimba</label>
            <textarea id="review-text" name="text" rows="5" required minlength="10" maxlength="1000" aria-describedby="review-text-help{{ $errors->has('text') ? ' review-text-error' : '' }}" @error('text') aria-invalid="true" @enderror>{{ is_string($reviewText) ? $reviewText : '' }}</textarea>
            <p id="review-text-help" class="form-help">10–1000 karakter. Bagikan pengalaman Anda tanpa mencantumkan data pribadi seperti nomor telepon atau rekening.</p>
            @error('text')<span id="review-text-error" class="field-error">{{ $message }}</span>@enderror
            <label class="checkbox-label" for="review-consent"><input id="review-consent" name="consent" type="checkbox" value="1" required aria-describedby="review-form-help{{ $errors->has('consent') ? ' review-consent-error' : '' }}" @checked(old('consent')) @error('consent') aria-invalid="true" @enderror> Saya setuju nama tampil dan ulasan ini dipublikasikan di beranda setelah disetujui admin.</label>
            @error('consent')<span id="review-consent-error" class="field-error">{{ $message }}</span>@enderror
            @if($review)<p class="form-help">Perubahan ulasan akan diperiksa kembali oleh admin sebelum ditampilkan.</p>@endif
            <button class="button" type="submit"><span data-submit-label>{{ $review ? 'Kirim Perubahan Ulasan' : 'Kirim Ulasan' }}</span></button>
        </form>
    </details>
</section>
