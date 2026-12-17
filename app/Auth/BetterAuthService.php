<?php

namespace App\Auth;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Process\PhpExecutableFinder;
use Symfony\Component\Process\Process;
use Throwable;

class BetterAuthService
{
    public function __construct(private BetterAuthStore $store) {}

    /** Preserve essential Windows variables that web-SAPI server globals may omit. */
    private function runtimeEnvironment(): array
    {
        $environment = [];
        if (PHP_OS_FAMILY === 'Windows') {
            foreach (['SystemRoot', 'WINDIR', 'ComSpec', 'PATH', 'PATHEXT', 'TEMP', 'TMP'] as $key) {
                $value = getenv($key);
                if (is_string($value) && $value !== '') {
                    $environment[$key] = $value;
                }
            }
        }

        return $environment;
    }

    private function invoke(array $packet): array
    {
        try {
            $packet['config'] = [
                'database' => $this->store->path(), 'baseURL' => config('app.url'), 'secret' => $this->store->secret(),
                'php' => config('better_auth.php') ?: (new PhpExecutableFinder)->find(),
                'passwordHelper' => resource_path('auth/password.php'), 'hashing' => config('hashing'),
            ];
            if (! is_file(config('better_auth.worker')) || ! $packet['config']['php']) {
                throw new BetterAuthUnavailable;
            }
            $process = new Process([config('better_auth.node'), config('better_auth.worker')], base_path(), $this->runtimeEnvironment());
            $process->setTimeout(30);
            $process->setInput(json_encode($packet, JSON_THROW_ON_ERROR));
            $started = hrtime(true);
            $process->run();
            Log::info('rimba.auth.better_auth_runtime', ['operation' => $packet['operation'], 'duration_ms' => (int) ((hrtime(true) - $started) / 1000000), 'exit_code' => $process->getExitCode()]);
            if (! $process->isSuccessful()) {
                $stderr = strtolower($process->getErrorOutput());
                $failure = match (true) {
                    str_contains($stderr, 'csprng') => 'crypto_initialization_failed',
                    str_contains($stderr, 'heap out of memory'), str_contains($stderr, 'reached heap limit') => 'heap_exhausted',
                    str_contains($stderr, 'uv_thread_create'), str_contains($stderr, 'start_delayed_tasks_thread'), str_contains($stderr, 'workerthreads') => 'thread_creation_failed',
                    str_contains($stderr, 'std::bad_alloc'), str_contains($stderr, 'allocation failed'), str_contains($stderr, 'out of memory') => 'allocation_failed',
                    str_contains($stderr, 'cannot find module'), str_contains($stderr, 'err_module_not_found') => 'module_missing',
                    str_contains($stderr, 'enoent'), str_contains($stderr, 'eacces'), str_contains($stderr, 'eperm') => 'runtime_access_failed',
                    default => 'process_failed',
                };
                Log::warning('rimba.auth.better_auth_process_failed', ['operation' => $packet['operation'], 'exit_code' => $process->getExitCode(), 'failure' => $failure]);
                throw new BetterAuthUnavailable;
            }
            $result = json_decode($process->getOutput(), true, 16, JSON_THROW_ON_ERROR);
            if (! $process->isSuccessful() || ! is_array($result) || ($result['code'] ?? '') === 'AUTH_UNAVAILABLE') {
                Log::warning('rimba.auth.better_auth_rejected', ['stage' => in_array($result['stage'] ?? '', ['input', 'context', 'identity', 'authenticate', 'session'], true) ? $result['stage'] : 'unknown', 'sqlite_code' => is_int($result['errorCode'] ?? null) ? $result['errorCode'] : null]);
                throw new BetterAuthUnavailable;
            }

            return $result;
        } catch (Throwable) {
            // Never log the process input/output: it contains private authentication material.
            Log::warning('rimba.auth.better_auth_unavailable');
            throw new BetterAuthUnavailable;
        }
    }

    public function install(): array
    {
        File::ensureDirectoryExists(dirname($this->store->path()), 0700);

        $result = $this->invoke(['operation' => 'install']);
        if (($result['ok'] ?? false) === true) {
            File::put($this->store->path().'.ready', 'better-auth:1.7.27');
        }

        return $result;
    }

