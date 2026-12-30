<?php
// Membuat kode identitas yang mudah dibaca.

namespace App\Support;

use Illuminate\Support\Facades\DB;

final class ReadableCode
{
    private const TABLES = [
        'users' => 'USR', 'projects' => 'PRJ', 'palettes' => 'PAL',
        'plans' => 'PLN', 'subscriptions' => 'SUB', 'generation_runs' => 'GEN',
        'exports' => 'EXP', 'app_categories' => 'CAT', 'design_styles' => 'DST',
        'website_types' => 'WEB', 'fonts' => 'FNT', 'page_options' => 'PAG',
        'feature_options' => 'FTR',
    ];

    public static function nextId(string $table): string
    {
        if (!isset(self::TABLES[$table])) {
            throw new \InvalidArgumentException('Tabel tidak didukung untuk kode yang mudah dibaca.');
        }

        $prefix = self::TABLES[$table];
        return DB::transaction(function () use ($prefix): string {
            $sequence = DB::table('id_sequences')->where('prefix', $prefix)->lockForUpdate()->first();
            if (!$sequence) {
                throw new \RuntimeException('Nomor urut ID '.$prefix.' belum disiapkan. Jalankan migration terbaru.');
            }
            $next = (int) $sequence->next_value + 1;
            DB::table('id_sequences')->where('prefix', $prefix)->update(['next_value' => $next]);
            return sprintf('%s-%06d', $prefix, $next);
        });
    }
}
