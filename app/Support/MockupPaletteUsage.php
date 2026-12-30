<?php
// Memeriksa penggunaan rekomendasi palet AI.

namespace App\Support;

final class MockupPaletteUsage
{
    // A structural check for new AI output. Rendered contrast is checked separately.
    public static function referencesPalette(string $css): bool
    {
        return preg_match('/var\(\s*--background\s*[,)]/i', $css) === 1
            && preg_match('/var\(\s*--text\s*[,)]/i', $css) === 1
            && preg_match('/var\(\s*--(?:primary|secondary|accent)\s*[,)]/i', $css) === 1;
    }
}
