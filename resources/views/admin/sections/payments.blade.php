<section id="payments" class="admin-section">
    <form class="form-panel form-stack admin-narrow-form" method="POST" action="{{ route('admin.payments.account') }}" data-submit-once data-pending-label="Menyimpan…">
        @csrf @method('PUT')
        <p>Rekening ini ditampilkan untuk pesanan transfer manual. Perubahan rekening berlaku untuk pesanan baru; pesanan yang sudah menyimpan rekening tetap menggunakan tujuan semula.</p>
        <label for="payment-bank-name">Nama bank</label>
        <input id="payment-bank-name" name="bank_name" value="{{ old('bank_name', $account['bank_name'] ?? '') }}" required maxlength="100" @error('bank_name') aria-invalid="true" aria-describedby="payment-bank-error" @enderror>
        @error('bank_name')<span id="payment-bank-error" class="field-error">{{ $message }}</span>@enderror
        <label for="payment-account-number">Nomor rekening</label>
        <input id="payment-account-number" name="account_number" value="{{ old('account_number', $account['account_number'] ?? '') }}" required inputmode="numeric" pattern="[0-9]{6,30}" minlength="6" maxlength="30" aria-describedby="payment-account-help{{ $errors->has('account_number') ? ' payment-account-error' : '' }}" @error('account_number') aria-invalid="true" @enderror>
        @error('account_number')<span id="payment-account-error" class="field-error">{{ $message }}</span>@enderror
        <p id="payment-account-help" class="form-help">Masukkan nomor rekening tanpa spasi. Angka nol di awal tetap disimpan.</p>
        <label for="payment-account-holder">Nama pemilik rekening</label>
        <input id="payment-account-holder" name="account_holder" value="{{ old('account_holder', $account['account_holder'] ?? '') }}" required maxlength="150" @error('account_holder') aria-invalid="true" aria-describedby="payment-holder-error" @enderror>
        @error('account_holder')<span id="payment-holder-error" class="field-error">{{ $message }}</span>@enderror
        <label for="payment-instructions">Petunjuk tambahan (opsional)</label>
        <textarea id="payment-instructions" name="instructions" maxlength="1000" rows="4">{{ old('instructions', $account['instructions'] ?? '') }}</textarea>
        <button class="button" type="submit"><span data-submit-label>Simpan Rekening</span></button>
    </form>
    <div class="card-actions"><a class="text-link" href="{{ route('admin.section', ['section' => 'orders', 'payment' => 'awaiting_confirmation']) }}">Periksa konfirmasi pembayaran</a></div>
</section>
