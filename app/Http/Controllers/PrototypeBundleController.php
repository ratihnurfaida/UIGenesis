<?php
// Menyediakan aset template untuk prototype.

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class PrototypeBundleController
{
    // Menangani permintaan utama.
    public function __invoke(Request $request): Response
    {
        $path = $request->query('path');
        abort_unless(is_string($path) && preg_match('~^/assets/template-sites/[a-zA-Z0-9_./-]+\.html$~D', $path), 404);
        $root = realpath(public_path('assets/template-sites'));
        $file = realpath(public_path(ltrim($path, '/')));
        abort_unless($root && $file && str_starts_with($file, $root.DIRECTORY_SEPARATOR) && is_file($file), 404);
        if ($request->boolean('shell')) {
            return response('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
        }
        return response()->json(['html' => file_get_contents($file)])->header('Cache-Control', 'private, max-age=60');
    }
}
