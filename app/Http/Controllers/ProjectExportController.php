<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use ZipArchive;

class ProjectExportController
{
    public function __invoke(Request $request, string $project, string $framework)
    {
        return $this->download($request, $project, $framework);
    }

    public function exportCurrent(Request $request, string $project, string $framework)
    {
        $data = $request->validate(['exportHtml' => ['required', 'string', 'max:6000000']]);
        return $this->download($request, $project, $framework, $data['exportHtml']);
    }

    private function download(Request $request, string $project, string $framework, ?string $currentHtml = null)
    {
        abort_unless(in_array($framework, ['html', 'react', 'next', 'laravel'], true), 404);
        $userId = (string) $request->session()->get('uig_user_id', '');
        $row = DB::table('projects')->where('id', $project)->where('user_id', $userId)->where('flow_status', 'completed')->first();
        abort_unless($row, 404);
        $version = DB::table('project_versions')->where('project_id', $project)->orderByDesc('version_number')->first();
        abort_unless($version, 404, 'Versi proyek belum tersedia.');
        $snapshot = json_decode($version->snapshot, true);
        abort_unless(is_array($snapshot), 404);

        $title = htmlspecialchars((string) ($snapshot['brand'] ?? $row->name), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $document = $currentHtml ?? ($snapshot['exportHtml'] ?? null);
        if (!is_string($document) || trim($document) === '') {
        $application = $snapshot['application'] ?? [];
        $singlePage = ($application['site_structure'] ?? 'multi_page') === 'single_page';
        $pages = $application['aiMockup']['pages'] ?? [];
        $colors = $snapshot['colors'] ?? [];
        $css = ':root{--primary:'.($colors['primary'] ?? '#5b42f3').';--secondary:'.($colors['secondary'] ?? '#ebe8ff').';--accent:'.($colors['accent'] ?? '#ff9b71').';--background:'.($colors['background'] ?? '#f8f7fc').';--text:'.($colors['text'] ?? '#211d32').'}body{margin:0;font-family:Inter,Arial,sans-serif;background:var(--background);color:var(--text)}nav{position:sticky;top:0;padding:16px 6vw;background:white;display:flex;gap:18px;border-bottom:1px solid #e7e5ee}nav a{color:var(--primary);text-decoration:none;font-weight:700}.page{max-width:1180px;margin:auto;padding:24px}';
        $sections = [];
        $links = [];
        foreach ($pages as $index => $page) {
            $name = (string) ($page['name'] ?? 'Halaman '.($index + 1));
            $safeName = htmlspecialchars($name, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $slug = Str::slug($name) ?: 'halaman-'.($index + 1);
            $anchor = ($singlePage ? 'ug-section-' : 'page-').$slug;
            $links[] = '<a href="#'.$anchor.'">'.$safeName.'</a>';
            $html = (string) ($snapshot['customPages'][$name] ?? $page['html'] ?? '');
            $html = str_replace(['{{AI_IMAGE}}', 'AI_IMAGE'], '', $html);
            $sections[] = '<section class="page" id="'.$anchor.'">'.$html.'</section>';
            $css .= "\n".(string) ($page['css'] ?? '');
        }
        if (!$sections && !empty($snapshot['customPages']) && is_array($snapshot['customPages'])) {
            foreach ($snapshot['customPages'] as $name => $html) {
                $name = (string) $name;
                $anchor = ($singlePage ? 'ug-section-' : 'page-').(Str::slug($name) ?: 'halaman');
                $links[] = '<a href="#'.$anchor.'">'.htmlspecialchars($name, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8').'</a>';
                $sections[] = '<section class="page" id="'.$anchor.'">'.(string) $html.'</section>';
            }
        }
        if (!$sections && !empty($snapshot['customHtml'])) $sections[] = '<main class="page">'.(string) $snapshot['customHtml'].'</main>';
        if (!$sections) $sections[] = '<main class="page"><h1>'.$title.'</h1><p>Mockup belum memiliki halaman tersimpan. Buka proyek lalu simpan ulang sebelum mengekspor.</p></main>';
        $document = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'.$title.'</title><style>'.$css.($singlePage ? 'html{scroll-behavior:smooth}nav{position:sticky;z-index:10;backdrop-filter:blur(12px)}.page{scroll-margin-top:80px}' : '').'</style></head><body><nav>'.implode('', $links).'</nav>'.implode('', $sections).'</body></html>';
        }

        $exportedAssets = [];
        $document = $this->bundleUserImages($document, $userId, $exportedAssets);

        abort_unless(class_exists(ZipArchive::class), 503, 'Ekspor ZIP membutuhkan ekstensi PHP ZipArchive.');
        $temp = storage_path('app/'.Str::random(24).'.zip');
        $zip = new ZipArchive();
        abort_unless($zip->open($temp, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true, 500, 'ZIP proyek tidak dapat dibuat.');
        if ($framework === 'html') {
            $zip->addFromString('index.html', $document);
            foreach ($exportedAssets as $path => $contents) $zip->addFromString($path, $contents);
            $zip->addFromString('README.txt', "Buka index.html di browser atau VS Code. Aset gambar yang diunggah ikut disertakan di folder assets/.\n");
        } elseif ($framework === 'react') {
            $zip->addFromString('package.json', '{"scripts":{"dev":"vite"},"dependencies":{"@vitejs/plugin-react":"latest","vite":"latest","react":"latest","react-dom":"latest"},"devDependencies":{}}');
            $zip->addFromString('index.html', '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'.htmlspecialchars((string) ($snapshot['brand'] ?? $row->name), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8').'</title></head><body style="margin:0"><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>');
            $zip->addFromString('src/main.jsx', 'import React from "react";import{createRoot}from"react-dom/client";import App from "./App.jsx";import "./style.css";createRoot(document.getElementById("root")).render(<App/>);');
            $zip->addFromString('src/App.jsx', 'export default function App(){return <iframe className="preview" title="Pratinjau UIGenesis" src="/uigenesis-preview.html"/>}');
            $zip->addFromString('src/style.css', 'html,body,#root{width:100%;height:100%;margin:0} .preview{display:block;width:100%;height:100%;min-height:100vh;border:0}');
            $zip->addFromString('public/uigenesis-preview.html', $document);
            foreach ($exportedAssets as $path => $contents) $zip->addFromString('public/'.$path, $contents);
            $zip->addFromString('README.txt', "Jalankan npm install lalu npm run dev. Pratinjau HTML lengkap ada di public/uigenesis-preview.html dan ditampilkan oleh aplikasi React.\n");
        } elseif ($framework === 'next') {
            $zip->addFromString('package.json', '{"scripts":{"dev":"next dev"},"dependencies":{"next":"latest","react":"latest","react-dom":"latest"}}');
            $zip->addFromString('app/layout.jsx', 'import "./globals.css";export const metadata={title:'.json_encode($title).'};export default function Layout({children}){return <html lang="id"><body>{children}</body></html>}');
            $zip->addFromString('app/page.jsx', 'export default function Page(){return <iframe title="Pratinjau UIGenesis" src="/uigenesis-preview.html" style={{display:"block",width:"100%",height:"100vh",border:0}}/>}');
            $zip->addFromString('app/globals.css', 'html,body{width:100%;height:100%;margin:0}');
            $zip->addFromString('public/uigenesis-preview.html', $document);
            foreach ($exportedAssets as $path => $contents) $zip->addFromString('public/'.$path, $contents);
            $zip->addFromString('README.txt', "Jalankan npm install lalu npm run dev. Pratinjau HTML lengkap ada di public/uigenesis-preview.html dan ditampilkan oleh halaman Next.js.\n");
        } else {
            $zip->addFromString('routes/web.php', "<?php\n\nuse Illuminate\\Support\\Facades\\Route;\n\nRoute::view('/uigenesis', 'uigenesis-preview')->name('uigenesis.preview');\n");
            $zip->addFromString('resources/views/uigenesis-preview.blade.php', $document);
            foreach ($exportedAssets as $path => $contents) $zip->addFromString('public/'.$path, $contents);
            $zip->addFromString('README.txt', "Paket integrasi Laravel + Blade untuk proyek Laravel yang sudah ada.\n\n1. Salin resources/views/uigenesis-preview.blade.php ke folder resources/views proyek Anda.\n2. Gabungkan route dari routes/web.php ke routes/web.php proyek Anda (jangan menimpa route yang sudah ada).\n3. Salin isi folder public/assets ke folder public/assets proyek Anda jika tersedia.\n4. Jalankan aplikasi Laravel lalu buka /uigenesis.\n\nMockup dan gaya visual hasil ekspor tersimpan di view Blade.\n");
        }
        $zip->close();
        return response()->download($temp, (Str::slug($row->name ?: 'uigenesis-project').'-'.$framework.'.zip'))->deleteFileAfterSend(true);
    }

    private function bundleUserImages(string $document, string $userId, array &$assets): string
    {
        $pattern = '~(?:(?:https?:)?//[^/\s"\'()]+)?/uploads/uigenesis/'.preg_quote($userId, '~').'/([A-Za-z0-9_.-]+\.(?:jpe?g|png|webp))~i';
        return preg_replace_callback($pattern, function (array $match) use ($userId, &$assets): string {
            $filename = basename($match[1]);
            $source = public_path('uploads/uigenesis/'.$userId.'/'.$filename);
            if (!is_file($source)) return $match[0];
            $path = 'assets/uigenesis/'.$userId.'/'.$filename;
            $assets[$path] = file_get_contents($source);
            return $path;
        }, $document) ?? $document;
    }
}
