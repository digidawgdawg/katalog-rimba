<?php

namespace App\Http\Middleware;

use App\Services\UploadLimits;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        if (app()->isProduction()) {
            config(['app.debug' => false, 'session.secure' => true, 'session.http_only' => true]);
            if (! in_array(config('session.same_site'), ['lax', 'strict'], true)) {
                config(['session.same_site' => 'lax']);
            }
        }
        $this->nonce($request);
        if (app()->isProduction() && str_starts_with(config('app.url'), 'https://') && ! $request->isSecure()) {
            return $this->apply($request, redirect()->away(rtrim(config('app.url'), '/').$request->getRequestUri(), 308));
        }

        return $this->apply($request, $next($request));
    }

    public function apply(Request $request, Response $response): Response
    {
        $nonce = $this->nonce($request);
        $scripts = "'self' 'nonce-".$nonce."'";
        $styles = "'self' 'unsafe-inline'";
        $connections = "'self'";
        if (app()->environment('local') && Vite::isRunningHot()) {
            $origin = rtrim(trim(file_get_contents(Vite::hotFile())), '/');
            if (preg_match('~\Ahttps?://(?:\[[0-9a-f:]+\]|[a-z0-9.-]+)(?::[0-9]+)?\z~i', $origin)) {
                $scripts .= ' '.$origin;
                $styles .= ' '.$origin;
                $connections .= ' '.$origin.' '.preg_replace('/^http/', 'ws', $origin);
            }
        }
        $frameSources = "'self' https://www.youtube-nocookie.com";
        $images = "'self' data: https://api.midtrans.com https://api.sandbox.midtrans.com";
        if ($request->routeIs('dashboard', 'invitations.edit', 'admin.themes.edit')
            || ($request->routeIs('admin.section') && in_array($request->route('section'), ['auth-pages', 'content'], true))) {
            $images .= ' blob:';
        }
        $fonts = "'self' data:";
        if ($request->routeIs('login', 'register') && config('services.google.enabled')
            && filled(config('services.google.client_id')) && filled(config('services.google.client_secret'))) {
            $images .= ' https://developers.google.com';
            $styles .= ' https://fonts.googleapis.com';
            $fonts .= ' https://fonts.gstatic.com';
        }
        $media = "'self'";
        if ($request->attributes->get('rimba_bundled_renderer') === true) {
            $styles .= ' https://fonts.googleapis.com';
            $fonts .= ' https://fonts.gstatic.com';
            $images .= ' https://images.unsplash.com https://assets-invitations.rimba.io https://assets-themes.rimba.io';
            $media .= ' https://assets-invitations.rimba.io';
            $frameSources .= ' https://maps.google.com https://www.google.com';
        }
        $rendererOrigin = $request->attributes->get('rimba_renderer_origin');
        if (is_string($rendererOrigin) && preg_match('~\Ahttps?://[a-zA-Z0-9.-]+(?::[0-9]+)?\z~D', $rendererOrigin)) {
            $frameSources .= ' '.$rendererOrigin;
            $images .= ' https://assets-themes.rimba.io';
        }
        $response->headers->set('Content-Security-Policy', implode('; ', [
            "default-src 'self'", 'script-src '.$scripts, 'style-src '.$styles,
            'img-src '.$images,
            'font-src '.$fonts, 'media-src '.$media, 'connect-src '.$connections,
            'frame-src '.$frameSources, "frame-ancestors 'self'", "object-src 'none'",
            "base-uri 'self'", "form-action 'self'",
        ]));
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        if ($request->is('up') && $response->isSuccessful()) {
            $response->headers->set('X-Rimba-Service', 'catalog');
            if (app()->environment('local')) {
                $limits = app(UploadLimits::class);
                $response->headers->set('X-Rimba-Upload-Max-Bytes', (string) ($limits->fileMaxBytes() ?? 0));
                $response->headers->set('X-Rimba-Post-Max-Bytes', (string) ($limits->postMaxBytes() ?? 0));
            }
        }
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        if ($request->is('reset-password', 'reset-password/*', 'auth/google', 'auth/google/*')) {
            $response->headers->set('Referrer-Policy', 'no-referrer');
        }
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
        if (app()->isProduction() && $request->isSecure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000');
        }
        if ($request->attributes->get('rimba_revalidated_photo') !== true && ($request->is('login', 'register', 'forgot-password', 'reset-password', 'reset-password/*', 'email/*', 'auth/google', 'auth/google/*', 'checkout', 'dashboard', 'orders/*', 'invitations/*', 'admin', 'admin/*')
            || is_string($rendererOrigin)
            || $request->attributes->get('rimba_bundled_renderer') === true
            || ($request->hasSession() && ($request->user('web') || $request->user('admin'))))) {
            $response->headers->set('Cache-Control', 'no-store, private');
            $response->headers->set('Pragma', 'no-cache');
        }

        return $response;
    }

    private function nonce(Request $request): string
    {
        if (! $request->attributes->has('csp_nonce')) {
            $request->attributes->set('csp_nonce', base64_encode(random_bytes(24)));
        }
        $nonce = $request->attributes->get('csp_nonce');
        Vite::useCspNonce($nonce);

        return $nonce;
    }
}
