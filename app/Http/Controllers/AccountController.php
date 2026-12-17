<?php

namespace App\Http\Controllers;

use App\Auth\BetterAuthStore;
use App\Http\Requests\UpdateAccountPasswordRequest;
use App\Http\Requests\UpdateAccountProfileRequest;
use App\Notifications\PasswordChanged;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class AccountController extends Controller
{
    public function show(Request $request): View
    {
        return view('account', ['user' => $request->user()]);
    }

    public function updateProfile(UpdateAccountProfileRequest $request): RedirectResponse
    {
        $request->user()->update(['name' => $request->validated('name')]);

        return redirect()->route('account')->with('status', 'Nama Anda sudah diperbarui.');
    }

    /**
     * Change the password while keeping this browser signed in. Every other session was bound to the old password hash,
     * so it stops being valid as soon as the new hash is saved.
     */
    public function updatePassword(UpdateAccountPasswordRequest $request, BetterAuthStore $store): RedirectResponse
    {
        $user = $request->user();
        $user->forceFill(['password' => $request->validated('password'), 'remember_token' => Str::random(60)])->save();

        $ticket = $request->session()->get('better_auth_ticket') ?? $request->cookie(config('better_auth.cookie'));
        try {
            if (is_string($ticket)) {
                $store->bindPassword($user, $ticket);
            }
        } catch (\Throwable) {
            // The customer is asked to sign in again with the new password on the next request.
            Log::warning('rimba.auth.password_rebind_failed');
        }

        try {
            $user->notify((new PasswordChanged)->afterCommit());
        } catch (\Throwable $exception) {
            report($exception);
        }

        return redirect()->route('account')->with('status', 'Kata sandi sudah diganti. Perangkat lain yang masih masuk dengan kata sandi lama otomatis keluar.');
    }
}
