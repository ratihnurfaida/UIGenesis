<?php
// Mendaftarkan rute halaman dan endpoint aplikasi.

use App\Http\Controllers\AuthController;
use App\Http\Controllers\AiPaletteController;
use App\Http\Controllers\AiMockupController;
use App\Http\Controllers\AiElementEditController;
use App\Http\Controllers\AiSectionEditController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\MockupUsageController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\StorePaletteController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectExportController;
use App\Http\Controllers\UserDraftController;
use App\Http\Controllers\UserAssetController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ActivityController;
use App\Http\Controllers\SubscriptionCheckoutController;
use App\Http\Controllers\SubscriptionManagementController;
use App\Http\Controllers\SimulatedPaymentController;
use App\Http\Controllers\MidtransPaymentController;
use App\Http\Controllers\MidtransBankPaymentController;
use App\Http\Controllers\MidtransWalletPaymentController;
use Illuminate\Support\Facades\Route;

// Halaman publik
Route::get('/', [HomeController::class, 'index'])->name('home');
Route::post('/midtrans/sandbox/notification', [MidtransPaymentController::class, 'notification'])
    ->withoutMiddleware([
        \Illuminate\Cookie\Middleware\EncryptCookies::class,
        \Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse::class,
        \Illuminate\Session\Middleware\StartSession::class,
        \Illuminate\View\Middleware\ShareErrorsFromSession::class,
        \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
    ])
    ->middleware('throttle:60,1')->name('subscription.midtrans.notification');
// Login dan logout pengguna
Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login'])->name('login.store');
Route::get('/auth/google', [\App\Http\Controllers\GoogleAuthController::class, 'redirect'])->name('google.redirect');
Route::get('/auth/google/callback', [\App\Http\Controllers\GoogleAuthController::class, 'callback'])->name('google.callback');
Route::get('/auth/google/link', [\App\Http\Controllers\GoogleAuthController::class, 'showLink'])->name('google.link');
Route::post('/auth/google/link', [\App\Http\Controllers\GoogleAuthController::class, 'link'])
    ->middleware('throttle:5,1')->name('google.link.store');
Route::get('/forgot-password', [AuthController::class, 'showForgotPassword'])->name('password.request');
Route::post('/forgot-password', [AuthController::class, 'sendPasswordReset'])->name('password.email');
Route::get('/reset-password/{token}', [AuthController::class, 'showResetPassword'])->name('password.reset');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->name('password.update');
Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
Route::post('/register', [AuthController::class, 'register'])->name('register.store');
Route::get('/verify-email/{token}', [AuthController::class, 'verifyEmail'])->name('verify-email');
Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

