<?php

use App\Http\Controllers\AdminAuthController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AdminNotificationController;
use App\Http\Controllers\AdminPaymentController;
use App\Http\Controllers\AdminThemeController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AuthPageImageController;
use App\Http\Controllers\BundledInvitationController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\CustomerReviewController;
use App\Http\Controllers\DemoPaymentController;
use App\Http\Controllers\GoogleAuthController;
use App\Http\Controllers\GuestResponseController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\InvitationGuestController;
use App\Http\Controllers\MusicTrackController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\TemplateAssetController;
use App\Http\Controllers\WorkspaceThemeController;
use App\Http\Middleware\EnsureAdminAuthenticated;
use App\Http\Middleware\ReadOnlyAdminSession;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;

Route::get('/', [CatalogController::class, 'home'])->name('home');
Route::get('/en', [CatalogController::class, 'home'])->name('home.en');
Route::get('/akun/foto/{page}/{filename}', [AuthPageImageController::class, 'show'])
    ->whereIn('page', ['login', 'register'])->where('filename', '[a-zA-Z0-9]{40}\.(?:jpg|jpeg|png|webp)')->name('auth.photo');
Route::get('/beranda/gambar/{filename}', [CatalogController::class, 'heroImage'])
    ->where('filename', '[a-zA-Z0-9]{40}\.(?:jpg|jpeg|png|webp)')->name('home.hero-image');
Route::get('/katalog', [CatalogController::class, 'index'])->name('catalog');
Route::get('/panduan-pemesanan', [CatalogController::class, 'orderingGuide'])->name('ordering-guide');
Route::get('/desain/{theme}/renderer', [TemplateAssetController::class, 'renderer'])->name('templates.renderer');
Route::get('/desain/{theme}/thumbnail/{filename}', [TemplateAssetController::class, 'thumbnail'])->where('filename', '[a-zA-Z0-9.-]+')->name('templates.thumbnail');
Route::get('/desain/{theme}/{filename}', [TemplateAssetController::class, 'show'])->where('filename', '[a-zA-Z0-9_/.-]+')->name('templates.asset');
Route::get('/pembayaran/demo', [DemoPaymentController::class, 'index'])->name('payments.demo');
Route::get('/preview/{theme:slug}', [CatalogController::class, 'preview'])->name('preview');
Route::get('/renderers/{key}', [BundledInvitationController::class, 'show'])->where('key', '[a-z0-9-]+')->name('renderers.show');
Route::get('/preview-asli/{key}', [BundledInvitationController::class, 'demo'])->where('key', '[a-z0-9-]+')->name('renderers.demo');
Route::get('/tema/{key}/cover.svg', [WorkspaceThemeController::class, 'cover'])->name('workspace-themes.cover');
Route::get('/tema/{key}/{filename}', [WorkspaceThemeController::class, 'asset'])->where('filename', 'images/[a-zA-Z0-9_.-]+')->name('workspace-themes.asset');

