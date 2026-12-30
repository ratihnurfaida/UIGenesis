<?php
// Menangani pengaturan profil pengguna.

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProfileController
{
    // Memperbarui data setelah pemeriksaan akses.
    public function update(Request $request): JsonResponse
    {
        $id = (string) $request->session()->get('uig_user_id', '');
        $data = $request->validate(['name' => ['required', 'string', 'min:2', 'max:80', Rule::unique('users', 'username')->ignore($id)]]);
        $name = trim($data['name']);
        DB::table('users')->where('id', $id)->update(['username' => $name, 'updated_at' => now()]);
        $user = $request->session()->get('uig_user', []);
        $user['name'] = $name;
        $request->session()->put('uig_user', $user);
        return response()->json(['user' => $user]);
    }
}
