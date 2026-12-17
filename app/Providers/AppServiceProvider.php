<?php

namespace App\Providers;

use App\Auth\CustomerUserProvider;
use App\Models\Invitation;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\AuthPageImage;
use App\Services\ImportedTemplateRenderer;
use App\Services\ReactInvitationRenderer;
use App\Services\RsvpVisitor;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Auth::provider('customer-eloquent', fn ($app, array $config): CustomerUserProvider => new CustomerUserProvider($app['hash'], $config['model']));
        View::composer('auth', function (\Illuminate\View\View $view): void {
            $mode = $view->getData()['mode'] ?? null;
            if (in_array($mode, ['login', 'register'], true)) {
                $view->with('authPhotoUrl', app(AuthPageImage::class)->url($mode));
            }
        });
        View::composer('invitation', function (\Illuminate\View\View $view): void {
            $data = $view->getData();
            $view->with('importedTemplate', app(ImportedTemplateRenderer::class)->render($data['theme'], $data['details'], $data['guest']));
            $view->with('workspaceTheme', app(WorkspaceThemeCatalog::class)->presentation($data['theme']));
            $view->with('reactRenderer', app(ReactInvitationRenderer::class)->present($data));
        });
        Event::listen(Failed::class, function (Failed $event): void {
            Log::notice('rimba.auth.login_failed', ['guard' => $event->guard, 'user_id' => $event->user?->getAuthIdentifier()]);
        });
        foreach ([Login::class => 'login_succeeded', Logout::class => 'logged_out'] as $eventClass => $name) {
            Event::listen($eventClass, function ($event) use ($name): void {
                Log::notice('rimba.auth.'.$name, ['guard' => $event->guard, 'user_id' => $event->user?->getAuthIdentifier()]);
            });
        }
        Event::listen(PasswordReset::class, function (PasswordReset $event): void {
            Log::notice('rimba.auth.password_reset', ['user_id' => $event->user->getAuthIdentifier()]);
        });
        RateLimiter::for('login', function (Request $request): array {
            $email = $request->input('email');
            $emailKey = hash('sha256', is_string($email) ? Str::lower(trim($email)) : 'invalid');

            return [
                Limit::perMinute(10)->by('customer-account-global|'.$emailKey),
                Limit::perMinute(5)->by('customer-account|'.$emailKey.'|'.$request->ip()),
                Limit::perMinute(20)->by('customer-ip|'.$request->ip()),
            ];
        });
        RateLimiter::for('admin-login', function (Request $request): array {
            $email = $request->input('email');
            $emailKey = hash('sha256', is_string($email) ? Str::lower(trim($email)) : 'invalid');

            return [
                Limit::perMinute(10)->by('admin-account-global|'.$emailKey),
                Limit::perMinute(5)->by('admin-account|'.$emailKey.'|'.$request->ip()),
                Limit::perMinute(20)->by('admin-ip|'.$request->ip()),
            ];
        });
        Gate::define('admin', fn (User $user): bool => $user->is_admin);
        RateLimiter::for('admin-notifications', fn (Request $request): Limit => Limit::perMinute(60)
            ->by('admin-notifications|'.($request->user('admin')?->getAuthIdentifier() ?? $request->ip())));
        RateLimiter::for('invitation-api', fn (Request $request): Limit => Limit::perMinute(120)->by('invitation-api|'.$request->ip()));
        RateLimiter::for('invitation-rsvp', function (Request $request): Limit {
            $invitation = $request->route('invitation');
            $slug = $invitation instanceof Invitation ? $invitation->slug : (string) $invitation;

            return Limit::perMinute(5)->by('invitation-rsvp|'.$slug.'|'.app(RsvpVisitor::class)->key($request, $slug));
        });
        RateLimiter::for('uploads', function (Request $request): Limit {
            $guard = $request->is('admin', 'admin/*') ? 'admin' : 'web';

            return count($request->allFiles()) > 0
                ? Limit::perMinute(10)->by('uploads|'.$guard.'|'.($request->user($guard)?->id ?? $request->ip()))
                : Limit::none();
        });
        View::composer(['components.layout', 'order', 'order-manual'], function (\Illuminate\View\View $view): void {
            $contacts = SiteSetting::getValue('contacts', ['whatsapp' => config('rimba.whatsapp'), 'instagram' => config('rimba.instagram'), 'tiktok' => config('rimba.tiktok')]);
            $whatsappDigits = preg_replace('/\D/', '', (string) ($contacts['whatsapp'] ?? ''));
            $view->with('contacts', $contacts);
            $view->with('whatsappUrl', $whatsappDigits === '' ? null : 'https://wa.me/'.preg_replace('/^0/', '62', $whatsappDigits));
            $view->with('siteCopy', SiteSetting::getValue('homepage', config('rimba.copy')));
        });
    }
}
