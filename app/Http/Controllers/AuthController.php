<?php

namespace App\Http\Controllers;

use App\Auth\BetterAuthService;
use App\Auth\BetterAuthUnavailable;
use App\Models\User;
use App\Notifications\PasswordChanged;
use App\Rules\PasswordInput;
use App\Services\AdminCustomerActivities;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Registered;
use Illuminate\Contracts\View\View;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Support\Timebox;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class AuthController extends Controller
{
    public function register(Request $request, AdminCustomerActivities $activities): RedirectResponse
    {
        $this->normalizeEmail($request);
        $data = $request->validate(['name' => ['required', 'string', 'max:100'], 'email' => ['required', 'string', 'email', 'max:254'], 'password' => $this->newPasswordRules()]);

        // Keep existing and new addresses indistinguishable in the response and session.
        app(Timebox::class)->call(function () use ($data, $request, $activities): void {
            if (User::where('email', $data['email'])->exists()) {
                return;
            }
            try {
                $user = DB::transaction(function () use ($data, $request): User {
                    $user = User::create($data);
                    app(BetterAuthService::class)->register($user, $request, $data['password']);

                    return $user;
                });
            } catch (UniqueConstraintViolationException $exception) {
                if (! User::where('email', $data['email'])->exists()) {
                    throw $exception;
                }

                return;
            } catch (BetterAuthUnavailable) {
                Log::warning('rimba.auth.registration_unavailable');

                return;
            }

            $activities->recordAccount($user, 'customer_registered');
            try {
                event(new Registered($user));
            } catch (TransportExceptionInterface $exception) {
                report($exception);
            }
        }, 2_000_000);

        return redirect()->route('login')->with('status', 'Silakan masuk dengan email dan kata sandi Anda untuk melanjutkan. Untuk akun baru, periksa juga email verifikasi.');
    }

    public function login(Request $request, AdminCustomerActivities $activities): RedirectResponse
    {
        $this->normalizeEmail($request);
        $data = $request->validate(['email' => ['required', 'string', 'email', 'max:254'], 'password' => ['required', 'string', new PasswordInput(4096)], 'remember' => ['sometimes', 'boolean']]);
        $guard = Auth::guard('web');
        $guard->setRememberDuration(60 * 24 * 30);
        $user = User::where('is_admin', false)->where('email', $data['email'])->first();
        $betterAuth = app(BetterAuthService::class);
        try {
            $ticket = app(Timebox::class)->call(function (Timebox $timebox) use ($betterAuth, $user, $request, $data): ?string {
                $ticket = $betterAuth->authenticate('login', $user, $request, $data['password']);
                if ($ticket) {
                    $timebox->returnEarly();
                }

                return $ticket;
            }, 200000);
            if (! $ticket || ! $user) {
                event(new Failed('web', $user, ['email' => $data['email'], 'password' => $data['password']]));
                throw ValidationException::withMessages(['email' => 'Email atau kata sandi tidak sesuai.']);
            }
            if (config('hashing.driver', 'bcrypt') !== 'bcrypt' || strlen($data['password']) <= 72) {
                $guard->getProvider()->rehashPasswordIfRequired($user, ['password' => $data['password']]);
            }
            $betterAuth->attach($user, $request, $ticket, $request->boolean('remember'));
        } catch (BetterAuthUnavailable $exception) {
            throw ValidationException::withMessages(['email' => $exception->getMessage()]);
        }
        $guard->login($user, $request->boolean('remember'));
        $request->session()->forget(['google_state', 'google_code_verifier', 'google_started_at']);
        $request->session()->regenerate();
        $activities->recordAccount($user, 'customer_logged_in');

        return redirect()->intended(route('dashboard'));
    }

    public function logout(Request $request): RedirectResponse
    {
        app(BetterAuthService::class)->logout($request);
        Auth::guard('web')->logout();
        $request->session()->regenerate(true);
        $request->session()->forget(['url.intended', 'google_state', 'google_code_verifier', 'google_started_at', 'password_hash_web']);

        return redirect()->route('home');
    }

    public function verificationNotice(Request $request): View|RedirectResponse
    {
        if ($request->user()->hasVerifiedEmail()) {
            return redirect()->intended(route('dashboard'));
        }

        return view('auth', ['mode' => 'verify']);
    }

    public function verify(EmailVerificationRequest $request): RedirectResponse
    {
        $request->fulfill();

        return redirect()->intended(route('dashboard'))->with('status', 'Email berhasil diverifikasi.');
    }

    public function resend(Request $request): RedirectResponse
    {
        if (! $request->user()->hasVerifiedEmail()) {
            try {
                $request->user()->sendEmailVerificationNotification();
            } catch (TransportExceptionInterface $exception) {
                report($exception);

                return back()->withErrors(['verification' => 'Email verifikasi belum dapat dikirim. Silakan coba lagi nanti.']);
            }
        }

        return back()->with('status', 'Tautan verifikasi sudah dikirim. Periksa email Anda.');
    }

    public function forgot(Request $request): RedirectResponse
    {
        $this->normalizeEmail($request);
        $data = $request->validate(['email' => ['required', 'string', 'email', 'max:254']]);
        try {
            Password::broker('customers')->sendResetLink($data);
        } catch (TransportExceptionInterface $exception) {
            // The public response must not reveal account existence or SMTP details.
            Log::warning('rimba.auth.reset_delivery_failed', ['exception_class' => $exception::class]);
        }

        return back()->with('status', 'Jika email terdaftar, tautan pemulihan akan dikirim ke alamat tersebut.');
    }

    public function reset(Request $request): RedirectResponse
    {
        $this->normalizeEmail($request);
        $data = $request->validate(['token' => ['required', 'string', 'max:256'], 'email' => ['required', 'string', 'email', 'max:254'], 'password' => $this->newPasswordRules()]);
        $status = Password::broker('customers')->reset($data, function (User $user, string $password): void {
            $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
            event(new PasswordReset($user));
            try {
                $user->notify((new PasswordChanged)->afterCommit());
            } catch (\Throwable $exception) {
                report($exception);
            }
        });
        if ($status !== Password::PasswordReset) {
            throw ValidationException::withMessages(['email' => 'Tautan tidak valid atau sudah kedaluwarsa. Minta tautan pemulihan baru.']);
        }

        return redirect()->route('login')->with('status', 'Kata sandi diperbarui. Silakan masuk.');
    }

    /**
     * Rules every new customer password must meet, shared with the account settings page.
     *
     * @return list<mixed>
     */
    public static function newPasswordRules(): array
    {
        return ['required', 'string', 'confirmed', PasswordRule::min(10)->letters()->numbers(), new PasswordInput(config('hashing.driver', 'bcrypt') === 'bcrypt' ? 72 : 1024)];
    }

    private function normalizeEmail(Request $request): void
    {
        $email = $request->input('email');
        if (is_string($email)) {
            $request->merge(['email' => Str::lower(trim($email))]);
        }
    }
}