// Halaman yang hanya bisa dibuka setelah login
Route::middleware('auth.session')->group(function (): void {
    Route::get('/prototype/bundle-source', \App\Http\Controllers\PrototypeBundleController::class)->name('prototype.bundle-source');
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/subscription', [SubscriptionManagementController::class, 'index'])->name('subscription.manage');
    Route::get('/subscription/history/{source}/{reference}', [SubscriptionManagementController::class, 'detail'])
        ->where(['source' => 'local|qris|bank|wallet',
            'reference' => '[A-Z0-9-]{1,40}'])->name('subscription.history.detail');
    Route::get('/subscription/local-status/{source}/{reference}', [SubscriptionManagementController::class, 'localStatus'])
        ->where(['source' => 'local|qris|bank|wallet', 'reference' => '[A-Z0-9-]{1,40}'])
        ->middleware('throttle:60,1')->name('subscription.local-status');
    Route::get('/subscription/checkout/pro', SubscriptionCheckoutController::class)->name('subscription.checkout.pro');
    Route::post('/subscription/payments', [SimulatedPaymentController::class, 'store'])->name('subscription.payment.store');
    Route::get('/subscription/payments/{reference}', [SimulatedPaymentController::class, 'show'])->where('reference', 'SIM-[A-Z0-9]{26}')->name('subscription.payment.show');
    Route::get('/subscription/payments/{reference}/status', [SimulatedPaymentController::class, 'status'])->where('reference', 'SIM-[A-Z0-9]{26}')->middleware('throttle:30,1')->name('subscription.payment.status');
    Route::post('/subscription/payments/{reference}/cancel', [SimulatedPaymentController::class, 'cancel'])->where('reference', 'SIM-[A-Z0-9]{26}')->name('subscription.payment.cancel');
    Route::get('/subscription/midtrans/{reference}', [MidtransPaymentController::class, 'show'])->where('reference', 'MID-[A-Z0-9]{26}')->name('subscription.midtrans.show');
    Route::get('/subscription/midtrans/{reference}/status', [MidtransPaymentController::class, 'status'])->where('reference', 'MID-[A-Z0-9]{26}')->middleware('throttle:12,1')->name('subscription.midtrans.status');
    Route::post('/subscription/midtrans/{reference}/cancel', [MidtransPaymentController::class, 'cancel'])->where('reference', 'MID-[A-Z0-9]{26}')->name('subscription.midtrans.cancel');
    Route::get('/subscription/midtrans-bank/{reference}', [MidtransBankPaymentController::class, 'show'])->where('reference', 'MVA-[A-Z0-9]{26}')->name('subscription.midtrans-bank.show');
    Route::get('/subscription/midtrans-bank/{reference}/status', [MidtransBankPaymentController::class, 'status'])->where('reference', 'MVA-[A-Z0-9]{26}')->middleware('throttle:12,1')->name('subscription.midtrans-bank.status');
    Route::post('/subscription/midtrans-bank/{reference}/cancel', [MidtransBankPaymentController::class, 'cancel'])->where('reference', 'MVA-[A-Z0-9]{26}')->name('subscription.midtrans-bank.cancel');
    Route::get('/subscription/midtrans-wallet/{reference}', [MidtransWalletPaymentController::class, 'show'])->where('reference', 'MEW-[A-Z0-9]{26}')->name('subscription.midtrans-wallet.show');
    Route::get('/subscription/midtrans-wallet/{reference}/status', [MidtransWalletPaymentController::class, 'status'])->where('reference', 'MEW-[A-Z0-9]{26}')->middleware('throttle:12,1')->name('subscription.midtrans-wallet.status');
    Route::post('/subscription/midtrans-wallet/{reference}/cancel', [MidtransWalletPaymentController::class, 'cancel'])->where('reference', 'MEW-[A-Z0-9]{26}')->name('subscription.midtrans-wallet.cancel');
    Route::get('/plan-usage', [MockupUsageController::class, 'show'])->middleware('throttle:30,1')->name('plan.usage');
    Route::post('/ai/palette', AiPaletteController::class)->middleware(['throttle:ai-actions', \App\Http\Middleware\GuardAiRequest::class.':palette'])->name('ai.palette');
    Route::post('/palettes', StorePaletteController::class)->name('palettes.store');
    Route::post('/projects', [ProjectController::class, 'store'])->name('projects.store');
    Route::get('/projects/{project}/export/{framework}', ProjectExportController::class)->where('project', 'PRJ-[0-9]{6,}')->where('framework', 'html|react|next|laravel')->name('projects.export');
    Route::post('/projects/{project}/export/{framework}', [ProjectExportController::class, 'exportCurrent'])->where('project', 'PRJ-[0-9]{6,}')->where('framework', 'html|react|next|laravel')->name('projects.export-current');
    Route::put('/projects/{project}', [ProjectController::class, 'update'])->where('project', 'PRJ-[0-9]{6,}')->name('projects.update');
    Route::delete('/projects/{project}', [ProjectController::class, 'destroy'])->where('project', 'PRJ-[0-9]{6,}')->name('projects.destroy');
    Route::delete('/projects', [ProjectController::class, 'destroyAll'])->name('projects.destroy-all');
    Route::post('/projects/import-legacy', [ProjectController::class, 'importLegacy'])->name('projects.import-legacy');
    Route::post('/user-drafts', [UserDraftController::class, 'store'])->name('user-drafts.store');
    Route::get('/user-drafts/{draft}', [UserDraftController::class, 'show'])->whereNumber('draft')->name('user-drafts.show');
    Route::put('/user-drafts/{draft}', [UserDraftController::class, 'update'])->whereNumber('draft')->name('user-drafts.update');
    Route::delete('/user-drafts/{draft}', [UserDraftController::class, 'destroy'])->whereNumber('draft')->name('user-drafts.destroy');
    Route::put('/user-draft', [UserDraftController::class, 'update'])->name('user-draft.update');
    Route::delete('/user-draft/{draft}', [UserDraftController::class, 'destroy'])->whereNumber('draft')->name('user-draft.destroy');
    Route::post('/user-assets/images', UserAssetController::class)->name('user-assets.images.store');
    Route::put('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::post('/activity', [ActivityController::class, 'store'])->name('activity.store');
    Route::post('/ai/mockup', AiMockupController::class)->middleware(['throttle:ai-actions', \App\Http\Middleware\GuardAiRequest::class.':mockup'])->name('ai.mockup');
    Route::post('/ai/element/preview', [AiElementEditController::class, 'preview'])->middleware(['throttle:ai-element-preview', 'throttle:ai-actions', \App\Http\Middleware\GuardAiRequest::class.':element_edit'])->name('ai.element.preview');
    Route::post('/ai/element/confirm', [AiElementEditController::class, 'confirm'])->middleware('throttle:ai-element-confirm')->name('ai.element.confirm');
    Route::post('/ai/section/preview', [AiSectionEditController::class, 'preview'])->middleware(['throttle:ai-element-preview', 'throttle:ai-actions', \App\Http\Middleware\GuardAiRequest::class.':section_edit'])->name('ai.section.preview');
    Route::post('/ai/section/confirm', [AiSectionEditController::class, 'confirm'])->middleware('throttle:ai-element-confirm')->name('ai.section.confirm');
});
