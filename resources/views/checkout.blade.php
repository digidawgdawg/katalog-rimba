<x-layout :title="__('Checkout')" :text-morph="false">
<section class="container section checkout-page">
    <div class="page-heading"><h1>{{ __('Lengkapi pesanan') }}</h1><p>{{ __('Lengkapi informasi awal Anda.') }} {{ __(config('rimba.payments_enabled') ? 'Isi undangan dapat dilengkapi melalui dashboard setelah pembayaran.' : 'Setelah disimpan, Anda dapat langsung melanjutkan ke dashboard dan editor.') }}</p></div>
    @if($selectedPlan && $selectedTheme)
    @if(config('rimba.payment_method') !== 'manual_transfer' && \App\Services\DemoPayments::enabled())<p class="payment-demo-notice"><strong>SIMULASI PEMBAYARAN</strong><br>Tidak ada uang yang dipindahkan. Setelah checkout Anda dapat mencoba konfirmasi transfer dan aktivasi dashboard.</p>@endif
    @php
        $summaryPlan = $plans->firstWhere('id', old('plan_id', $selectedPlan->id)) ?? $selectedPlan;
        $summaryTheme = $themes->firstWhere('id', old('theme_id', $selectedTheme->id)) ?? $selectedTheme;
    @endphp
    <form method="POST" action="{{ route('checkout.store') }}" class="checkout-grid" data-submit-once data-pending-label="{{ __('Menyimpan undangan…') }}">
        @csrf
        <div class="form-panel"><h2>{{ __('Detail Acara') }}</h2><div class="form-stack">
            <label for="checkout-bride">{{ __('Nama mempelai wanita') }}</label>
            <input id="checkout-bride" name="bride" value="{{ old('bride') }}" required maxlength="100" @error('bride') aria-invalid="true" aria-describedby="bride-error" @enderror>
            @error('bride')<span id="bride-error" class="field-error">{{ $message }}</span>@enderror

            <label for="checkout-groom">{{ __('Nama mempelai pria') }}</label>
            <input id="checkout-groom" name="groom" value="{{ old('groom') }}" required maxlength="100" @error('groom') aria-invalid="true" aria-describedby="groom-error" @enderror>
            @error('groom')<span id="groom-error" class="field-error">{{ $message }}</span>@enderror

            <label for="checkout-date">{{ __('Tanggal pernikahan') }}</label>
            <input id="checkout-date" type="date" name="date" value="{{ old('date') }}" min="{{ date('Y-m-d') }}" data-event-date @error('date') aria-invalid="true" aria-describedby="date-error" @enderror>
            @error('date')<span id="date-error" class="field-error">{{ $message }}</span>@enderror
            <label class="checkbox-label"><input type="checkbox" name="date_undetermined" value="1" @checked(old('date_undetermined')) data-undetermined> {{ __('Tanggal belum ditentukan') }}</label>
            @error('date_undetermined')<span class="field-error">{{ $message }}</span>@enderror

            <label for="checkout-title">{{ __('Judul undangan') }}</label>
            <input id="checkout-title" name="title" value="{{ old('title') }}" placeholder="{{ __('Pernikahan Sari & Liber') }}" required maxlength="150" @error('title') aria-invalid="true" aria-describedby="title-error" @enderror>
            @error('title')<span id="title-error" class="field-error">{{ $message }}</span>@enderror

            <label for="checkout-slug">{{ __('Link undangan') }}</label>
            <input id="checkout-slug" name="slug" value="{{ old('slug') }}" placeholder="sari-liber" pattern="[a-z0-9]+(-[a-z0-9]+)*" required maxlength="80" aria-describedby="slug-help{{ $errors->has('slug') ? ' slug-error' : '' }}" @error('slug') aria-invalid="true" @enderror>
            @error('slug')<span id="slug-error" class="field-error">{{ $message }}</span>@enderror
            <p id="slug-help" class="form-help">{{ url('/u') }}/<strong>{{ __('link-pilihan-anda') }}</strong><br>{{ __('Gunakan huruf kecil, angka, dan tanda hubung.') }}</p>

            <label for="checkout-whatsapp">{{ __('Nomor WhatsApp') }}</label>
            <input id="checkout-whatsapp" name="whatsapp" type="tel" value="{{ old('whatsapp') }}" placeholder="6281234567890" required maxlength="17" autocomplete="tel" @error('whatsapp') aria-invalid="true" aria-describedby="whatsapp-error" @enderror>
            @error('whatsapp')<span id="whatsapp-error" class="field-error">{{ $message }}</span>@enderror

            <label for="checkout-theme">{{ __('Tema pilihan') }}</label>
            <select id="checkout-theme" name="theme_id" data-theme-select @error('theme_id') aria-invalid="true" aria-describedby="theme-error" @enderror>
                @foreach($themes as $theme)<option value="{{ $theme->id }}" data-name="{{ $theme->name }}" @selected(old('theme_id', $selectedTheme->id) == $theme->id)>{{ $theme->name }} — {{ __($theme->category) }}</option>@endforeach
            </select>
            @error('theme_id')<span id="theme-error" class="field-error">{{ $message }}</span>@enderror

            <label for="checkout-plan">{{ __('Paket pilihan') }}</label>
            <select id="checkout-plan" name="plan_id" data-plan-select aria-describedby="plan-help{{ $errors->has('plan_id') ? ' plan-error' : '' }}" @error('plan_id') aria-invalid="true" @enderror>
                @foreach($plans as $plan)
                    <option value="{{ $plan->id }}" data-name="{{ $plan->name }}" data-price="{{ number_format($plan->price, 0, ',', '.') }}" data-duration="{{ $plan->duration_years ? __('Aktif :years tahun sejak terbit', ['years' => $plan->duration_years]) : __('Masa aktif selamanya') }}" data-photos="{{ __(':count foto', ['count' => $plan->limits['photos'] ?? __('Tanpa batas')]) }}" @selected(old('plan_id', $selectedPlan->id) == $plan->id)>{{ $plan->name }}@if(config('rimba.payments_enabled')) — Rp{{ number_format($plan->price, 0, ',', '.') }}@endif</option>
                @endforeach
            </select>
            @error('plan_id')<span id="plan-error" class="field-error">{{ $message }}</span>@enderror
            <p id="plan-help" class="form-help">{{ __('Paket dapat diganti sebelum membuat pesanan.') }}</p>
        </div></div>

        <div class="checkout-side"><aside class="order-summary">
            <p class="eyebrow">YOUR INVITATION</p><h2>{{ __('Ringkasan undangan') }}</h2>
            <div class="checkout-selection" aria-live="polite" aria-atomic="true">
                <div class="summary-row"><span>{{ __('Paket pilihan') }}</span><strong data-summary-plan>{{ $summaryPlan->name }}</strong></div>
                <div class="summary-row"><span>{{ __('Tema pilihan') }}</span><strong data-summary-theme>{{ $summaryTheme->name }}</strong></div>
                <p data-summary-duration>{{ $summaryPlan->duration_years ? __('Aktif :years tahun sejak terbit', ['years' => $summaryPlan->duration_years]) : __('Masa aktif selamanya') }}</p>
                <p data-summary-photos>{{ __(':count foto', ['count' => $summaryPlan->limits['photos'] ?? __('Tanpa batas')]) }}</p>
                @if(config('rimba.payments_enabled'))<div class="summary-row summary-total"><strong>Total</strong><strong>Rp<span data-checkout-total>{{ number_format($summaryPlan->price, 0, ',', '.') }}</span></strong></div>@endif
            </div>
            <div class="summary-row"><span>{{ __('Email akun') }}</span><span>{{ auth()->user()->email }}</span></div>
            <p class="form-help">{{ __('Satu akun untuk satu undangan. Paket tidak dapat di-upgrade setelah pemesanan.') }}</p>
            @if(config('rimba.payments_enabled'))
                <p class="form-help">{{ __('Masa aktif dimulai saat undangan pertama kali diterbitkan. Pembayaran akan dilanjutkan pada halaman berikutnya.') }}</p>
                @if(config('rimba.payment_method') === 'manual_transfer')
                    <div class="summary-row"><span>{{ __('Metode pembayaran') }}</span><span>Transfer langsung ke rekening</span></div>
                    <p class="form-help">Transfer sesuai total pesanan, lalu kirim bukti melalui halaman pembayaran. Akses editor aktif setelah admin menyetujui pembayaran.</p>
                @else
                    <div class="summary-row"><span>{{ __('Metode pembayaran') }}</span><span>Transfer bank · Virtual Account {{ strtoupper(config('services.midtrans.bank')) }}{{ \App\Services\DemoPayments::enabled() ? ' (simulasi)' : '' }}</span></div>
                    <p class="form-help">{{ __('Konfirmasi otomatis setelah dana masuk. Dashboard dan editor undangan langsung aktif setelah pembayaran berhasil.') }}</p>
                @endif
            @else
                <p class="form-help">{{ __('Anda dapat mencoba dashboard dan mengedit undangan tanpa melakukan pembayaran terlebih dahulu.') }}</p>
            @endif
        </aside>
        <div class="checkout-submit-area"><button class="button checkout-submit" type="submit"><span data-submit-label>{{ __(config('rimba.payments_enabled') ? 'Lanjutkan ke Pembayaran' : 'Lanjutkan ke Dashboard') }}</span><span aria-hidden="true">↗</span></button></div></div>
    </form>
    @else<div class="empty-state"><h2>{{ __('Pemesanan belum tersedia.') }}</h2><p>{{ __('Tema dan paket sedang disiapkan.') }}</p></div>@endif
</section>
</x-layout>
