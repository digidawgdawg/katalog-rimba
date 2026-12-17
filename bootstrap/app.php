<?php

use App\Http\Controllers\CatalogController;
use App\Http\Middleware\EnsureSessionIsCurrent;
use App\Http\Middleware\ReadOnlyAdminSession;
use App\Http\Middleware\SecurityHeaders;
use App\Http\Middleware\SetSiteLocale;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Session\Middleware\StartSession;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->prependToPriorityList(StartSession::class, ReadOnlyAdminSession::class);
        $middleware->prepend([TrustProxies::class, SecurityHeaders::class]);
        $middleware->trustProxies(headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO);
        $middleware->trustHosts(at: fn (): array => ['^'.preg_quote(parse_url(config('app.url'), PHP_URL_HOST), '/').'$'], subdomains: false);
        $middleware->web(append: [EnsureSessionIsCurrent::class, SetSiteLocale::class]);
        $middleware->preventRequestForgery(except: ['payments/midtrans']);
        $middleware->encryptCookies(except: [CatalogController::CATALOG_DENSITY_COOKIE]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontFlash(['token', 'code', 'recovery_code']);
        $exceptions->render(function (PostTooLargeException $exception, Request $request): Response {
            $message = 'Ukuran unggahan terlalu besar. Kurangi jumlah atau ukuran file, lalu coba lagi.';
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json(['message' => $message], 413);
            }

            $returnUrl = preg_match('~^invitations/([0-9]+)$~D', $request->path(), $matches)
                ? route('invitations.edit', $matches[1], absolute: false)
                : route($request->is('admin/*') ? 'admin.index' : 'dashboard', absolute: false);

            return response()->view('errors.413', ['returnUrl' => $returnUrl], 413);
        });
        $exceptions->respond(fn (Response $response, Throwable $exception, Request $request): Response => app(SecurityHeaders::class)->apply($request, $response));
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