    public function health(): array
    {
        if (! is_file($this->store->path())) {
            throw new BetterAuthUnavailable;
        }

        return $this->invoke(['operation' => 'health']);
    }

    private function ensureInstalled(): void
    {
        $directory = dirname($this->store->path());
        File::ensureDirectoryExists($directory, 0700);
        $storage = realpath(storage_path()).DIRECTORY_SEPARATOR;
        if (! str_starts_with(realpath($directory).DIRECTORY_SEPARATOR, $storage)) {
            throw new BetterAuthUnavailable;
        }
        $lock = fopen($this->store->path().'.lock', 'c');
        if (! $lock || ! flock($lock, LOCK_EX)) {
            throw new BetterAuthUnavailable;
        }
        try {
            if (! $this->store->isInstalled()) {
                $result = $this->install();
                if (($result['ok'] ?? false) !== true) {
                    throw new BetterAuthUnavailable;
                }
            }
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    private function customer(User $user): array
    {
        if ($user->is_admin) {
            throw new BetterAuthUnavailable;
        }

        return ['id' => (int) $user->id, 'role' => 'customer', 'name' => $user->name, 'email' => mb_strtolower(trim($user->email)),
            'emailVerified' => $user->hasVerifiedEmail(), 'passwordHash' => $user->getAuthPassword(), 'googleId' => $user->google_id];
    }

    public function authenticate(string $operation, ?User $user, Request $request, #[\SensitiveParameter] ?string $password = null): ?string
    {
        try {
            $this->ensureInstalled();
        } catch (\PDOException) {
            Log::warning('rimba.auth.better_auth_store_unavailable');
            throw new BetterAuthUnavailable;
        }
        $customer = $user ? $this->customer($user) : null;
        if ($operation === 'google' && $customer) {
            $customer['googleVerified'] = true;
        }
        $result = $this->invoke(['operation' => $operation, 'customer' => $customer,
            'email' => $request->input('email'), 'password' => $password, 'remember' => $request->boolean('remember'),
            'ip' => $request->ip(), 'userAgent' => $request->userAgent()]);
        if (($result['ok'] ?? false) !== true) {
            if (($result['code'] ?? '') !== 'INVALID_CREDENTIALS') {
                throw new BetterAuthUnavailable;
            }

            return null;
        }
        if (! $user || ($result['engine'] ?? '') !== 'better-auth' || ($result['userId'] ?? '') !== 'rimba-'.$user->id
            || ! is_string($result['cookie'] ?? null) || ! $this->store->validFor($user, $result['cookie'])) {
            throw new BetterAuthUnavailable;
        }

        return $result['cookie'];
    }

    public function register(User $user, Request $request, #[\SensitiveParameter] string $password): void
    {
        try {
            $ticket = $this->authenticate('register', $user, $request, $password);
            if (! is_string($ticket)) {
                throw new BetterAuthUnavailable;
            }
            $this->store->revoke($ticket);
        } catch (Throwable) {
            throw new BetterAuthUnavailable;
        }
    }

    public function attach(User $user, Request $request, string $ticket, bool $remember = false): void
    {
        try {
            $this->store->bindPassword($user, $ticket);
        } catch (Throwable) {
            throw new BetterAuthUnavailable;
        }
        $request->session()->put('better_auth_ticket', $ticket);
        Cookie::queue(Cookie::make(config('better_auth.cookie'), $ticket, $remember ? 60 * 24 * 30 : 0, '/', null,
            app()->isProduction() || $request->isSecure(), true, false, 'lax'));
    }

    public function logout(Request $request): void
    {
        $ticket = $request->session()->get('better_auth_ticket') ?? $request->cookie(config('better_auth.cookie'));
        try {
            if (is_string($ticket)) {
                $this->store->revoke($ticket);
            }
        } catch (Throwable) {
            Log::warning('rimba.auth.better_auth_logout_store_unavailable');
        }
        $request->session()->forget('better_auth_ticket');
        Cookie::queue(Cookie::forget(config('better_auth.cookie'), '/'));
    }
}
