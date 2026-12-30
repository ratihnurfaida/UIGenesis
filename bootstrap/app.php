<?php

// Menyiapkan rute dan middleware aplikasi UIGenesis.

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(web: __DIR__.'/../routes/web.php', health: '/up')
    ->withMiddleware(function (Middleware $middleware): void {
        // Daftarkan pemeriksaan sesi untuk rute yang memerlukan akun.
        $middleware->alias(['auth.session' => App\Http\Middleware\EnsureSessionUser::class]);
        // Draft payloads contain editable text and HTML whose whitespace is significant.
        $draftPayload = fn (\Illuminate\Http\Request $request) => $request->is('user-drafts', 'user-drafts/*', 'user-draft');
        $middleware->trimStrings(except: [$draftPayload]);
        $middleware->convertEmptyStringsToNull(except: [$draftPayload]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
