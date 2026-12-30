<?php
// Mengelola draft dan revision milik pengguna.

namespace App\Http\Controllers;

use App\Support\MultipleDraftManager as Drafts;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserDraftController
{
    // Mengambil identitas pengguna dari sesi.
    private function userId(Request $request): string
    {
        return (string) $request->session()->get('uig_user_id', '');
    }

    private function draftId(string $value): int
    {
        $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        abort_if($id === false, 404, 'Draft tidak ditemukan.');
        return $id;
    }

    private function rules(): array
    {
        return [
            'payload' => ['required', 'array', 'max:40'],
            'project_id' => ['nullable', 'string', 'max:32', 'regex:/^PRJ-[0-9]{6,}$/D'],
        ];
    }

    // Laravel's array input representation loses the distinction between {} and [].
    // Retain the validated JSON payload's original types for draft storage.
    private function payloadJson(Request $request): ?string
    {
        if (!$request->isJson()) return null;
        $body = json_decode($request->getContent(), false, 512, JSON_THROW_ON_ERROR);
        if (!isset($body->payload)) return null;
        return json_encode($body->payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }

    // Mengambil data yang dipilih pengguna.
    public function show(Request $request, string $draft): JsonResponse
    {
        return response()->json(['draft' => Drafts::format(Drafts::draft($this->userId($request), $this->draftId($draft), false))]);
    }

    // Memvalidasi dan menyimpan data baru.
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([...$this->rules(),
            'request_id' => ['required', 'uuid'],
            'draft_id' => ['prohibited']]);
        $result = Drafts::create($this->userId($request), $data['payload'], $data['project_id'] ?? null,
            $data['request_id'], $this->payloadJson($request));
        return $this->result($result, $result['replayed'] ? 200 : 201);
    }

    // Memperbarui data setelah pemeriksaan akses.
    public function update(Request $request, ?string $draft = null): JsonResponse
    {
        // The existing PUT /user-draft remains available with an explicit draft_id.
        $data = $request->validate([...$this->rules(), 'draft_id' => ['nullable', 'integer', 'min:1'],
            'revision' => ['nullable', 'integer', 'min:1', 'max:'.(PHP_INT_MAX - 1)],
            'request_id' => ['nullable', 'uuid']]);
        $draft = $draft === null ? null : $this->draftId($draft);
        if ($draft !== null && isset($data['draft_id']) && $draft !== (int) $data['draft_id']) {
            abort(422, 'Identitas draft tidak cocok.');
        }
        $id = $draft ?? ($data['draft_id'] ?? null);
        if ($id === null) {
            abort(422, 'draft_id wajib untuk memperbarui draft.');
        }
        $request->validate(['revision' => ['required', 'integer', 'min:1', 'max:'.(PHP_INT_MAX - 1)]]);
        return $this->result(Drafts::update($this->userId($request), (int) $id, (int) $data['revision'],
            $data['payload'], $data['project_id'] ?? null, $data['request_id'] ?? null, $this->payloadJson($request)));
    }

    // Menghapus data setelah pemeriksaan akses.
    public function destroy(Request $request, string $draft): JsonResponse
    {
        $data = $request->validate(['revision' => ['required', 'integer', 'min:1', 'max:'.(PHP_INT_MAX - 1)]]);
        Drafts::destroy($this->userId($request), $this->draftId($draft), (int) $data['revision']);
        return response()->json(['ok' => true]);
    }

    private function result(array $result, int $status = 200): JsonResponse
    {
        return response()->json(['ok' => true, ...$result,
            'draft_id' => $result['draft']['draft_id'], 'project_id' => $result['draft']['project_id'],
            'revision' => $result['draft']['revision']], $status);
    }
}
