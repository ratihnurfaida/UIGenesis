<?php
// Menampilkan penggunaan kuota mockup pengguna.

namespace App\Http\Controllers;

use App\Support\MockupQuota;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MockupUsageController
{
    // Mengambil data yang dipilih pengguna.
    public function show(Request $request, MockupQuota $quota): JsonResponse
    {
        $account = DB::table('users')->where('id', (string) $request->session()->get('uig_user_id', ''))->first();
        abort_unless($account && $account->email_verified_at, 401);
        return response()->json($quota->snapshot($account));
    }

    public function consume(Request $request): JsonResponse
    {
        return response()->json(['message' => 'Kuota hanya digunakan setelah mockup berhasil dibuat.'], 410);
    }
}
