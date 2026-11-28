<section id="contacts" class="admin-section"><form class="form-panel form-stack admin-narrow-form" method="POST" action="{{ route('admin.contacts') }}" data-submit-once data-pending-label="Menyimpan…">
    @csrf @method('PUT')
    <label>WhatsApp layanan<input name="whatsapp" value="{{ old('whatsapp', $contacts['whatsapp'] ?? '') }}" inputmode="numeric" maxlength="16" aria-describedby="whatsapp-format"></label>
    <p id="whatsapp-format" class="form-help">Gunakan kode negara, contoh 6281234567890, tanpa tanda + atau spasi.</p>
    <label>Username Instagram<input name="instagram" value="{{ old('instagram', $contacts['instagram'] ?? '') }}" maxlength="64"></label>
    <label>Username TikTok<input name="tiktok" value="{{ old('tiktok', $contacts['tiktok'] ?? '') }}" maxlength="64"></label>
    <p class="form-help">Isi username tanpa @. Kosongkan kolom untuk menyembunyikan tautannya.</p>
    <button class="button" type="submit"><span data-submit-label>Simpan Kontak</span></button>
</form></section>
