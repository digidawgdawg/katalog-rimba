@if(session('status') || $errors->any())
    <div class="notification-stack {{ $errors->any() ? 'has-errors' : '' }}">
        @if(session('status'))
            <div class="notification" data-notification @if(request()->routeIs('invitations.*')) data-auto-dismiss="5000" @endif role="status" aria-atomic="true">
                <svg class="notification-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/></svg>
                <div class="notification-content"><p>{{ session('status') }}</p></div>
                <button class="notification-close" type="button" data-dismiss-notification aria-label="{{ __('Tutup pemberitahuan') }}" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
            </div>
        @endif
        @if($errors->any())
            <div class="notification notification-error" data-notification @if(request()->routeIs('invitations.*')) data-auto-dismiss="5000" @endif role="alert">
                <svg class="notification-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16v1"/></svg>
                <div class="notification-content"><strong>{{ __('Periksa kembali isian Anda.') }}</strong><ul>@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div>
                <button class="notification-close" type="button" data-dismiss-notification aria-label="{{ __('Tutup pesan kesalahan') }}" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
            </div>
        @endif
    </div>
@endif
