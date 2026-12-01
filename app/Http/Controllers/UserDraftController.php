<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UserDraftController
{
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate(['payload' => ['required', 'array', 'max:40']]);
        $now = now();
        DB::table('user_drafts')->updateOrInsert(
            ['user_id' => (int) $request->session()->get('uig_user_id')],
            ['payload' => json_encode($data['payload'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR), 'updated_at' => $now, 'created_at' => $now],
        );
        return response()->json(['ok' => true]);
    }
}
