<x-customer-workspace :title="__('Akun')">
    <section class="customer-account">
        <div class="customer-page-heading">
            <h1>{{ __('Akun Anda') }}</h1>
            <p>{{ __('Kelola nama dan kata sandi yang Anda gunakan untuk masuk ke Rimba.') }}</p>
        </div>
        <div class="customer-account-grid">
            <section class="customer-account-panel" aria-labelledby="account-profile-title">
                <h2 id="account-profile-title">{{ __('Profil') }}</h2>
                <form method="POST" action="{{ route('account.profile') }}" class="form-stack" data-submit-once>
                    @csrf @method('PUT')
                    <div class="customer-account-field">
                        <label for="account-name">{{ __('Nama') }}</label>
                        <input id="account-name" name="name" value="{{ old('name', $user->name) }}" required maxlength="100" autocomplete="name"
                            @error('name') aria-invalid="true" aria-describedby="account-name-error" @enderror>
                        @error('name')<p id="account-name-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                    </div>
                    <button type="submit" class="button">{{ __('Simpan nama') }}</button>
                </form>
                <dl class="customer-account-facts">
                    <div>
                        <dt>{{ __('Email') }}</dt>
                        <dd>
                            <span class="customer-account-email">{{ $user->email }}</span>
                            <span class="customer-account-badge" data-state="{{ $user->hasVerifiedEmail() ? 'done' : 'attention' }}">{{ __($user->hasVerifiedEmail() ? 'Terverifikasi' : 'Belum diverifikasi') }}</span>
                        </dd>
                    </div>
                    @if($user->google_id)
                        <div><dt>{{ __('Masuk dengan') }}</dt><dd>{{ __('Terhubung dengan akun Google') }}</dd></div>
                    @endif
                </dl>
                @unless($user->hasVerifiedEmail())
                    <form method="POST" action="{{ route('verification.send') }}" class="customer-account-inline-form">
                        @csrf
                        <p class="form-help">{{ __('Verifikasi email diperlukan sebelum memesan undangan.') }}</p>
                        <button type="submit" class="button button-outline">{{ __('Kirim ulang email verifikasi') }}</button>
                    </form>
                @endunless
                <p class="form-help">{{ __('Email dipakai untuk masuk dan menerima struk. Untuk mengganti alamat email, hubungi admin Rimba.') }}</p>
            </section>

            <section class="customer-account-panel" aria-labelledby="account-password-title">
                <h2 id="account-password-title">{{ __('Kata sandi') }}</h2>
                @if($user->google_id)
                    <p class="form-help">{{ __('Jika Anda selalu masuk dengan Google dan belum pernah membuat kata sandi, keluar lalu gunakan "Lupa kata sandi?" di halaman masuk untuk membuatnya.') }}</p>
                @endif
                <form method="POST" action="{{ route('account.password') }}" class="form-stack" data-submit-once>
                    @csrf @method('PUT')
                    <div class="customer-account-field">
                        <label for="account-current-password">{{ __('Kata sandi saat ini') }}</label>
                        <input id="account-current-password" type="password" name="current_password" required autocomplete="current-password"
                            @error('current_password') aria-invalid="true" aria-describedby="account-current-password-error" @enderror>
                        @error('current_password')<p id="account-current-password-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                    </div>
                    <div class="customer-account-field">
                        <label for="account-new-password">{{ __('Kata sandi baru') }}</label>
                        <input id="account-new-password" type="password" name="password" required minlength="10" autocomplete="new-password"
                            aria-describedby="account-password-help{{ $errors->has('password') ? ' account-password-error' : '' }}" @error('password') aria-invalid="true" @enderror>
                        <p id="account-password-help" class="form-help">{{ __('Minimal 10 karakter, mengandung huruf dan angka.') }}</p>
                        @error('password')<p id="account-password-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                    </div>
                    <div class="customer-account-field">
                        <label for="account-password-confirmation">{{ __('Ulangi kata sandi baru') }}</label>
                        <input id="account-password-confirmation" type="password" name="password_confirmation" required minlength="10" autocomplete="new-password">
                    </div>
                    <p class="form-help">{{ __('Setelah diganti, perangkat lain yang masih masuk akan otomatis keluar. Perangkat ini tetap masuk.') }}</p>
                    <button type="submit" class="button">{{ __('Ganti kata sandi') }}</button>
                </form>
            </section>
        </div>
    </section>
</x-customer-workspace>
