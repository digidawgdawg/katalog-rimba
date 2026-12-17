@php($googleReady = config('services.google.enabled') && filled(config('services.google.client_id')) && filled(config('services.google.client_secret')))
@push('metadata')
    @if($googleReady)
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&display=swap">
    @endif
    <link rel="stylesheet" href="{{ asset('assets/google-auth.css') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/google-auth.css')) }}">
@endpush
<div class="auth-social" data-text-morph-ignore>
    <p class="auth-method-separator">{{ __('atau lanjutkan dengan') }}</p>
    @if($googleReady)
        <a class="google-signin" href="{{ route('google.redirect') }}" data-google-login>
            <span class="google-signin-mark" aria-hidden="true"></span>
            <span>{{ __('Lanjutkan dengan Google') }}</span>
        </a>
    @else
        <button class="google-signin" type="button" disabled aria-describedby="google-login-status" data-google-login data-google-login-unavailable>
            <span class="google-signin-mark" aria-hidden="true"></span>
            <span>{{ __('Lanjutkan dengan Google') }}</span>
        </button>
        <p id="google-login-status" class="google-signin-status">{{ __('Google belum tersedia. Silakan gunakan email.') }}</p>
    @endif
</div>
