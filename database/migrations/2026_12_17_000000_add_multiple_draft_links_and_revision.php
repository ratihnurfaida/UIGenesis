<?php
// Menyiapkan relasi dan penyimpanan beberapa draft.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Menerapkan perubahan struktur database.
    public function up(): void
    {
        // MySQL DDL commits implicitly. Verify the expected starting schema first.
        if (DB::getDriverName() !== 'mysql'
            || Schema::hasColumn('user_drafts', 'project_id')
            || Schema::hasColumn('user_drafts', 'revision')) {
            throw new RuntimeException('Unexpected database schema for multiple drafts.');
        }

        Schema::table('projects', function (Blueprint $table): void {
            $table->unique(['id', 'user_id'], 'projects_draft_owner_unique');
        });

        Schema::table('user_drafts', function (Blueprint $table): void {
            $table->string('project_id', 32)->nullable();
            $table->unsignedBigInteger('revision')->default(1);
            $table->index(['user_id', 'updated_at'], 'user_drafts_owner_updated_index');
            $table->unique('project_id', 'user_drafts_project_unique');
        });

        Schema::table('user_drafts', function (Blueprint $table): void {
            $table->foreign(['project_id', 'user_id'], 'user_drafts_project_owner_foreign')
                ->references(['id', 'user_id'])->on('projects')
                ->cascadeOnDelete()->restrictOnUpdate();
        });

        // Count references from both paths before linking. Ambiguous references,
        // duplicates and foreign owners remain untouched for manual review.
        // The grouped derived tables are materialized by MySQL.
        DB::transaction(function (): void {
            $editing = "JSON_EXTRACT(d.payload, '$.editingId')";
            $state = "JSON_EXTRACT(d.payload, '$.state.projectId')";
            $sourceA = "JSON_EXTRACT(payload, '$.editingId')";
            $sourceB = "JSON_EXTRACT(payload, '$.state.projectId')";
            $a = "CASE WHEN JSON_TYPE($editing) = 'STRING' THEN NULLIF(JSON_UNQUOTE($editing), '') END";
            $b = "CASE WHEN JSON_TYPE($state) = 'STRING' THEN NULLIF(JSON_UNQUOTE($state), '') END";
            $refA = "CASE WHEN JSON_TYPE($sourceA) = 'STRING' THEN NULLIF(JSON_UNQUOTE($sourceA), '') END";
            $refB = "CASE WHEN JSON_TYPE($sourceB) = 'STRING' THEN NULLIF(JSON_UNQUOTE($sourceB), '') END";
            $validTypes = "(JSON_TYPE($editing) IS NULL OR JSON_TYPE($editing) IN ('NULL', 'STRING'))
                AND (JSON_TYPE($state) IS NULL OR JSON_TYPE($state) IN ('NULL', 'STRING'))";

            DB::affectingStatement("
                UPDATE user_drafts AS d
                JOIN (
                    SELECT ref, MIN(draft_id) AS draft_id
                    FROM (
                        SELECT id AS draft_id, $refA AS ref FROM user_drafts
                        UNION ALL
                        SELECT id AS draft_id, $refB AS ref FROM user_drafts
                    ) AS all_refs
                    WHERE ref IS NOT NULL
                    GROUP BY ref HAVING COUNT(DISTINCT draft_id) = 1
                ) AS unique_refs ON unique_refs.draft_id = d.id
                JOIN projects AS p ON p.id = unique_refs.ref AND p.user_id = d.user_id
                SET d.project_id = p.id, d.updated_at = d.updated_at
                WHERE d.project_id IS NULL
                  AND ($validTypes)
                  AND ($a IS NULL OR $b IS NULL OR $a = $b)
                  AND REGEXP_LIKE(unique_refs.ref, '^PRJ-[0-9]{6,}$', 'c')
            ");
        });
    }

    // Membalik perubahan struktur database.
    public function down(): void
    {
        // Never silently discard links or revision history after use.
        if (DB::table('user_drafts')->whereNotNull('project_id')->orWhere('revision', '<>', 1)->exists()) {
            throw new RuntimeException('Rollback requires a reviewed backup of draft links and revisions.');
        }

        Schema::table('user_drafts', function (Blueprint $table): void {
            $table->dropForeign('user_drafts_project_owner_foreign');
            $table->dropUnique('user_drafts_project_unique');
            $table->dropIndex('user_drafts_owner_updated_index');
            $table->dropColumn(['project_id', 'revision']);
        });
        Schema::table('projects', function (Blueprint $table): void {
            $table->dropUnique('projects_draft_owner_unique');
        });
    }
};
