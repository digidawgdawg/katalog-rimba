<x-admin-layout title="Login Admin" :guest="true">
    <div class="admin-access-page">
        <section class="auth-page admin-access" aria-labelledby="admin-login-title">
            <a class="admin-access-brand" href="{{ route('admin.login') }}" aria-label="Rimba Admin">
                <span class="brand"><img src="{{ asset('assets/rimba-wordmark.webp') }}" alt="Rimba" width="150" height="72"></span>
                <span>Admin</span>
            </a>
            <h1 id="admin-login-title">Masuk ke Admin</h1>
            <p>Gunakan akun pengelola Rimba.</p>
            @if(session('status'))
                <p class="auth-status" role="status" aria-atomic="true">{{ session('status') }}</p>
            @endif
            <form class="form-stack" method="POST" action="{{ route('admin.login.store') }}" data-submit-once data-pending-label="Memproses…" aria-labelledby="admin-login-title">
                @csrf
                @foreach(collect($errors->getMessages())->except(['email', 'password', 'code'])->flatten() as $error)
                    <p class="field-error" role="alert">{{ $error }}</p>
                @endforeach
                <div class="auth-field">
                    <label for="admin-email">Email admin</label>
                    <input id="admin-email" type="email" name="email" value="{{ old('email') }}" required maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false" @error('email') aria-invalid="true" aria-describedby="admin-email-error" @enderror>
                    @error('email')<p id="admin-email-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                </div>
                <div class="auth-field">
                    <label for="admin-password">Kata sandi</label>
                    <div class="auth-password">
                        <input id="admin-password" type="password" name="password" required autocomplete="current-password" @error('password') aria-invalid="true" aria-describedby="admin-password-error" @enderror>
                        <button class="password-toggle" type="button" data-password-toggle aria-controls="admin-password" aria-label="Tampilkan kata sandi" data-show-label="Tampilkan" data-hide-label="Sembunyikan" data-show-description="Tampilkan kata sandi" data-hide-description="Sembunyikan kata sandi" hidden>Tampilkan</button>
                    </div>
                    @error('password')<p id="admin-password-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                </div>
                @if($totpRequired)
                    <div class="auth-field">
                        <label for="admin-code">Kode autentikator</label>
                        <input id="admin-code" type="text" name="code" inputmode="numeric" required maxlength="6" autocomplete="one-time-code" @error('code') aria-invalid="true" aria-describedby="admin-code-error" @enderror>
                        @error('code')<p id="admin-code-error" class="field-error" role="alert">{{ $message }}</p>@enderror
                    </div>
                @endif
                <button class="button" type="submit"><span data-submit-label aria-live="polite">Masuk</span></button>
            </form>
        </section>
    </div>
</x-admin-layout>
