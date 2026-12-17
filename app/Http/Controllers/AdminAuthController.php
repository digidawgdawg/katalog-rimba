<?php

namespace App\Http\Controllers;

use App\Auth\AdminTotp;
use App\Rules\PasswordInput;
use Illuminate\Auth\Events\Failed;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    public function create(Request $request, AdminTotp $totp): View|RedirectResponse
    {
        $admin = Auth::guard('admin')->user()?->fresh();
        if ($admin?->is_admin && $admin->hasVerifiedEmail() && $totp->sessionIsVerified($admin, $request->session())) {
            return redirect()->route('admin.index');
        }

        return view('admin.login', ['totpRequired' => $totp->required()]);
    }

    public function store(Request $request, AdminTotp $totp): RedirectResponse
    {
        $totpRequired = $totp->required();
        $data = $request->validate([
            'email' => ['required', 'string', 'email', 'max:254'],
            'password' => ['required', 'string', new PasswordInput(4096)],
            'code' => [Rule::excludeIf(! $totpRequired), 'required', 'string', 'regex:/\A[0-9]{6}\z/'],
        ], ['code.required' => 'Masukkan kode dari aplikasi autentikator.', 'code.regex' => 'Masukkan kode autentikator 6 digit.']);
        $data['email'] = Str::lower(trim($data['email']));
        $credentials = ['email' => $data['email'], 'password' => $data['password']];
        $guard = Auth::guard('admin');

        if (! $guard->validate($credentials + ['is_admin' => true]) || ! $guard->getLastAttempted()?->hasVerifiedEmail()
            || ($totpRequired && ! $totp->consume($guard->getLastAttempted(), $data['code']))) {
            event(new Failed('admin', $guard->getLastAttempted(), $credentials));
            throw ValidationException::withMessages(['email' => $totpRequired
                ? 'Email, kata sandi, atau kode autentikator admin tidak sesuai.' : 'Email atau kata sandi admin tidak sesuai.']);
        }
        $user = $guard->getLastAttempted();
        $guard->getProvider()->rehashPasswordIfRequired($user, $credentials);
        $request->session()->forget(['admin_last_activity', 'password_hash_admin', 'admin_mfa_pending', 'admin_mfa_verified', 'admin_mfa_recovery_codes', AdminTotp::SessionKey]);
        $guard->login($user);
        $request->session()->regenerate(true);
        $request->session()->put('admin_last_activity', now()->timestamp);
        if ($totpRequired) {
            $request->session()->put(AdminTotp::SessionKey, $totp->sessionFingerprint($user));
        }

        return redirect()->route('admin.index');
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('admin')->logout();
        $request->session()->forget(['admin_last_activity', 'password_hash_admin', 'admin_mfa_pending', 'admin_mfa_verified', 'admin_mfa_recovery_codes', AdminTotp::SessionKey]);
        $request->session()->regenerate(true);

        return redirect()->route('admin.login');
    }
}
