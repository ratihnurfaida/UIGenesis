<?php
// Menangani perubahan section desain dengan AI.

namespace App\Http\Controllers;

use App\Support\AiElementProvider;
use App\Support\AiElementSource;
use App\Support\AiSectionPatch;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use InvalidArgumentException;
use Throwable;

final class AiSectionEditController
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
        ]);
        $user = (string) $request->session()->get('uig_user_id', '');
        $ref = ['draft_id' => isset($data['draft_id']) ? (int) $data['draft_id'] : null,
            'project_id' => $data['project_id'] ?? null,
            'revision' => isset($data['revision']) ? (int) $data['revision'] : null];
        try {
            $source = $sources->load($user, $ref['draft_id'], $ref['project_id'], $ref['revision'], $data['page']);
            abort_unless(hash_equals(hash('sha256', $source['html']), $data['source_hash']), 409, 'Desain telah berubah.');
            $target = AiSectionPatch::target($source['html'], $data['path'], $data['tag'], $data['target_id'], $source['namespace'], $source['singleIndex']);
            $proposal = $provider->proposeSection(['kind' => $target['kind'], 'nodes' => $target['nodes'],
                'canMove' => $target['complete']], $data['instruction']);
            $patch = AiSectionPatch::validate($proposal, $target);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (HttpResponseException|\Symfony\Component\HttpKernel\Exception\HttpExceptionInterface $e) {
            throw $e;
        } catch (ConnectionException $e) {
            return response()->json(['message' => 'Respons AI melewati batas waktu. Periksa hasil sebelum mencoba lagi.'], 504);
        } catch (\App\Support\AiBudgetException $e) {
            return response()->json(['message' => $e->getMessage()], 503);
        } catch (Throwable $e) {
            return response()->json(['message' => 'Provider AI belum dapat menghasilkan usulan section. Coba lagi.'], 503);
        }
        $ticket = ['purpose' => 'section',
            'user' => $user,
            'ref' => $ref,
            'page' => $data['page'],
            'hash' => $data['source_hash'],
            'path' => $data['path'], 'tag' => $data['tag'], 'id' => $data['target_id'],
            'version' => $source['version'], 'patch' => $patch, 'expires' => time() + 600];
        return response()->json(['patch' => $patch,
            'ticket' => Crypt::encryptString(json_encode($ticket, JSON_THROW_ON_ERROR))]);
    }

    // Memeriksa dan menerapkan perubahan yang disetujui.
    public function confirm(Request $request, AiElementSource $sources): JsonResponse
    {
        $data = $request->validate(['ticket' => ['required', 'string', 'max:30000']]);
        try { $ticket = json_decode(Crypt::decryptString($data['ticket']), true, 32, JSON_THROW_ON_ERROR); }
        catch (Throwable $e) { return response()->json(['message' => 'Usulan tidak valid.'], 422); }
        $user = (string) $request->session()->get('uig_user_id', '');
        abort_unless(($ticket['purpose'] ?? null) === 'section' && ($ticket['user'] ?? null) === $user
            && ($ticket['expires'] ?? 0) >= time(), 403, 'Usulan kedaluwarsa atau tidak diizinkan.');
        $ref = $ticket['ref'];
        $source = $sources->load($user, $ref['draft_id'], $ref['project_id'], $ref['revision'], $ticket['page']);
        abort_unless($source['version'] === $ticket['version'] && hash_equals(hash('sha256', $source['html']), $ticket['hash']), 409, 'Desain telah berubah.');
        try {
            $target = AiSectionPatch::target($source['html'], $ticket['path'], $ticket['tag'], $ticket['id'], $source['namespace'], $source['singleIndex']);
            $patch = AiSectionPatch::validate($ticket['patch'], $target);
        } catch (InvalidArgumentException $e) { return response()->json(['message' => $e->getMessage()], 422); }
        return response()->json(['patch' => $patch]);
    }
}
