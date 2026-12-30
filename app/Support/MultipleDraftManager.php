<?php
// Mengelola identitas, revision, dan konflik draft.

namespace App\Support;

use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class MultipleDraftManager
{
    // Mengunci data pengguna selama transaksi draft.
    public static function lockUser(string $userId): void
    {
        abort_unless(DB::table('users')->where('id', $userId)->lockForUpdate()->first(['id']), 401);
    }

    public static function project(string $userId, ?string $id, bool $lock = true): ?object
    {
        if ($id === null) return null;
        $query = DB::table('projects')->where('id', $id)->where('user_id', $userId);
        $row = ($lock ? $query->lockForUpdate() : $query)->first();
        abort_unless($row, 404, 'Proyek tidak ditemukan.');
        return $row;
    }

    public static function draft(string $userId, int $id, bool $lock = true): object
    {
        $query = DB::table('user_drafts')->where('user_id', $userId)->where('id', $id);
        $row = ($lock ? $query->lockForUpdate() : $query)->first();
        abort_unless($row, 404, 'Draft tidak ditemukan.');
        return $row;
    }

    public static function conflict(string $message, array $details = []): never
    {
        throw new HttpResponseException(response()->json([
            'ok' => false, 'code' => 'draft_conflict', 'message' => $message, ...$details,
        ], 409));
    }

    // Memeriksa referensi proyek pada draft.
    public static function projectReference(array $payload, ?string $explicit): ?string
    {
        if (isset($payload['state']) && !is_array($payload['state'])) {
            throw ValidationException::withMessages(['payload.state' => 'State draft tidak valid.']);
        }
        $refs = [];
        foreach ([$explicit, $payload['editingId'] ?? null, $payload['state']['projectId'] ?? null] as $ref) {
            if ($ref === null || $ref === '') continue;
            if (!is_string($ref) || !preg_match('/^PRJ-[0-9]{6,}$/D', $ref) || strlen($ref) > 32) {
                throw ValidationException::withMessages(['project_id' => 'Referensi proyek tidak valid.']);
            }
            $refs[$ref] = true;
        }
        if (count($refs) > 1) {
            throw ValidationException::withMessages(['project_id' => 'Referensi proyek dalam draft tidak cocok.']);
        }
        return array_key_first($refs);
    }

    // Menolak perubahan dari revision yang sudah lama.
    public static function checkRevision(object $draft, int $revision): void
    {
        if ((int) $draft->revision !== $revision) {
            self::conflict('Draft telah berubah. Muat versi terbaru sebelum menyimpan.', [
                'draft_id' => (int) $draft->id, 'revision' => (int) $draft->revision,
            ]);
        }
    }

    public static function format(object $draft): array
    {
        return [
            'draft_id' => (int) $draft->id,
            'project_id' => $draft->project_id === null ? null : (string) $draft->project_id,
            'revision' => (int) $draft->revision,
            'payload' => (array) json_decode($draft->payload, false, 512, JSON_THROW_ON_ERROR),
            'created_at' => $draft->created_at,
            'updated_at' => $draft->updated_at,
        ];
    }

    // Stable across JSON object key order, while preserving array order.
    public static function fingerprint(array $value): string
    {
        $sort = function (array $item) use (&$sort): array {
            if (!array_is_list($item)) ksort($item);
            foreach ($item as &$entry) {
                if (is_array($entry)) $entry = $sort($entry);
                elseif ($entry instanceof \stdClass) $entry = (object) $sort((array) $entry);
            }
            return $item;
        };
        return hash('sha256', json_encode($sort($value), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
    }

    // Existing activity log rows serve as durable, account-scoped retry receipts.
    // Call while holding the user row lock inside the same transaction.
    public static function receipt(string $userId, array $actions, string $key, string $hash, ?string $legacyHash = null): ?array
    {
        $row = DB::table('activity_logs')->where('user_id', $userId)->whereIn('action', $actions)
            ->where('metadata->request_id', $key)->first(['project_id', 'metadata']);
        if (!$row) return null;
        $meta = json_decode($row->metadata, true, 512, JSON_THROW_ON_ERROR);
        $storedHash = (string) ($meta['request_hash'] ?? '');
        if (!hash_equals($storedHash, $hash) && ($legacyHash === null || !hash_equals($storedHash, $legacyHash))) {
            self::conflict('request_id sudah digunakan untuk permintaan berbeda.');
        }
        return ['project_id' => $row->project_id, ...$meta];
    }

    public static function log(string $userId, ?string $projectId, string $action, array $metadata): void
    {
        DB::table('activity_logs')->insert([
            'user_id' => $userId, 'project_id' => $projectId, 'action' => $action,
            'metadata' => json_encode($metadata, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            'created_at' => now(),
        ]);
    }

    // Membuat data baru setelah validasi.
    public static function create(string $userId, array $payload, ?string $explicit, string $requestId, ?string $payloadJson = null): array
    {
        $projectId = self::projectReference($payload, $explicit);
        $legacyHash = self::fingerprint([$payload, $projectId]);
        $hash = $payloadJson === null ? $legacyHash : self::fingerprint([json_decode($payloadJson, false, 512, JSON_THROW_ON_ERROR), $projectId]);
        return DB::transaction(function () use ($userId, $payload, $projectId, $requestId, $hash, $legacyHash, $payloadJson) {
            self::lockUser($userId);
            $receipt = self::receipt($userId, ['draft_created'], $requestId, $hash, $legacyHash);
            if ($receipt) {
                $draft = DB::table('user_drafts')->where('user_id', $userId)->where('id', $receipt['draft_id'])->first();
                if (!$draft) self::conflict('Draft dari permintaan ini sudah ditutup.');
                return ['draft' => self::format($draft), 'replayed' => true];
            }
            self::project($userId, $projectId);
            if ($projectId !== null) {
                $existing = DB::table('user_drafts')->where('project_id', $projectId)->where('user_id', $userId)->first();
                if ($existing) self::conflict('Proyek sudah memiliki draft perubahan.', [
                    'draft_id' => (int) $existing->id, 'revision' => (int) $existing->revision,
                ]);
            }
            $id = DB::table('user_drafts')->insertGetId([
                'user_id' => $userId, 'project_id' => $projectId, 'revision' => 1,
                'payload' => $payloadJson ?? json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
                'created_at' => now(), 'updated_at' => now(),
            ]);
            self::log($userId, $projectId, 'draft_created', ['request_id' => $requestId,
                'request_hash' => $hash,
                'draft_id' => $id]);
            return ['draft' => self::format(self::draft($userId, $id, false)), 'replayed' => false];
        }, 3);
    }

    // Memperbarui data setelah pemeriksaan akses.
    public static function update(string $userId, int $id, int $revision, array $payload, ?string $explicit, ?string $requestId = null, ?string $payloadJson = null): array
    {
        $reference = self::projectReference($payload, $explicit);
        $hash = $requestId === null ? null : self::fingerprint([$id, $revision,
            $payloadJson === null ? $payload : json_decode($payloadJson, false, 512, JSON_THROW_ON_ERROR), $reference]);
        return DB::transaction(function () use ($userId, $id, $revision, $payload, $reference, $requestId, $hash, $payloadJson) {
            self::lockUser($userId);
            $draft = self::draft($userId, $id);
            if ($requestId !== null && ($receipt = self::receipt($userId, ['draft_updated'], $requestId, $hash))) {
                // A replay acknowledges only the original revision, even if another tab has since saved.
                $ack = self::format($draft);
                $ack['revision'] = (int) $receipt['revision'];
                $ack['project_id'] = $receipt['project_id'];
                $ack['payload'] = $payloadJson === null ? $payload : (array) json_decode($payloadJson, false, 512, JSON_THROW_ON_ERROR);
                return ['draft' => $ack, 'replayed' => true, 'current_revision' => (int) $draft->revision];
            }
            // Tolak penyimpanan jika versi draft sudah berubah.
            self::checkRevision($draft, $revision);
            $projectId = $draft->project_id === null ? null : (string) $draft->project_id;
            if ($projectId !== null && $reference !== null && $projectId !== $reference) {
                self::conflict('Draft terhubung ke proyek lain.');
            }
            $projectId ??= $reference;
            self::project($userId, $projectId);
            if ($projectId !== null && DB::table('user_drafts')->where('project_id', $projectId)->where('id', '<>', $id)->exists()) {
                self::conflict('Proyek sudah memiliki draft perubahan.');
            }
            $changed = DB::table('user_drafts')->where('id', $id)->where('user_id', $userId)->where('revision', $revision)
                ->update([
                    'project_id' => $projectId, 'revision' => DB::raw('revision + 1'),
                    'payload' => $payloadJson ?? json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
                    'updated_at' => now(),
                ]);
            if ($changed !== 1) self::conflict('Revision draft berubah.');
            if ($requestId !== null) {
                self::log($userId, $projectId, 'draft_updated', [
                    'request_id' => $requestId,
                    'request_hash' => $hash,
                    'draft_id' => $id,
                    'revision' => $revision + 1,
                ]);
            }
            return ['draft' => self::format(self::draft($userId, $id, false)), 'replayed' => false,
                'current_revision' => $revision + 1];
        }, 3);
    }

    // Menghapus data setelah pemeriksaan akses.
    public static function destroy(string $userId, int $id, int $revision): void
    {
        DB::transaction(function () use ($userId, $id, $revision) {
            self::lockUser($userId);
            $draft = self::draft($userId, $id);
            self::checkRevision($draft, $revision);
            DB::table('user_drafts')->where('id', $id)->where('user_id', $userId)->where('revision', $revision)->delete();
        }, 3);
    }
}
