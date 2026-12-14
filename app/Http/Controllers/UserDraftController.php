<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UserDraftController
{
    public function destroy(Request $request, int $draft): JsonResponse
    {
        $deleted = DB::table('user_drafts')
            ->where('id', $draft)
            ->where('user_id', (string) $request->session()->get('uig_user_id', ''))
            ->delete();

        return response()->json(['ok' => (bool) $deleted]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'draft_id' => ['nullable', 'integer', 'min:1'],
            'payload' => ['required', 'array', 'max:40'],
        ]);
        $now = now();
        $userId = (string) $request->session()->get('uig_user_id', '');
        $payload = json_encode($data['payload'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $draftQuery = DB::table('user_drafts')->where('user_id', $userId);
        $draft = !empty($data['draft_id'])
            ? (clone $draftQuery)->where('id', $data['draft_id'])->first(['id'])
            : null;
        $draft ??= (clone $draftQuery)->orderByDesc('updated_at')->orderByDesc('id')->first(['id']);

        if ($draft) {
            $draftId = (int) $draft->id;
            DB::table('user_drafts')->where('id', $draftId)->where('user_id', $userId)
                ->update(['payload' => $payload, 'updated_at' => $now]);
        } else {
            $draftId = (int) DB::table('user_drafts')->insertGetId([
                'user_id' => $userId,
                'payload' => $payload,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        // Keep one working draft per account; stale duplicate autosaves are discarded.
        DB::table('user_drafts')->where('user_id', $userId)->where('id', '<>', $draftId)->delete();

        return response()->json(['ok' => true, 'draft_id' => $draftId]);
    }
}
