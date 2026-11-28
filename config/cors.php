<?php

$origins = array_filter(array_map('trim', explode(',', (string) (env('RIMBA_CORS_ORIGINS') ?: env('APP_URL', 'http://localhost:8000')))), function (string $origin): bool {
    $parts = parse_url($origin);

    return filter_var($origin, FILTER_VALIDATE_URL) && is_array($parts)
        && in_array($parts['scheme'] ?? '', ['http', 'https'], true)
        && ! str_contains($origin, '*') && ! isset($parts['user']) && ! isset($parts['pass'])
        && ! isset($parts['query']) && ! isset($parts['fragment'])
        && in_array($parts['path'] ?? '', ['', '/'], true);
});

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api/*'],

    'allowed_methods' => ['GET', 'HEAD', 'POST', 'OPTIONS'],

    'allowed_origins' => array_values(array_unique(array_map(fn (string $origin): string => rtrim($origin, '/'), $origins))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Accept', 'Content-Type', 'X-CSRF-TOKEN', 'X-Requested-With'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
