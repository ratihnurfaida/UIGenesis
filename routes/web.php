<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\AiPaletteController;
use App\Http\Controllers\AiMockupController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\MockupUsageController;
use App\Http\Controllers\StorePaletteController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectExportController;
use App\Http\Controllers\UserDraftController;
use App\Http\Controllers\UserAssetController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ActivityController;
use Illuminate\Support\Facades\Route;

// Halaman publik
Route::get('/', [HomeController::class, 'index'])->name('home');
// Login dan logout pengguna
Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login'])->name('login.store');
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
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::post('/ai/palette', AiPaletteController::class)->name('ai.palette');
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
    Route::post('/ai/mockup', AiMockupController::class)->name('ai.mockup');
    Route::post('/mockup-usage', [MockupUsageController::class, 'consume'])->name('mockup-usage.consume');
});
