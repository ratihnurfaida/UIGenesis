<?php
// Menangani unggahan aset milik pengguna.

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class UserAssetController
{
    // Menangani permintaan utama.
    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'image' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        $userId = (string) $request->session()->get('uig_user_id', '');
        $directory = public_path('uploads/uigenesis/'.$userId);
        if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
            abort(500, 'Folder penyimpanan gambar tidak dapat dibuat.');
        }
        $extension = $data['image']->guessExtension() ?: 'bin';
        $filename = Str::uuid().'.'.$extension;
        $data['image']->move($directory, $filename);

        return response()->json([
            'url' => asset('uploads/uigenesis/'.$userId.'/'.$filename),
        ], 201);
    }
}
