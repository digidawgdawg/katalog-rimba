<?php

namespace App\Http\Middleware;

use App\Auth\AdminTotp;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminAuthenticated
{
    public function __construct(private AdminTotp $totp) {}

    public function handle(Request $request, Closure $next): Response
    {
        $guard = Auth::guard('admin');
        $user = $guard->user()?->fresh();
        if ($user) {
            $guard->setUser($user);
        }
        $lastActivity = $request->session()->get('admin_last_activity');
        $expired = $lastActivity !== null && now()->timestamp - (int) $lastActivity >= config('rimba.admin_idle_minutes') * 60;
        if (! $user || ! $user->is_admin || ! $user->hasVerifiedEmail() || $expired || ! $this->totp->sessionIsVerified($user, $request->session())) {
            if ($request->routeIs('admin.notifications.feed')) {
                abort(401);
            }
            if ($guard->check()) {
                $guard->logoutCurrentDevice();
                $request->session()->forget(['admin_last_activity', 'password_hash_admin', 'admin_mfa_pending', 'admin_mfa_verified', 'admin_mfa_recovery_codes', AdminTotp::SessionKey]);
                $request->session()->regenerate(true);
            }
            if ($request->expectsJson()) {
                abort(401);
            }

            return $expired
                ? redirect()->route('admin.login')->with('status', 'Sesi admin berakhir karena tidak ada aktivitas. Silakan masuk kembali.')
                : redirect()->route('admin.login');
        }
        if (! $request->routeIs('admin.notifications.feed')) {
            $request->session()->put('admin_last_activity', now()->timestamp);
        }
        Auth::shouldUse('admin');
        $response = $next($request);
        $response->headers->set('Cache-Control', 'no-store, private');

        return $response;
    }
}
