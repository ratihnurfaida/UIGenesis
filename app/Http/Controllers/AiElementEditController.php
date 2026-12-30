<?php
// Menangani pratinjau dan penerapan perubahan elemen dengan AI.

namespace App\Http\Controllers;

use App\Support\AiElementPatch;
use App\Support\AiElementProvider;
use App\Support\AiElementSource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use InvalidArgumentException;
use Throwable;

final class AiElementEditController
{
    // Menyiapkan pratinjau perubahan desain.
    public function preview(Request $request, AiElementSource $sources, AiElementProvider $provider): JsonResponse
    {
        $data = $request->validate([
            'draft_id' => ['nullable', 'integer', 'min:1', 'required_without:project_id', 'prohibits:project_id'],
            'project_id' => ['nullable', 'string', 'regex:/^PRJ-[0-9]{6,}$/D', 'required_without:draft_id', 'prohibits:draft_id'],
            'revision' => ['nullable', 'integer', 'min:1', 'required_with:draft_id'],
            'page' => ['required', 'string', 'max:100'],
            'source_hash' => ['required', 'string', 'size:64', 'regex:/^[a-f0-9]{64}$/D'],
            'path' => ['required', 'array', 'min:1', 'max:24'],
            'path.*' => ['required', 'integer', 'min:0', 'max:10000'],
            'target_id' => ['required', 'string', 'max:512'],
            'tag' => ['required', 'string', 'max:12', 'regex:/^[a-z][a-z0-9]*$/D'],
            'instruction' => ['required', 'string', 'max:500'],
            'styles' => ['sometimes', 'array', 'max:13'],
        ]);
        $user = (string) $request->session()->get('uig_user_id', '');
        $ref = ['draft_id' => isset($data['draft_id']) ? (int) $data['draft_id'] : null,
            'project_id' => $data['project_id'] ?? null,
            'revision' => isset($data['revision']) ? (int) $data['revision'] : null];
        try {
            $source = $sources->load($user, $ref['draft_id'], $ref['project_id'], $ref['revision'], $data['page']);
            abort_unless(hash_equals(hash('sha256', $source['html']), $data['source_hash']), 409, 'Desain telah berubah.');
            $target = AiElementPatch::target($source['html'], $data['path'], $data['tag'], $data['target_id'], $source['namespace'], $source['singleIndex']);
            // Browser-computed values are bounded hints, never authorization or executable CSS.
            $target['styles'] = AiElementPatch::contextStyles($data['styles'] ?? []);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
        try {
            $patch = AiElementPatch::validateTarget($provider->propose($target, $data['instruction']), $target);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (ConnectionException $e) {
            return response()->json(['message' => 'Respons AI melewati batas waktu. Periksa hasil sebelum mencoba lagi.'], 504);
        } catch (\App\Support\AiBudgetException $e) {
            return response()->json(['message' => $e->getMessage()], 503);
        } catch (Throwable $e) {
            return response()->json(['message' => 'Provider AI belum dapat menghasilkan usulan. Coba lagi.'], 503);
        }
        $ticket = ['user' => $user, 'ref' => $ref, 'page' => $data['page'], 'hash' => $data['source_hash'],
            'path' => $data['path'], 'tag' => $data['tag'], 'id' => $data['target_id'],
            'version' => $source['version'], 'patch' => $patch, 'expires' => time() + 600];
        return response()->json(['patch' => $patch,
            'ticket' => Crypt::encryptString(json_encode($ticket, JSON_THROW_ON_ERROR))]);
    }

    // Memeriksa dan menerapkan perubahan yang disetujui.
    public function confirm(Request $request, AiElementSource $sources): JsonResponse
    {
        $data = $request->validate(['ticket' => ['required', 'string', 'max:16000']]);
        try { $ticket = json_decode(Crypt::decryptString($data['ticket']), true, 32, JSON_THROW_ON_ERROR); }
        catch (Throwable $e) { return response()->json(['message' => 'Usulan tidak valid.'], 422); }
        $user = (string) $request->session()->get('uig_user_id', '');
        abort_unless(($ticket['user'] ?? null) === $user && ($ticket['expires'] ?? 0) >= time(), 403, 'Usulan kedaluwarsa atau tidak diizinkan.');
        $ref = $ticket['ref'];
        $source = $sources->load($user, $ref['draft_id'], $ref['project_id'], $ref['revision'], $ticket['page']);
        abort_unless($source['version'] === $ticket['version'] && hash_equals(hash('sha256', $source['html']), $ticket['hash']), 409, 'Desain telah berubah.');
        try {
            $target = AiElementPatch::target($source['html'], $ticket['path'], $ticket['tag'], $ticket['id'], $source['namespace'], $source['singleIndex']);
            $patch = AiElementPatch::validateTarget($ticket['patch'], $target);
        } catch (InvalidArgumentException $e) { return response()->json(['message' => $e->getMessage()], 422); }
        return response()->json(['patch' => $patch]);
    }
}
