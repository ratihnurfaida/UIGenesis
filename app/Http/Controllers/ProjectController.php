<?php
// Mengelola penyimpanan dan penghapusan proyek.

namespace App\Http\Controllers;

use App\Support\ReadableCode;
use App\Support\MultipleDraftManager as Drafts;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class ProjectController
{
    private const CATEGORIES = [
        'commerce' => 'E-commerce',
        'productivity' => 'Produktivitas',
        'education' => 'Edukasi',
        'wellness' => 'Kesehatan & kebugaran',
        'food' => 'Kuliner', 'portfolio' => 'Portofolio', 'content' => 'Konten & komunitas',
    ];

    // Memvalidasi dan menyimpan data baru.
    public function store(Request $request): JsonResponse
    {
        $payload = $this->validatedPayload($request);
        $envelope = $this->saveEnvelope($request);
        $projectId = $payload['project_id'] ?? null;
        unset($payload['project_id']);
        [$project, $replayed] = $this->persist($request, $payload, $projectId, $envelope);
        return response()->json(['project' => $project, 'replayed' => $replayed], $replayed ? 200 : 201);
    }

    // Memperbarui data setelah pemeriksaan akses.
    public function update(Request $request, string $project): JsonResponse
    {
        $payload = $this->validatedPayload($request);
        $envelope = $this->saveEnvelope($request);
        if (isset($payload['project_id']) && $payload['project_id'] !== $project) abort(422, 'Identitas proyek tidak cocok.');
        unset($payload['project_id']);
        [$saved, $replayed] = $this->persist($request, $payload, $project, $envelope);
        return response()->json(['project' => $saved, 'replayed' => $replayed]);
    }

    // Memeriksa identitas permintaan dan revision.
    private function saveEnvelope(Request $request): array
    {
        return $request->validate([
            'request_id' => ['required', 'uuid'],
            'draft_id' => ['nullable', 'integer', 'min:1'],
            'revision' => ['required_with:draft_id', 'nullable', 'integer', 'min:1', 'max:'.(PHP_INT_MAX - 1)],
        ]);
    }

    // Menghapus data setelah pemeriksaan akses.
    public function destroy(Request $request, string $project): JsonResponse
    {
        $userId = $this->userId($request);
        DB::transaction(function () use ($userId, $project) {
            Drafts::lockUser($userId);
            Drafts::project($userId, $project);
            if (DB::table('exports')->where('project_id', $project)->exists()) {
                Drafts::conflict('Proyek memiliki riwayat ekspor dan tidak dapat dihapus.');
            }
            if (DB::table('generation_runs')->where('project_id', $project)->exists()) {
                Drafts::conflict('Proyek memiliki riwayat generasi dan tidak dapat dihapus.');
            }
            DB::table('projects')->where('user_id', $userId)->where('id', $project)->delete();
        }, 3);
        return response()->json(['ok' => true]);
    }

    // Menghapus data milik pengguna yang memenuhi syarat.
    public function destroyAll(Request $request): JsonResponse
    {
        $userId = $this->userId($request);
        DB::transaction(function () use ($userId) {
            Drafts::lockUser($userId);
            $ids = DB::table('projects')->where('user_id', $userId)->lockForUpdate()->pluck('id');
            if (DB::table('exports')->whereIn('project_id', $ids)->exists()) {
                Drafts::conflict('Ada proyek dengan riwayat ekspor yang tidak dapat dihapus.');
            }
            if (DB::table('generation_runs')->whereIn('project_id', $ids)->exists()) {
                Drafts::conflict('Ada proyek dengan riwayat generasi yang tidak dapat dihapus.');
            }
            DB::table('projects')->where('user_id', $userId)->delete();
        }, 3);
        return response()->json(['ok' => true]);
    }

    public function importLegacy(Request $request): JsonResponse
    {
        $data = $request->validate(['projects' => ['required', 'array', 'max:100']]);
        $imported = [];
        foreach ($data['projects'] as $candidate) {
            if (!is_array($candidate)) continue;
            $payload = $this->legacyPayload($candidate);
            try {
                $existing = DB::table('projects')->where('user_id', $this->userId($request))->where('name', $payload['name'])->first();
                if ($existing) continue;
                [$saved] = $this->persist($request, $payload, null, ['request_id' => (string) Str::uuid()]);
                $imported[] = $saved;
            } catch (Throwable $exception) {
                report($exception);
            }
        }
        return response()->json(['projects' => $imported]);
    }

    // Memvalidasi data sebelum penyimpanan.
    private function validatedPayload(Request $request): array
    {
        $input = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'project_id' => ['nullable', 'string', 'max:32', 'regex:/^PRJ-[0-9]{6,}$/D'],
            'brand' => ['required', 'string', 'max:80'],
            'logo' => ['nullable', 'string', 'max:550000'],
            'type' => ['required', 'in:landing,ecommerce,saas,portfolio,blog,dashboard,cafe,course,academy,classroom,library,travel,kindergarten,beauty,architecture,restaurant,wellness,event,hotel,fitness,saltbox,aurelia_finch,discover,lexa,mend,showcase,hollr,velora,sehatprima,lantera,maribertemu,smacendikia,pendoporasa'],
            'font' => ['required', 'string', 'max:80'],
            'radius' => ['required', 'in:sharp,soft,rounded'],
            'mode' => ['required', 'in:light,dark'],
            'harmony' => ['nullable', 'string', 'max:40'],
            'colors' => ['required', 'array'],
            'colors.primary' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'colors.secondary' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'colors.accent' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'colors.background' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'colors.text' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'application' => ['nullable', 'array'],
            'application.generationMode' => ['nullable', 'in:template,ai'],
            'application.name' => ['nullable', 'string', 'max:80'],
            'application.category' => ['nullable', 'in:commerce,productivity,education,wellness,food,portfolio,content'],
            'application.style' => ['nullable', 'in:modern,playful,elegant,natural,minimal'],
            'application.site_structure' => ['nullable', 'in:single_page,multi_page'],
            'application.framework' => ['nullable', 'in:html,react,next,laravel'],
            'application.css_framework' => ['nullable', 'in:css,tailwind'],
            'application.pages' => ['nullable', 'array', 'max:12'],
            'application.pages.*' => ['string', 'max:80'],
            'application.deletedTemplatePages' => ['nullable', 'array', 'max:12'],
            'application.deletedTemplatePages.*' => ['string', 'max:80'],
            'application.prototypePageLabels' => ['nullable', 'array', 'max:12'],
            'application.prototypePageLabels.*' => ['string', 'max:80'],
            'application.features' => ['nullable', 'array', 'max:16'],
            'application.features.*' => ['string', 'max:80'],
            'application.aiMockup' => ['nullable', 'array'],
            'currentPage' => ['nullable', 'string', 'max:80'],
            'customHtml' => ['nullable', 'string', 'max:1000000'],
            'customPages' => ['nullable', 'array', 'max:12'],
            'customPages.*' => ['string', 'max:1000000'],
            'paletteId' => ['nullable', 'string', 'regex:/^PAL-[0-9]{6,}$/'],
            'created' => ['nullable', 'integer'],
        ]);

        return $input;
    }

    // Menyimpan data beserta riwayatnya.
    private function persist(Request $request, array $payload, ?string $projectId, array $envelope): array
    {
        $userId = $this->userId($request);
        $now = now();
        $app = $payload['application'] ?? [];
        $aiMockup = is_array($app['aiMockup'] ?? null) ? $app['aiMockup'] : [];
        $plannedPageCount = is_array($app['pages'] ?? null) ? count($app['pages']) : 0;
        $generatedPageCount = is_array($aiMockup['pages'] ?? null) ? count($aiMockup['pages']) : 0;
        $generationIncomplete = ($app['generationMode'] ?? null) === 'ai'
            && (($aiMockup['isGenerating'] ?? false)
                || (array_key_exists('generationComplete', $aiMockup) && !$aiMockup['generationComplete'])
                || (!empty($aiMockup['generationComplete']) && $generatedPageCount < $plannedPageCount));
        if ($generationIncomplete) {
            throw ValidationException::withMessages(['application' => 'Tunggu sampai semua halaman selesai dibuat sebelum menyimpan proyek.']);
        }
        $categoryCode = $app['category'] ?? 'commerce';
        $styleCode = $app['style'] ?? 'modern';
        $typeCode = $payload['type'];
        $draftId = isset($envelope['draft_id']) ? (int) $envelope['draft_id'] : null;
        $revision = isset($envelope['revision']) ? (int) $envelope['revision'] : null;
        $key = $envelope['request_id'];
        $hash = Drafts::fingerprint([$payload, $projectId, $draftId, $revision]);

        return DB::transaction(function () use ($payload, $app, $categoryCode, $styleCode, $typeCode, $userId, $projectId, $draftId, $revision, $key, $hash, $now): array {
            Drafts::lockUser($userId);
            $receipt = Drafts::receipt($userId, ['project_created', 'project_updated'], $key, $hash);
            if ($receipt) {
                if (!$receipt['project_id']) Drafts::conflict('Proyek dari permintaan ini sudah dihapus.');
                Drafts::project($userId, (string) $receipt['project_id']);
                $snapshot = DB::table('project_versions')->where('project_id', $receipt['project_id'])
                    ->where('version_number', $receipt['version'])->value('snapshot');
                if (!$snapshot) Drafts::conflict('Versi dari permintaan ini tidak tersedia.');
                return [json_decode($snapshot, true, 512, JSON_THROW_ON_ERROR), true];
            }

            $draft = $draftId ? Drafts::draft($userId, $draftId) : null;
            if ($draft) {
                Drafts::checkRevision($draft, $revision);
                $linked = $draft->project_id === null ? null : (string) $draft->project_id;
                $storedPayload = json_decode($draft->payload, true, 512, JSON_THROW_ON_ERROR);
                $legacyLink = Drafts::projectReference(is_array($storedPayload) ? $storedPayload : [], null);
                if ($legacyLink !== null && $legacyLink !== $linked) {
                    Drafts::conflict('Tautan proyek pada draft lama perlu diselesaikan sebelum menyimpan.');
                }
                if ($projectId !== null && $linked !== $projectId) {
                    Drafts::conflict('Draft tidak terhubung ke proyek ini.');
                }
                $projectId ??= $linked;
            }
            $existing = Drafts::project($userId, $projectId);
            if ($existing && $existing->flow_status === 'completed' && !$draft) {
                Drafts::conflict('Buat atau buka draft perubahan sebelum menyimpan proyek.');
            }

            $categoryId = $this->lookup('app_categories', $categoryCode, self::CATEGORIES[$categoryCode] ?? $categoryCode);
            $styleId = $this->lookup('design_styles', $styleCode, ucfirst($styleCode), 'Gaya desain aplikasi.');
            $typeId = $this->lookup('website_types', $typeCode, ucfirst($typeCode), 'Jenis website proyek.');
            $fontId = DB::table('fonts')->where('name', $payload['font'])->value('id');
            if (!$fontId) {
                $newFontId = ReadableCode::nextId('fonts');
                $fontId = DB::table('fonts')->where('name', $payload['font'])->lockForUpdate()->value('id');
                if (!$fontId) {
                    $fontId = $newFontId;
                    DB::table('fonts')->insert([
                        'id' => $fontId, 'name' => $payload['font'], 'css_family' => $payload['font'],
                        'category' => 'sans-serif',
                        'is_active' => true,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
            $projectRow = [
                'user_id' => $userId,
                'app_category_id' => $categoryId,
                'design_style_id' => $styleId,
                'website_type_id' => $typeId,
                'font_id' => $fontId,
                'name' => $payload['name'],
                'flow_status' => 'completed',
                'updated_at' => $now,
            ];

            if ($projectId) {
                DB::table('projects')->where('user_id', $userId)->where('id', $projectId)->update($projectRow);
                $id = $projectId;
            } else {
                $projectRow['created_at'] = $now;
                $id = ReadableCode::nextId('projects');
                DB::table('projects')->insert(['id' => $id, ...$projectRow]);
            }

            $paletteId = $this->syncPalette($id, $userId, $payload['paletteId'] ?? null, $styleId, $payload['colors'], $now);
            $snapshot = [
                'id' => $id,
                'name' => $payload['name'],
                'brand' => $payload['brand'],
                'logo' => $payload['logo'] ?? null,
                'type' => $payload['type'],
                'font' => $payload['font'],
                'radius' => $payload['radius'],
                'mode' => $payload['mode'],
                'harmony' => $payload['harmony'] ?? 'analogous',
                'colors' => $payload['colors'],
                'application' => $app ?: null,
                'currentPage' => $payload['currentPage'] ?? null,
                'customHtml' => $payload['customHtml'] ?? null,
                'customPages' => $payload['customPages'] ?? [],
                'paletteId' => $paletteId,
                'created' => $payload['created'] ?? $now->getTimestampMs(),
                'updated' => $now->getTimestampMs(),
            ];

            $version = ((int) DB::table('project_versions')->where('project_id', $id)->max('version_number')) + 1;
            DB::table('project_versions')->insert([
                'project_id' => $id,
                'version_number' => $version,
                'created_by_user_id' => $userId,
                'snapshot' => json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
                'note' => $version === 1 ? 'Proyek disimpan' : 'Perubahan proyek disimpan',
                'created_at' => $now,
            ]);

            $this->syncProjectOptions($id, $categoryId, $categoryCode, $app);
            Drafts::log($userId, $id, $version === 1 ? 'project_created' : 'project_updated', [
                'name' => $payload['name'], 'version' => $version, 'request_id' => $key, 'request_hash' => $hash,
            ]);

            if ($draftId) {
                $deleted = DB::table('user_drafts')->where('id', $draftId)->where('user_id', $userId)
                    ->where('revision', $revision)->delete();
                if ($deleted !== 1) Drafts::conflict('Revision draft berubah.');
            }

            return [$snapshot, false];
        }, 3);
    }

    // Menyelaraskan pilihan proyek yang tersimpan.
    private function syncProjectOptions(string $projectId, string $categoryId, string $categoryCode, array $app): void
    {
        $now = now();
        $pageRows = [];
        foreach (array_values(array_unique($app['pages'] ?? [])) as $order => $name) {
            $code = Str::limit($categoryCode.'_'.Str::slug($name, '_'), 40, '');
            $pageId = DB::table('page_options')->where('app_category_id', $categoryId)->where('code', $code)->value('id');
            if (!$pageId) {
                $pageId = ReadableCode::nextId('page_options');
                DB::table('page_options')->insert([
                    'id' => $pageId, 'app_category_id' => $categoryId, 'code' => $code, 'name' => $name,
                    'sort_order' => $order, 'created_at' => $now, 'updated_at' => $now,
                ]);
            }
            if ($pageId) {
                $aiPage = collect($app['aiMockup']['pages'] ?? [])->firstWhere('name', $name);
                $pageRows[] = [
                    'project_id' => $projectId, 'page_option_id' => $pageId, 'sort_order' => $order,
                    'slug' => Str::limit(Str::slug($name), 100, ''),
                    'ui_schema' => $aiPage ? json_encode($aiPage, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
                    'created_at' => $now, 'updated_at' => $now,
                ];
            }
        }
        DB::table('projects_pages')->where('project_id', $projectId)->delete();
        if ($pageRows) DB::table('projects_pages')->insert($pageRows);

        $featureIds = [];
        foreach (array_values(array_unique($app['features'] ?? [])) as $order => $name) {
            $code = Str::limit($categoryCode.'_'.Str::slug($name, '_'), 40, '');
            $featureId = DB::table('feature_options')->where('app_category_id', $categoryId)->where('code', $code)->value('id');
            if (!$featureId) {
                $featureId = ReadableCode::nextId('feature_options');
                DB::table('feature_options')->insert([
                    'id' => $featureId, 'app_category_id' => $categoryId, 'code' => $code, 'name' => $name,
                    'sort_order' => $order, 'created_at' => $now, 'updated_at' => $now,
                ]);
            }
            if ($featureId) $featureIds[] = ['project_id' => $projectId,
                'feature_option_id' => $featureId,
                'created_at' => $now,
                'updated_at' => $now];
        }
        DB::table('project_features')->where('project_id', $projectId)->delete();
        if ($featureIds) DB::table('project_features')->insertOrIgnore($featureIds);
    }

    // Menyelaraskan palet dengan data proyek.
    private function syncPalette(string $projectId, string $userId, ?string $paletteId, string $styleId, array $colors, $now): string
    {
        if ($paletteId && !DB::table('palettes')->where('id', $paletteId)->where(function ($query) use ($userId) {
            $query->whereNull('user_id')->orWhere('user_id', $userId);
        })->exists()) {
            throw ValidationException::withMessages(['paletteId' => 'Palet tidak tersedia untuk akun ini.']);
        }
        if (!$paletteId) {
            $currentPaletteId = DB::table('project_palettes')->where('project_id', $projectId)->value('palette_id');
            if ($currentPaletteId) {
                $storedColors = DB::table('palette_colors')->where('palette_id', $currentPaletteId)->pluck('hex_value', 'role')->all();
                $sameColors = true;
                foreach ($colors as $role => $hex) if (strtoupper($storedColors[$role] ?? '') !== strtoupper($hex)) $sameColors = false;
                if ($sameColors) $paletteId = (string) $currentPaletteId;
            }
        } else {
            $storedColors = DB::table('palette_colors')->where('palette_id', $paletteId)->pluck('hex_value', 'role')->all();
            foreach ($colors as $role => $hex) {
                if (strtoupper($storedColors[$role] ?? '') !== strtoupper($hex)) {
                    $paletteId = null;
                    break;
                }
            }
        }
        DB::table('project_palettes')->where('project_id', $projectId)->delete();
        if (!$paletteId) {
            $paletteId = ReadableCode::nextId('palettes');
            DB::table('palettes')->insert([
                'id' => $paletteId,
                'user_id' => $userId,
                'design_style_id' => $styleId,
                'name' => 'Palet proyek',
                'source' => 'custom',
                'created_at' => $now, 'updated_at' => $now,
            ]);
            $rows = [];
            foreach ($colors as $role => $hex) $rows[] = ['palette_id' => $paletteId,
                'role' => $role,
                'hex_value' => strtoupper($hex),
                'created_at' => $now,
                'updated_at' => $now];
            DB::table('palette_colors')->insert($rows);
        } else {
            $ownsPalette = DB::table('palettes')->where('id', $paletteId)->where(function ($query) use ($userId): void {
                $query->whereNull('user_id')->orWhere('user_id', $userId);
            })->exists();
            if (!$ownsPalette) throw ValidationException::withMessages(['paletteId' => 'Palet tidak tersedia untuk akun ini.']);
        }
        DB::table('project_palettes')->insert([
            'project_id' => $projectId, 'palette_id' => $paletteId,
            'is_selected' => true, 'selected_at' => $now, 'created_at' => $now, 'updated_at' => $now,
        ]);
        return (string) $paletteId;
    }

    private function lookup(string $table, string $code, string $name, ?string $description = null): string
    {
        $now = now();
        $row = ['code' => $code, 'name' => $name, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now];
        if ($table === 'design_styles' || $table === 'website_types') $row['description'] = $description;
        $id = DB::table($table)->where('code', $code)->value('id');
        if ($id) return (string) $id;
        $id = ReadableCode::nextId($table);
        $existing = DB::table($table)->where('code', $code)->lockForUpdate()->value('id');
        if ($existing) return (string) $existing;
        DB::table($table)->insert(['id' => $id, ...$row]);
        return $id;
    }

    private function legacyPayload(array $legacy): array
    {
        $type = in_array($legacy['type'] ?? null, ['landing', 'ecommerce', 'saas', 'portfolio', 'blog', 'dashboard'], true) ? $legacy['type'] : 'landing';
        $colors = is_array($legacy['colors'] ?? null) ? $legacy['colors'] : [];
        $fallbacks = ['primary' => '#456B78',
            'secondary' => '#A8C0BF',
            'accent' => '#D28D6E',
            'background' => '#F6F7F5',
            'text' => '#29373A'];
        foreach ($fallbacks as $role => $fallback) if (!is_string($colors[$role] ?? null) || !preg_match('/^#[0-9A-Fa-f]{6}$/', $colors[$role])) $colors[$role] = $fallback;
        return [
            'name' => mb_substr((string) ($legacy['name'] ?? $legacy['brand'] ?? 'Proyek lama'), 0, 120),
            'brand' => mb_substr((string) ($legacy['brand'] ?? $legacy['name'] ?? 'Aplikasi Baru'), 0, 80),
            'logo' => $legacy['logo'] ?? null, 'type' => $type,
            'font' => mb_substr((string) ($legacy['font'] ?? 'Inter'), 0, 80),
            'radius' => in_array($legacy['radius'] ?? null, ['sharp', 'soft', 'rounded'], true) ? $legacy['radius'] : 'rounded',
            'mode' => in_array($legacy['mode'] ?? null, ['light', 'dark'], true) ? $legacy['mode'] : 'light',
            'harmony' => $legacy['harmony'] ?? 'analogous', 'colors' => $colors,
            'application' => is_array($legacy['application'] ?? null) ? $legacy['application'] : [],
            'currentPage' => $legacy['currentPage'] ?? null, 'customHtml' => $legacy['customHtml'] ?? null,
            'customPages' => is_array($legacy['customPages'] ?? null) ? $legacy['customPages'] : [],
            'paletteId' => null, 'created' => (int) ($legacy['created'] ?? round(microtime(true) * 1000)),
        ];
    }

    // Mengambil identitas pengguna dari sesi.
    private function userId(Request $request): string
    {
        return (string) $request->session()->get('uig_user_id', '');
    }

}
