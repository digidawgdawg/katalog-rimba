<?php

namespace App\Http\Controllers;

use App\Auth\BetterAuthService;
use App\Auth\BetterAuthUnavailable;
use App\Models\User;
use App\Services\AdminCustomerActivities;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class GoogleAuthController extends Controller
{
    public function redirect(Request $request): RedirectResponse
    {
        abort_unless(config('services.google.enabled'), 404);
        if (! config('services.google.client_id') || ! config('services.google.client_secret')) {
            return redirect()->route('login')->withErrors(['email' => 'Login Google belum tersedia. Gunakan email dan kata sandi.']);
        }
        $state = Str::random(64);
        $verifier = Str::random(64);
        $request->session()->put(['google_state' => $state, 'google_code_verifier' => $verifier, 'google_started_at' => now()->timestamp]);

        return redirect()->away('https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query([
            'client_id' => config('services.google.client_id'), 'redirect_uri' => $this->callbackUrl(),
            'response_type' => 'code', 'scope' => 'openid email profile', 'state' => $state, 'prompt' => 'select_account',
            'code_challenge' => rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '='), 'code_challenge_method' => 'S256',
        ]));
    }

    public function callback(Request $request, AdminCustomerActivities $activities): RedirectResponse
    {
        abort_unless(config('services.google.enabled'), 404);
        $state = $request->session()->pull('google_state');
        $verifier = $request->session()->pull('google_code_verifier');
        $started = $request->session()->pull('google_started_at');
        if (! is_string($state) || ! is_string($request->query('state')) || ! hash_equals($state, $request->query('state'))
            || ! is_string($verifier) || ! preg_match('/^[a-zA-Z0-9._~-]{43,128}$/D', $verifier)
            || ! is_int($started) || $started > now()->timestamp || now()->timestamp - $started > 600
            || ! is_string($request->query('code')) || $request->query('code') === '' || $request->has('error')
            || ! config('services.google.client_id') || ! config('services.google.client_secret')) {
            return $this->failed();
        }

        try {
            $token = Http::asForm()->withoutRedirecting()->connectTimeout(5)->timeout(15)->post('https://oauth2.googleapis.com/token', ['code' => $request->query('code'), 'code_verifier' => $verifier, 'client_id' => config('services.google.client_id'), 'client_secret' => config('services.google.client_secret'), 'redirect_uri' => $this->callbackUrl(), 'grant_type' => 'authorization_code'])->throw()->json('access_token');
            if (! is_string($token) || $token === '') {
                return $this->failed();
            }
            $profile = Http::withToken($token)->withoutRedirecting()->connectTimeout(5)->timeout(15)->get('https://openidconnect.googleapis.com/v1/userinfo')->throw()->json();
        } catch (ConnectionException|RequestException $exception) {
            return $this->failed();
        }

        if (! is_array($profile) || ($profile['email_verified'] ?? false) !== true
            || ! is_string($profile['sub'] ?? null) || ! preg_match('/^[\x21-\x7E]{1,255}$/D', $profile['sub'])
            || ! is_string($profile['email'] ?? null) || strlen($profile['email']) > 254 || ! filter_var($profile['email'], FILTER_VALIDATE_EMAIL)) {
            return $this->failed();
        }
        $user = User::where('google_id', $profile['sub'])->first();
        if (! $user) {
            $email = Str::lower($profile['email']);
            if (User::where('email', $email)->exists()) {
                return redirect()->route('login')->withErrors(['email' => 'Email sudah memiliki akun. Masuk menggunakan kata sandi atau fitur lupa kata sandi.']);
            }
            $name = is_string($profile['name'] ?? null) && trim($profile['name']) !== '' ? trim($profile['name']) : 'Pelanggan Rimba';
            $user = new User(['name' => Str::limit($name, 100, ''), 'email' => $email, 'password' => Str::random(64)]);
            $user->google_id = $profile['sub'];
            $user->email_verified_at = now();
            try {
                $user->save();
                $activities->recordAccount($user, 'customer_registered');
            } catch (UniqueConstraintViolationException) {
                // Two browsers may finish the same Google sign-up at the same time.
                $user = User::where('google_id', $profile['sub'])->first();
                if (! $user) {
                    return $this->failed();
                }
            }
        }
        if ($user->is_admin) {
            return $this->failed();
        }
        try {
            $betterAuth = app(BetterAuthService::class);
            $ticket = $betterAuth->authenticate('google', $user, $request);
            $betterAuth->attach($user, $request, $ticket);
        } catch (BetterAuthUnavailable) {
            return $this->failed();
        }
        Auth::guard('web')->login($user);
        $request->session()->regenerate();
        $activities->recordAccount($user, 'customer_logged_in');

        return redirect()->intended(route('dashboard'));
    }

    private function callbackUrl(): string
    {
        return config('services.google.redirect') ?: route('google.callback');
    }

    private function failed(): RedirectResponse
    {
        return redirect()->route('login')->withErrors(['email' => 'Login Google tidak berhasil. Silakan coba kembali.']);
    }
}
