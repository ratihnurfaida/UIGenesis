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
        abort_unless(in_array($framework, ['html', 'react', 'next', 'laravel'], true), 404);
        $userId = (string) $request->session()->get('uig_user_id', '');
        $row = DB::table('projects')->where('id', $project)->where('user_id', $userId)->where('flow_status', 'completed')->first();
        abort_unless($row, 404);
        $version = DB::table('project_versions')->where('project_id', $project)->orderByDesc('version_number')->first();
        abort_unless($version, 404, 'Versi proyek belum tersedia.');
        $snapshot = json_decode($version->snapshot, true);
        abort_unless(is_array($snapshot), 404);

        $application = $snapshot['application'] ?? [];
        $singlePage = ($application['site_structure'] ?? 'multi_page') === 'single_page';
        $pages = $application['aiMockup']['pages'] ?? [];
        $colors = $snapshot['colors'] ?? [];
        $title = htmlspecialchars((string) ($snapshot['brand'] ?? $row->name), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $css = ':root{--primary:'.($colors['primary'] ?? '#5b42f3').';--secondary:'.($colors['secondary'] ?? '#ebe8ff').';--accent:'.($colors['accent'] ?? '#ff9b71').';--background:'.($colors['background'] ?? '#f8f7fc').';--text:'.($colors['text'] ?? '#211d32').'}body{margin:0;font-family:Inter,Arial,sans-serif;background:var(--background);color:var(--text)}nav{position:sticky;top:0;padding:16px 6vw;background:white;display:flex;gap:18px;border-bottom:1px solid #e7e5ee}nav a{color:var(--primary);text-decoration:none;font-weight:700}.page{max-width:1180px;margin:auto;padding:24px}';
        $sections = [];
        $links = [];
        foreach ($pages as $index => $page) {
            $name = (string) ($page['name'] ?? 'Halaman '.($index + 1));
            $safeName = htmlspecialchars($name, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $slug = Str::slug($name) ?: 'halaman-'.($index + 1);
            $anchor = ($singlePage ? 'ug-section-' : 'page-').$slug;
            $links[] = '<a href="#'.$anchor.'">'.$safeName.'</a>';
            $html = str_replace(['{{AI_IMAGE}}', 'AI_IMAGE'], '', (string) ($page['html'] ?? ''));
            $sections[] = '<section class="page" id="'.$anchor.'">'.$html.'</section>';
            $css .= "\n".(string) ($page['css'] ?? '');
        }
        if (!$sections) $sections[] = '<main class="page"><h1>'.$title.'</h1><p>Mockup belum memiliki halaman AI.</p></main>';
        $document = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'.$title.'</title><style>'.$css.($singlePage ? 'html{scroll-behavior:smooth}nav{position:sticky;z-index:10;backdrop-filter:blur(12px)}.page{scroll-margin-top:80px}' : '').'</style></head><body><nav>'.implode('', $links).'</nav>'.implode('', $sections).'</body></html>';

        abort_unless(class_exists(ZipArchive::class), 503, 'Ekspor ZIP membutuhkan ekstensi PHP ZipArchive.');
        $temp = storage_path('app/'.Str::random(24).'.zip');
        $zip = new ZipArchive();
        abort_unless($zip->open($temp, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true, 500, 'ZIP proyek tidak dapat dibuat.');
        if ($framework === 'html') {
            $zip->addFromString('index.html', $document);
            $zip->addFromString('README.txt', "Buka index.html di browser atau VS Code.\n");
        } elseif ($framework === 'react') {
            $zip->addFromString('package.json', '{"scripts":{"dev":"vite"},"dependencies":{"@vitejs/plugin-react":"latest","vite":"latest","react":"latest","react-dom":"latest"},"devDependencies":{}}');
            $zip->addFromString('index.html', '<div id="root"></div><script type="module" src="/src/main.jsx"></script>');
            $zip->addFromString('src/main.jsx', 'import React from "react";import{createRoot}from"react-dom/client";import "./style.css";createRoot(document.getElementById("root")).render(<div dangerouslySetInnerHTML={{__html:'.json_encode(preg_replace('#<script\b[^>]*>.*?</script\s*>#is', '', preg_replace('#<!doctype[^>]*>|</?(?:html|head|body)\b[^>]*>#i', '', $document) ?? $document) ?? '') .'}}/>);');
            $zip->addFromString('src/style.css', $css);
            $zip->addFromString('README.txt', "Jalankan npm install lalu npm run dev.\n");
        } elseif ($framework === 'next') {
            $zip->addFromString('package.json', '{"scripts":{"dev":"next dev"},"dependencies":{"next":"latest","react":"latest","react-dom":"latest"}}');
            $zip->addFromString('app/layout.jsx', 'import "./globals.css";export const metadata={title:'.json_encode($title).'};export default function Layout({children}){return <html lang="id"><body>{children}</body></html>}');
            $body = preg_replace('#<!doctype[^>]*>|</?(?:html|head|body)\b[^>]*>#i', '', $document) ?? $document;
            $zip->addFromString('app/page.jsx', 'export default function Page(){return <main dangerouslySetInnerHTML={{__html:'.json_encode($body).'}}/>}');
            $zip->addFromString('app/globals.css', $css);
            $zip->addFromString('README.txt', "Jalankan npm install lalu npm run dev.\n");
        } else {
            $zip->addFromString('routes/web.php', "<?php\nuse Illuminate\\Support\\Facades\\Route;\nRoute::view('/uigenesis', 'uigenesis');\n");
            $blade = str_replace(['{{', '}}'], ['@{{', '}}'], preg_replace('#<!doctype[^>]*>|</?(?:html|head|body)\b[^>]*>#i', '', $document) ?? $document);
            $zip->addFromString('resources/views/uigenesis.blade.php', '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'.$title.'</title><style>'.$css.'</style></head><body>'.$blade.'</body></html>');
            $zip->addFromString('README.txt', "Salin routes/web.php ke proyek Laravel dan view ke resources/views/uigenesis.blade.php.\n");
        }
        $zip->close();
        return response()->download($temp, (Str::slug($row->name ?: 'uigenesis-project').'-'.$framework.'.zip'))->deleteFileAfterSend(true);
    }
}
