<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetSiteLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $requested = $request->is('en') ? 'en' : $request->query('lang');
        $explicitChoice = is_string($requested) && in_array($requested, ['id', 'en'], true);
        $request->attributes->set('site_locale_explicit', $explicitChoice || $request->session()->has('site_locale'));
        $locale = $explicitChoice ? $requested : $request->session()->get('site_locale', 'id');
        app()->setLocale($locale);
        $request->session()->put('site_locale', $locale);

        return $next($request);
    }
}
