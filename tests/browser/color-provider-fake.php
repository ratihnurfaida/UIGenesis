<?php
// Menguji pemilihan dan penerapan warna.
// Installed only by the token-protected isolated browser router.
use Illuminate\Support\Facades\Http;

config([
    'cloudflare.account_id' => 'fixture', 'cloudflare.api_token' => 'fixture',
    'openai.api_key' => 'fixture',
]);
// Replace the guard's deny-all factory with a fresh, still fully mocked factory.
Http::swap(new Illuminate\Http\Client\Factory());
Http::preventStrayRequests();
Http::fake(function ($request) {
    $url = $request->url();
    if (!str_starts_with($url, 'https://api.cloudflare.com/client/v4/accounts/fixture/ai/run/')
        && !str_starts_with($url, 'https://api.openai.com/v1/')) {
        throw new RuntimeException('Unexpected external request blocked.');
    }
    $data = $request->data();
    if (isset($data['prompt'])) {
        $image = base64_encode(file_get_contents(dirname(__DIR__, 2).'/public/assets/images/laptop-screen.jpg'));
        return Http::response(['result' => ['image' => $image], 'data' => [['b64_json' => $image]]]);
    }
    $prompt = $data['input'] ?? collect($data['messages'] ?? [])->pluck('content')->last() ?? '';
    if (str_contains($prompt, 'Buat tepat 3 rekomendasi')) {
        $palettes = [];
        foreach ([
            ['Uji Biru', '#2855A5', '#849CCE', '#E49B45', '#F4F6FA', '#192A48'],
            ['Uji Gelap', '#9A91B8', '#779995', '#D3A47D', '#1F2028', '#F1EEE8'],
            ['Uji Hangat', '#A54E36', '#CF9174', '#356C68', '#F4E5D8', '#392721'],
        ] as [$name, $primary, $secondary, $accent, $background, $text]) {
            $palettes[] = compact('name', 'primary', 'secondary', 'accent', 'background', 'text');
            $i = array_key_last($palettes);
            $palettes[$i] = ['name' => $name, 'colors' => array_diff_key($palettes[$i], ['name' => true])];
        }
        $object = compact('palettes');
    } else {
        preg_match('/Rancang TEPAT SATU halaman website: "([^"]+)"/', $prompt, $match);
        $name = $match[1] ?? 'Home';
        $html = '<main><section><h1>Desain uji</h1><p>Konten utama proyek sintetis.</p>'
            .'<img src="{{AI_IMAGE}}" alt="Visual uji"><p class="low">Teks kontras rendah</p>'
            .'<p class="low">Teks kedua untuk ditolak</p><button>Mulai</button></section>'
            .'<section><aside>Informasi pendukung</aside><article>Konten pertama</article>'
            .'<article>Konten kedua</article><article>Konten ketiga</article></section>'
            .'<form><input aria-label="Cari"></form><table><tr><th>Data</th></tr></table>'
            .'<details><summary>Detail</summary>Informasi</details></main>';
        $css = 'body{background:var(--background);color:var(--text)}'
            .'main{padding:24px}button{background:var(--primary);color:#fff}'
            .'section{border:1px solid var(--secondary);padding:16px}'
            .'h1{color:var(--text)}.low{color:#EEEEEE;background:#FFFFFF}'
            .'article{border-color:var(--accent);padding:12px}img{max-width:100%;height:auto}';
        $object = ['pages' => [[
            'name' => $name, 'html' => $html, 'css' => $css,
            'image_prompt' => 'A neutral synthetic design illustration for testing.',
        ]]];
        if (str_contains($prompt, 'Gagal Simulasi')) $object = ['pages' => []];
        if (str_contains($prompt, 'Perbaikan Simulasi') && !str_contains($prompt, 'PERBAIKAN WAJIB')) {
            $object['pages'][0]['css'] = 'body{color:red}';
        }
    }
    $json = json_encode($object, JSON_UNESCAPED_UNICODE);
    return Http::response([
        'result' => ['response' => $object],
        'output' => [['type' => 'message', 'content' => [['type' => 'output_text', 'text' => $json]]]],
        'output_text' => $json,
    ]);
});
