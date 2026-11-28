<?php

namespace App\Http\Controllers;

use App\Rules\PasswordInput;
use Illuminate\Auth\Events\Failed;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    public function create(): View|RedirectResponse
    {
        $admin = Auth::guard('admin')->user()?->fresh();
        if ($admin?->is_admin && $admin->hasVerifiedEmail()) {
            return redirect()->route('admin.index');
        }

        return view('admin.login');
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email', 'max:254'],
            'password' => ['required', 'string', new PasswordInput(4096)],
        ]);
        $data['email'] = Str::lower(trim($data['email']));
        $guard = Auth::guard('admin');

        if (! $guard->validate($data + ['is_admin' => true]) || ! $guard->getLastAttempted()?->hasVerifiedEmail()) {
            event(new Failed('admin', $guard->getLastAttempted(), $data));
            throw ValidationException::withMessages(['email' => 'Email atau kata sandi admin tidak sesuai.']);
        }
        $user = $guard->getLastAttempted();
        $guard->getProvider()->rehashPasswordIfRequired($user, $data);
        $request->session()->forget(['admin_last_activity', 'password_hash_admin', 'admin_mfa_pending', 'admin_mfa_verified', 'admin_mfa_recovery_codes']);
        $guard->login($user);
        $request->session()->regenerate(true);
        $request->session()->put('admin_last_activity', now()->timestamp);

        return redirect()->route('admin.index');
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('admin')->logout();
        $request->session()->forget(['admin_last_activity', 'password_hash_admin', 'admin_mfa_pending', 'admin_mfa_verified', 'admin_mfa_recovery_codes']);
        $request->session()->regenerate(true);

        return redirect()->route('admin.login');
    }
}
