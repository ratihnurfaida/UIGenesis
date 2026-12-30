<?php
// Menguji kompatibilitas data proyek lama.

namespace Tests\Unit;

use App\Http\Controllers\ProjectController;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

final class ProjectLegacyPayloadTest extends TestCase
{
    // Normalisasi impor diuji tanpa koneksi database.
    public function test_impor_mempertahankan_nilai_valid_dan_mengganti_nilai_rusak(): void
    {
        $normalize = new ReflectionMethod(ProjectController::class, 'legacyPayload');
        $result = $normalize->invoke(new ProjectController(), [
            'name' => 'Arsip', 'type' => 'unknown', 'radius' => 'soft', 'mode' => 'invalid',
            'colors' => ['primary' => '#aAbBcC', 'accent' => 'merah'],
            'application' => 'rusak', 'customPages' => 'rusak', 'created' => '123',
        ]);
        self::assertSame('landing', $result['type']);
        self::assertSame('soft', $result['radius']);
        self::assertSame('light', $result['mode']);
        self::assertSame('#aAbBcC', $result['colors']['primary']);
        self::assertSame('#D28D6E', $result['colors']['accent']);
        self::assertSame([], $result['application']);
        self::assertSame([], $result['customPages']);
        self::assertSame(123, $result['created']);
        self::assertNull($result['paletteId']);
    }

    public function test_impor_membatasi_panjang_nama_dan_menggunakan_brand_sebagai_fallback(): void
    {
        $normalize = new ReflectionMethod(ProjectController::class, 'legacyPayload');
        $result = $normalize->invoke(new ProjectController(), ['brand' => str_repeat('é', 130),
            'font' => str_repeat('x', 90)]);
        self::assertSame(120, mb_strlen($result['name']));
        self::assertSame(80, mb_strlen($result['brand']));
        self::assertSame(80, mb_strlen($result['font']));
    }
}
