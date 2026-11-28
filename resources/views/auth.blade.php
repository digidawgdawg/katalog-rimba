<x-layout
    title="{{ __(['login' => 'Masuk', 'register' => 'Buat Akun', 'forgot' => 'Lupa Kata Sandi', 'reset' => 'Atur Kata Sandi', 'verify' => 'Verifikasi Email'][$mode]) }}"
    :customer-auth="in_array($mode, ['login', 'register', 'verify'])"
    :auth-card="in_array($mode, ['login', 'register'])"
    :text-morph="!in_array($mode, ['login', 'register'])"
>
    @if(in_array($mode, ['login', 'register']))
        <section class="auth-page customer-access auth-library" aria-labelledby="customer-auth-title" data-text-morph-ignore>
            <div class="auth-library-card">
                <div class="auth-library-panel">
                    <header class="auth-library-heading">
                        <a class="auth-library-brand" href="{{ route('home') }}" aria-label="{{ __('Rimba beranda') }}">
                            <span class="auth-library-brand-mark" aria-hidden="true"><img src="{{ asset('assets/rimba-wordmark.webp') }}" alt="" width="150" height="72"></span>
                        </a>
                        <h1 id="customer-auth-title">{{ __($mode === 'register' ? 'Buat Akun Rimba' : 'Masuk ke Rimba') }}</h1>
                        <p>{{ __($mode === 'register' ? 'Mulai merangkai undangan Anda.' : 'Lanjutkan mengelola undangan Anda.') }}</p>
                    </header>
                    @if(session('status'))
                        <p class="auth-status" role="status" aria-atomic="true">{{ session('status') }}</p>
                    @endif
                    <form method="POST" action="{{ route($mode === 'register' ? 'register.store' : 'login.store') }}" class="form-stack" data-submit-once data-pending-label="{{ __($mode === 'register' ? 'Membuat akun…' : 'Memproses…') }}" aria-labelledby="customer-auth-title">
                        @csrf
                        @foreach(collect($errors->getMessages())->except($mode === 'register' ? ['name', 'email', 'password', 'password_confirmation'] : ['email', 'password'])->flatten() as $error)
                            <p class="field-error" role="alert">{{ $error }}</p>
                        @endforeach
                        @if($mode === 'register')
                            <div class="auth-field">
                                <label for="customer-name">{{ __('Nama lengkap') }}</label>
                                <input id="customer-name" name="name" value="{{ old('name') }}" required maxlength="100" autocomplete="name" @error('name') aria-invalid="true" aria-describedby="name-error" @enderror>
                                @error('name')<p id="name-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                            </div>
                        @endif
                        <div class="auth-field">
                            <label for="customer-email">{{ __('Email') }}</label>
                            <input id="customer-email" type="email" name="email" value="{{ old('email') }}" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" @error('email') aria-invalid="true" aria-describedby="email-error" @enderror>
                            @error('email')<p id="email-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                        </div>
                        <div class="auth-field">
                            <div class="auth-label-row">
                                <label for="customer-password">{{ __('Kata sandi') }}</label>
                                @if($mode === 'login')<a href="{{ route('password.request') }}">{{ __('Lupa kata sandi?') }}</a>@endif
                            </div>
                            <div class="auth-password">
                                <input id="customer-password" type="password" name="password" required autocomplete="{{ $mode === 'register' ? 'new-password' : 'current-password' }}"
                                    @if($mode === 'register') minlength="10" aria-describedby="password-help{{ $errors->has('password') ? ' password-error' : '' }}"
                                    @elseif($errors->has('password')) aria-describedby="password-error" @endif
                                    @error('password') aria-invalid="true" @enderror>
                                <button class="password-toggle" type="button" data-password-toggle aria-controls="customer-password" aria-label="{{ __('Tampilkan kata sandi') }}" data-show-label="{{ __('Tampilkan') }}" data-hide-label="{{ __('Sembunyikan') }}" data-show-description="{{ __('Tampilkan kata sandi') }}" data-hide-description="{{ __('Sembunyikan kata sandi') }}" hidden>{{ __('Tampilkan') }}</button>
                            </div>
                            @if($mode === 'register')<p id="password-help" class="form-help">{{ __('Minimal 10 karakter, mengandung huruf dan angka.') }}</p>@endif
                            @error('password')<p id="password-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                        </div>
                        @if($mode === 'register')
                            <div class="auth-field">
                                <label for="customer-password-confirmation">{{ __('Ulangi kata sandi') }}</label>
                                <div class="auth-password">
                                    <input id="customer-password-confirmation" type="password" name="password_confirmation" required autocomplete="new-password" @error('password_confirmation') aria-invalid="true" aria-describedby="confirmation-error" @enderror>
                                    <button class="password-toggle" type="button" data-password-toggle aria-controls="customer-password-confirmation" aria-label="{{ __('Tampilkan konfirmasi kata sandi') }}" data-show-label="{{ __('Tampilkan') }}" data-hide-label="{{ __('Sembunyikan') }}" data-show-description="{{ __('Tampilkan konfirmasi kata sandi') }}" data-hide-description="{{ __('Sembunyikan konfirmasi kata sandi') }}" hidden>{{ __('Tampilkan') }}</button>
                                </div>
                                @error('password_confirmation')<p id="confirmation-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                            </div>
                        @else
                            <label class="checkbox-label"><input type="checkbox" name="remember" value="1" @checked(old('remember'))>{{ __('Tetap masuk pada perangkat ini') }}</label>
                        @endif
                        <button class="button" type="submit"><span data-submit-label aria-live="polite">{{ __($mode === 'register' ? 'Buat Akun' : 'Masuk') }}</span></button>
                    </form>
                    <x-google-sign-in />
                    <div class="auth-links"><a class="text-link" href="{{ route($mode === 'register' ? 'login' : 'register') }}">{{ __($mode === 'register' ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar') }}</a></div>
                </div>
                <div class="auth-library-media" aria-hidden="true">
                    <img src="{{ $authPhotoUrl ?? asset('assets/hero-couple.webp') }}" width="1672" height="941" alt="" loading="lazy" decoding="async">
                </div>
            </div>
        </section>
        @push('metadata')
            <link rel="stylesheet" href="{{ asset('assets/customer-auth.css') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/customer-auth.css')) }}">
        @endpush
    @elseif($mode === 'verify')
        <section class="auth-page customer-access verification-access" aria-labelledby="customer-verification-title">
            <h1 id="customer-verification-title">{{ __('Verifikasi email Anda') }}</h1>
            <p>{{ __('Buka tautan verifikasi pada email agar Anda dapat melanjutkan pemesanan.') }}</p>
            @if(session('status'))<p class="auth-status" role="status" aria-atomic="true">{{ session('status') }}</p>@endif
            @foreach($errors->all() as $error)<p class="field-error" role="alert">{{ $error }}</p>@endforeach
            <div class="verification-email"><p>{{ __('Alamat email akun Anda') }}</p><strong>{{ auth('web')->user()->email }}</strong></div>
            <form method="POST" action="{{ route('verification.send') }}" class="form-stack" data-submit-once data-pending-label="{{ __('Mengirim…') }}">
                @csrf
                <button class="button" type="submit"><span data-submit-label aria-live="polite">{{ __('Kirim Ulang Email Verifikasi') }}</span></button>
            </form>
            <p class="verification-help">{{ __('Belum menerima email? Periksa folder spam sebelum mengirim ulang.') }}</p>
            <div class="auth-links verification-links"><a class="text-link" href="{{ route('verification.notice') }}">{{ __('Periksa status verifikasi') }}</a></div>
            <form class="verification-signout" method="POST" action="{{ route('logout') }}">@csrf<button type="submit">{{ __('Keluar dan gunakan akun lain') }}</button></form>
        </section>
    @else
        <div class="auth-page">
            <p class="eyebrow">YOUR STORY STARTS HERE</p>
            <h1>{{ __($mode === 'forgot' ? 'Kembali ke cerita Anda.' : 'Kata sandi baru.') }}</h1>
            <p>{{ __('Satu akun untuk merangkai dan mengelola hari istimewa Anda.') }}</p>
            <form method="POST" action="{{ route($mode === 'forgot' ? 'password.email' : 'password.update') }}" class="form-stack">
                @csrf
                <label>{{ __('Email') }}
                    <input type="email" name="email" value="{{ old('email', request('email')) }}" required maxlength="254" autocomplete="email" @error('email') aria-invalid="true" aria-describedby="email-error" @enderror>
                    @error('email')<span id="email-error" class="field-error">{{ $message }}</span>@enderror
                </label>
                @if($mode === 'reset')
                    <label>{{ __('Kata sandi') }}
                        <input type="password" name="password" required minlength="10" autocomplete="new-password" aria-describedby="password-help{{ $errors->has('password') ? ' password-error' : '' }}" @error('password') aria-invalid="true" @enderror>
                        @error('password')<span id="password-error" class="field-error">{{ $message }}</span>@enderror
                    </label>
                    <p id="password-help" class="form-help">{{ __('Minimal 10 karakter, mengandung huruf dan angka.') }}</p>
                    <label>{{ __('Ulangi kata sandi') }}
                        <input type="password" name="password_confirmation" required autocomplete="new-password" @error('password_confirmation') aria-invalid="true" aria-describedby="confirmation-error" @enderror>
                        @error('password_confirmation')<span id="confirmation-error" class="field-error">{{ $message }}</span>@enderror
                    </label>
                    <input type="hidden" name="token" value="{{ request()->route('token') }}">
                @endif
                <button class="button" type="submit">{{ __($mode === 'forgot' ? 'Kirim Tautan Pemulihan' : 'Simpan Kata Sandi') }} <span aria-hidden="true">↗</span></button>
            </form>
            <div class="auth-links"><a class="text-link" href="{{ route('login') }}">{{ __('Kembali ke halaman masuk') }}</a></div>
        </div>
    @endif
</x-layout>
