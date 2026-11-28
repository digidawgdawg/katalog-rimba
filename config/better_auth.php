<?php

return [
    'node' => env('BETTER_AUTH_NODE_BINARY', 'node'),
    'php' => env('BETTER_AUTH_PHP_BINARY'),
    'secret' => env('BETTER_AUTH_SECRET'),
    'database' => storage_path(env('APP_ENV') === 'testing'
        ? 'framework/testing/better-auth/laravel-'.getmypid().'.sqlite'
        : 'app/private/better-auth/auth.sqlite'),
    'worker' => base_path('bootstrap/cache/better-auth-worker.mjs'),
    'cookie' => 'rimba_better_auth',
];
