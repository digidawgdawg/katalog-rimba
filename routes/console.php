<?php

use App\Auth\BetterAuthService;
use App\Auth\BetterAuthUnavailable;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('rimba:auth-install', function (BetterAuthService $auth): int {
    try {
        $result = $auth->install();
        $this->info('Better Auth '.$result['version'].': skema autentikasi privat siap.');

        return 0;
    } catch (BetterAuthUnavailable) {
        $this->error('Runtime auth belum siap. Jalankan npm run build:auth dan periksa path Node/PHP CLI.');

        return 1;
    }
})->purpose('Initialize the private Better Auth schema without changing business tables');

Artisan::command('rimba:auth-check', function (BetterAuthService $auth): int {
    try {
        $result = $auth->health();
        $this->info('Better Auth '.$result['version'].': SDK dan penyimpanan sesi berhasil diperiksa.');

        return 0;
    } catch (BetterAuthUnavailable) {
        $this->error('Autentikasi belum siap. Periksa build privat dan jalankan rimba:auth-install.');

        return 1;
    }
})->purpose('Check the native Better Auth health endpoint and private session storage');
