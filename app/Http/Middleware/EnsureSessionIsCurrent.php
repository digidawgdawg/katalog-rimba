<?php

namespace App\Http\Middleware;

use App\Auth\AdminTotp;
use App\Auth\BetterAuthService;
use App\Auth\BetterAuthStore;
use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Session\Middleware\AuthenticateSession;
use Symfony\Component\HttpFoundation\Response;

class EnsureSessionIsCurrent extends AuthenticateSession
{
    public function handle(mixed $request, Closure $next): Response
    {
        $this->auth->shouldUse($request->is('admin', 'admin/*') ? 'admin' : 'web');
        if (! $request->is('admin', 'admin/*') && ! $request->routeIs('logout') && $request->hasSession()
            && ($user = $request->user('web')) && $request->session()->has($this->auth->guard('web')->getName())) {
            // Use current account state even when the guard was already resolved earlier in this request.
            $user = $user->fresh();
            if (! $user || $user->is_admin) {
                $this->logout($request);
            }
            $this->auth->guard('web')->setUser($user);
            $ticket = $request->session()->get('better_auth_ticket') ?? $request->cookie(config('better_auth.cookie'));
            try {
                $valid = is_string($ticket) && app(BetterAuthStore::class)->validFor($user, $ticket);
            } catch (\Throwable) {
                $valid = false;
            }
            if (! $valid) {
                $this->logout($request);
            }
            $request->session()->put('better_auth_ticket', $ticket);
        }

        return tap(parent::handle($request, $next), function () use ($request): void {
            if ($request->hasSession() && $request->user()?->getAuthPassword()) {
                $this->storePasswordHashInSession($request);
            }
        });
    }

    protected function logout(mixed $request): void
    {
        if ($request->routeIs('admin.notifications.feed')) {
            throw new AuthenticationException('Unauthenticated.', ['admin'], route('admin.login'));
        }
        $guard = $this->auth->getDefaultDriver();
        if ($guard === 'web') {
            app(BetterAuthService::class)->logout($request);
        }
        $this->guard()->logoutCurrentDevice();
        $request->session()->forget('password_hash_'.$guard);
        if ($guard === 'admin') {
            $request->session()->forget(['admin_last_activity', 'admin_mfa_pending', 'admin_mfa_verified', 'admin_mfa_recovery_codes', AdminTotp::SessionKey]);
        }
        $request->session()->regenerate(true);

        throw new AuthenticationException('Unauthenticated.', [$guard], route($guard === 'admin' ? 'admin.login' : 'login'));
    }
}