Route::middleware('guest:web')->group(function (): void {
    Route::view('/login', 'auth', ['mode' => 'login'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login')->name('login.store');
    Route::view('/register', 'auth', ['mode' => 'register'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:6,1')->name('register.store');
    Route::view('/forgot-password', 'auth', ['mode' => 'forgot'])->name('password.request');
    Route::post('/forgot-password', [AuthController::class, 'forgot'])->middleware('throttle:3,1')->name('password.email');
    Route::view('/reset-password/{token}', 'auth', ['mode' => 'reset'])->name('password.reset');
    Route::post('/reset-password', [AuthController::class, 'reset'])->middleware('throttle:6,1')->name('password.update');
    Route::get('/auth/google', [GoogleAuthController::class, 'redirect'])->middleware('throttle:10,1,google-start')->name('google.redirect');
    Route::get('/auth/google/callback', [GoogleAuthController::class, 'callback'])->middleware('throttle:10,1,google-callback')->name('google.callback');
});
Route::middleware('auth:web')->group(function (): void {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::get('/email/verify', [AuthController::class, 'verificationNotice'])->name('verification.notice');
    Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verify'])->middleware(['signed', 'throttle:6,1'])->name('verification.verify');
    Route::post('/email/verification-notification', [AuthController::class, 'resend'])->middleware('throttle:3,1')->name('verification.send');
    Route::get('/dashboard', [OrderController::class, 'dashboard'])->name('dashboard');
});

Route::middleware(['auth:web', 'verified'])->group(function (): void {
    Route::get('/pembayaran/demo/lanjut', [DemoPaymentController::class, 'continue'])->name('payments.demo.continue');
    Route::get('/checkout', [OrderController::class, 'create'])->name('checkout');
    Route::post('/invitations/{invitation}/review', [CustomerReviewController::class, 'store'])->middleware('throttle:5,1')->name('reviews.store');
    Route::post('/checkout', [OrderController::class, 'store'])->middleware('throttle:10,1')->name('checkout.store');
    Route::get('/orders/{order:reference}', [OrderController::class, 'show'])->name('orders.show');
    Route::post('/orders/{order:reference}/payment-account', [PaymentController::class, 'prepare'])->middleware('throttle:5,1,payment-account')->name('orders.prepare-payment');
    Route::post('/orders/{order:reference}/payment-confirmation', [PaymentController::class, 'confirm'])->middleware('throttle:uploads')->name('orders.confirm-payment');
    Route::get('/orders/{order:reference}/payment-proof/{confirmation}', [PaymentController::class, 'proof'])->name('orders.payment-proof');
    Route::post('/orders/{order:reference}/demo/start', [DemoPaymentController::class, 'start'])->middleware('throttle:10,1')->name('orders.demo.start');
    Route::post('/orders/{order:reference}/demo/outcome', [DemoPaymentController::class, 'outcome'])->middleware('throttle:20,1')->name('orders.demo.outcome');
    Route::get('/orders/{order:reference}/receipt', [OrderController::class, 'receipt'])->name('orders.receipt');
    Route::post('/orders/{order:reference}/pay', [PaymentController::class, 'charge'])->middleware('throttle:5,1')->name('orders.pay');
    Route::post('/orders/{order:reference}/retry', [PaymentController::class, 'retry'])->middleware('throttle:5,1')->name('orders.retry');
    Route::post('/orders/{order:reference}/sync', [PaymentController::class, 'synchronize'])->middleware('throttle:5,1')->name('orders.sync');
    Route::get('/orders/{order:reference}/status', [PaymentController::class, 'status'])->middleware('throttle:20,1')->name('orders.status');
    Route::get('/invitations/{invitation}/edit', [InvitationController::class, 'edit'])->name('invitations.edit');
    Route::post('/invitations/{invitation}/guests', [InvitationGuestController::class, 'store'])->middleware('throttle:30,1')->name('invitations.guests.store');
    Route::delete('/invitations/{invitation}/guests/{guest}', [InvitationGuestController::class, 'destroy'])->whereUuid('guest')->middleware('throttle:30,1')->name('invitations.guests.destroy');
    Route::put('/invitations/{invitation}', [InvitationController::class, 'update'])->middleware('throttle:uploads')->name('invitations.update');
    Route::put('/invitations/{invitation}/template', [InvitationController::class, 'updateTemplate'])->name('invitations.template');
    Route::get('/invitations/{invitation}/preview', [InvitationController::class, 'preview'])->name('invitations.preview');
    Route::post('/invitations/{invitation}/preview', [InvitationController::class, 'previewChanges'])->middleware('throttle:120,1')->name('invitations.preview.live');
    Route::post('/invitations/{invitation}/publish', [InvitationController::class, 'publish'])->name('invitations.publish');
    Route::delete('/invitations/{invitation}/publish', [InvitationController::class, 'unpublish'])->name('invitations.unpublish');
    Route::delete('/invitations/{invitation}/media/{mediaId}', [InvitationController::class, 'destroyMedia'])->where('mediaId', '[a-f0-9]{64}')->name('invitations.media.destroy');
    Route::delete('/invitations/{invitation}/responses/{response}', [GuestResponseController::class, 'destroy'])->name('responses.destroy');
});
Route::post('/payments/midtrans', [PaymentController::class, 'webhook'])->name('payments.midtrans');
Route::get('/invitations/{invitation}/media/{index}', [InvitationController::class, 'media'])->whereNumber('index')->name('invitations.media');
Route::get('/u/{invitation:slug}', [InvitationController::class, 'show'])->name('invitations.show');
Route::get('/music/{track}', [MusicTrackController::class, 'show'])->name('music.show');
Route::get('/u/{invitation:slug}/calendar', [InvitationController::class, 'calendar'])->name('invitations.calendar');
Route::post('/u/{invitation:slug}/rsvp', [GuestResponseController::class, 'store'])->middleware('throttle:invitation-rsvp')->name('rsvp.store');
Route::get('/admin/login', [AdminAuthController::class, 'create'])->name('admin.login');
Route::post('/admin/login', [AdminAuthController::class, 'store'])->middleware('throttle:admin-login')->name('admin.login.store');
Route::middleware(EnsureAdminAuthenticated::class)->prefix('admin')->name('admin.')->group(function (): void {
    Route::post('/auth-photos/{page}', [AuthPageImageController::class, 'update'])->whereIn('page', ['login', 'register'])->middleware('throttle:uploads')->name('auth-photos.update');
    Route::delete('/auth-photos/{page}', [AuthPageImageController::class, 'destroy'])->whereIn('page', ['login', 'register'])->middleware('throttle:20,1')->name('auth-photos.destroy');
    Route::get('/notifications', [AdminNotificationController::class, 'index'])->name('notifications.index');
    Route::get('/notifications/feed', [AdminNotificationController::class, 'feed'])
        ->withoutMiddleware(StartSession::class)->middleware([ReadOnlyAdminSession::class, 'throttle:admin-notifications'])->name('notifications.feed');
    Route::post('/notifications/{notification}/open', [AdminNotificationController::class, 'open'])->whereUuid('notification')->name('notifications.open');
    Route::post('/logout', [AdminAuthController::class, 'destroy'])->name('logout');
    Route::patch('/reviews/{review}', [CustomerReviewController::class, 'moderate'])->middleware('throttle:30,1')->name('reviews.moderate');
    Route::put('/payment-account', [AdminPaymentController::class, 'account'])->name('payments.account');
    Route::patch('/orders/{order:reference}/payment', [AdminPaymentController::class, 'review'])->middleware('throttle:30,1')->name('payments.review');
    Route::get('/orders/{order:reference}/payment-proof/{confirmation}', [AdminPaymentController::class, 'proof'])->name('payments.proof');
    Route::get('/', [AdminController::class, 'index'])->name('index');
    Route::get('/{section}', [AdminController::class, 'index'])
        ->whereIn('section', array_keys(config('rimba.admin_sections')))->name('section');
    Route::post('/music', [MusicTrackController::class, 'store'])->middleware('throttle:uploads')->name('music.store');
    Route::put('/music/{track}', [MusicTrackController::class, 'update'])->name('music.update');
    Route::put('/plans/{plan}', [AdminController::class, 'updatePlan'])->name('plans.update');
    Route::put('/ordering-guide', [AdminController::class, 'updateOrderingGuide'])->name('ordering-guide.update');
    Route::post('/themes', [AdminController::class, 'saveTheme'])->name('themes.store');
    Route::post('/themes/workspace', [WorkspaceThemeController::class, 'store'])->name('themes.workspace');
    Route::get('/themes/create', [AdminThemeController::class, 'create'])->name('themes.create');
    Route::post('/themes/import', [AdminThemeController::class, 'import'])->middleware('throttle:uploads')->name('themes.import');
    Route::get('/themes/example', [AdminThemeController::class, 'example'])->name('themes.example');
    Route::get('/themes/{theme}/edit', [AdminThemeController::class, 'edit'])->name('themes.edit');
    Route::post('/themes/{theme}/thumbnail', [AdminThemeController::class, 'thumbnail'])->middleware('throttle:uploads')->name('themes.thumbnail.store');
    Route::delete('/themes/{theme}/thumbnail', [AdminThemeController::class, 'removeThumbnail'])->name('themes.thumbnail.destroy');
    Route::patch('/themes/{theme}/thumbnail', [AdminThemeController::class, 'restoreThumbnail'])->name('themes.thumbnail.restore');
    Route::patch('/themes/{theme}/thumbnail/source', [AdminThemeController::class, 'thumbnailSource'])->name('themes.thumbnail.source');
    Route::get('/themes/{theme}/preview', [AdminThemeController::class, 'preview'])->name('themes.preview');
    Route::put('/themes/{theme}', [AdminController::class, 'saveTheme'])->name('themes.update');
    Route::delete('/themes/{theme}', [AdminThemeController::class, 'destroy'])->name('themes.destroy');
    Route::put('/contacts', [AdminController::class, 'contacts'])->name('contacts');
    Route::patch('/customers/{customer}/email-verification', [AdminController::class, 'verifyCustomerEmail'])->whereNumber('customer')->middleware('throttle:20,1')->name('customers.verify-email');
    Route::put('/content', [AdminController::class, 'content'])->middleware('throttle:uploads')->name('content');
    Route::delete('/invitations/{invitation}/publication', [AdminController::class, 'unpublish'])->name('invitations.unpublish');
});
