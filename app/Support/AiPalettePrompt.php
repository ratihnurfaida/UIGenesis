<?php
// Menyiapkan instruksi dan memeriksa hasil palet AI.

namespace App\Support;

final class AiPalettePrompt
{
    public static function build(array $input): string
    {
        $schema = '{"palettes":[{"name":"Nama palet","colors":{"primary":"#112233","secondary":"#223344","accent":"#334455","background":"#F5F5F5","text":"#222222"}}]}';
        $template = !empty($input['template_name'])
            ? ' Template acuan: "'.$input['template_name'].'". Buat warna yang sesuai dengan karakter template ini.' : '';
        return sprintf(
            'Buat tepat 3 rekomendasi palet warna untuk aplikasi bernama "%s". Kategori aplikasi: "%s". Gaya desain: "%s".%s Balas hanya JSON valid dengan format persis %s. Gunakan kode HEX enam digit untuk peran primary, secondary, accent, background, text. Beri nama singkat yang informatif. Pilih keluarga warna dan latar yang berbeda secara visual sesuai kategori dan gaya. Jaga harmoni tiap palet dan keterbacaan teks pada latar dengan rasio minimal 4.5:1. Hindari palet identik atau hampir identik.',
            $input['app_name'] ?? 'Aplikasi Baru', $input['category'], $input['style'], $template, $schema,
        );
    }
}
