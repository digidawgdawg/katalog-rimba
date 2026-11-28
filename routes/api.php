<?php

use App\Http\Controllers\InvitationThemeApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.v1.')->group(function (): void {
    Route::get('/invitations/{invitation:slug}', [InvitationThemeApiController::class, 'show'])->middleware('throttle:invitation-api')->name('invitations.show');
    Route::post('/invitations/{invitation:slug}/rsvp', [InvitationThemeApiController::class, 'store'])->middleware('throttle:invitation-rsvp')->name('rsvp.store');
});
