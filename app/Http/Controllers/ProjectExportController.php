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
        $templateBundle = $this->templateBundle($snapshot);
        $document = $this->bundleUserImages($document, $userId, $exportedAssets, $templateBundle !== null);
        $componentExport = in_array($framework, ['react', 'next'], true)
            ? $this->componentExportParts($document)
            : null;

        abort_unless(class_exists(ZipArchive::class), 503, 'Ekspor ZIP membutuhkan ekstensi PHP ZipArchive.');
        $temp = storage_path('app/'.Str::random(24).'.zip');
        $zip = new ZipArchive();
        abort_unless($zip->open($temp, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true, 500, 'ZIP proyek tidak dapat dibuat.');
        if ($templateBundle !== null) {
            $this->addTemplateAssets($zip, $templateBundle, $framework === 'html' ? '' : 'public/');
        }
        if ($framework === 'html') {
            $zip->addFromString('index.html', $document);
            foreach ($exportedAssets as $path => $contents) $zip->addFromString($path, $contents);
            $zip->addFromString('README.txt', $templateBundle !== null
                ? "Jalankan dari folder hasil ekstrak:\nphp -S 127.0.0.1:8000 -t .\nBuka http://127.0.0.1:8000. Template memerlukan server lokal untuk memuat aset dan navigasi.\n"
                : "Buka index.html di browser atau VS Code. Aset gambar yang diunggah ikut disertakan di folder assets/.\n");
        } elseif ($framework === 'react') {
            $projectTitle = htmlspecialchars((string) ($snapshot['brand'] ?? $row->name), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $zip->addFromString('package.json', json_encode([
                'name' => Str::slug($row->name ?: 'uigenesis-project'),
                'version' => '1.0.0',
                'private' => true,
                'type' => 'module',
                'scripts' => ['dev' => 'vite', 'build' => 'vite build', 'preview' => 'vite preview'],
                'dependencies' => ['react' => '^19.0.0', 'react-dom' => '^19.0.0'],
                'devDependencies' => ['@vitejs/plugin-react' => '^4.3.4', 'vite' => '^6.0.0'],
            ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
            $zip->addFromString('index.html', '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'.$projectTitle.'</title></head><body style="margin:0"><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>');
            $zip->addFromString('vite.config.js', "import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({ plugins: [react()] });\n");
            $zip->addFromString('src/main.jsx', "import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App.jsx';\nimport './style.css';\n\ncreateRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);\n");
            $zip->addFromString('src/App.jsx', $this->componentSource('App', $componentExport));
            $zip->addFromString('src/style.css', "* { box-sizing: border-box; }\nhtml, body, #root { min-height: 100%; margin: 0; }\n".$componentExport['css']);
            foreach ($exportedAssets as $path => $contents) $zip->addFromString('public/'.$path, $contents);
            $zip->addFromString('README.txt', "Proyek React + Vite berisi komponen JSX dan CSS mockup yang dapat dikembangkan langsung.\n\n1. Ekstrak ZIP, lalu buka folder proyek di VS Code.\n2. Jalankan npm install.\n3. Jalankan npm run dev dan buka alamat lokal yang ditampilkan Vite.\n4. Jalankan npm run build untuk membuat versi produksi di folder dist/.\n\nGambar yang diunggah ikut disertakan di public/assets/.\n");
        } elseif ($framework === 'next') {
            $projectTitle = (string) ($snapshot['brand'] ?? $row->name);
            $zip->addFromString('package.json', json_encode([
                'name' => Str::slug($row->name ?: 'uigenesis-project'),
                'version' => '1.0.0',
                'private' => true,
                'scripts' => ['dev' => 'next dev', 'build' => 'next build', 'start' => 'next start'],
                'dependencies' => ['next' => '^15.0.0', 'react' => '^19.0.0', 'react-dom' => '^19.0.0'],
            ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
            $zip->addFromString('app/layout.jsx', "import './globals.css';\n\nexport const metadata = { title: ".json_encode($projectTitle, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)." };\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang=\"id\">\n      <body>{children}</body>\n    </html>\n  );\n}\n");
            $zip->addFromString('app/page.jsx', $this->componentSource('Page', $componentExport, true));
            $zip->addFromString('app/globals.css', "* { box-sizing: border-box; }\nhtml, body { min-height: 100%; margin: 0; }\n".$componentExport['css']);
            foreach ($exportedAssets as $path => $contents) $zip->addFromString('public/'.$path, $contents);
            $zip->addFromString('README.txt', "Proyek Next.js App Router berisi komponen JSX dan CSS mockup yang dapat dikembangkan langsung.\n\n1. Ekstrak ZIP, lalu buka folder proyek di VS Code.\n2. Jalankan npm install.\n3. Jalankan npm run dev dan buka alamat lokal yang ditampilkan Next.js.\n4. Jalankan npm run build untuk memeriksa build produksi.\n\nGambar yang diunggah ikut disertakan di public/assets/.\n");
        } else {
            $zip->addFromString('routes/web.php', "<?php\n\nuse Illuminate\\Support\\Facades\\Route;\n\nRoute::view('/uigenesis', 'uigenesis-preview')->name('uigenesis.preview');\n");
            $zip->addFromString('resources/views/uigenesis-preview.blade.php', $document);
            foreach ($exportedAssets as $path => $contents) $zip->addFromString('public/'.$path, $contents);
            $zip->addFromString('README.txt', "Paket integrasi Laravel + Blade untuk proyek Laravel yang sudah ada.\n\n1. Salin resources/views/uigenesis-preview.blade.php ke folder resources/views proyek Anda.\n2. Gabungkan route dari routes/web.php ke routes/web.php proyek Anda (jangan menimpa route yang sudah ada).\n3. Salin isi folder public/assets ke folder public/assets proyek Anda jika tersedia.\n4. Jalankan aplikasi Laravel lalu buka /uigenesis.\n\nMockup dan gaya visual hasil ekspor tersimpan di view Blade.\n");
        }
        $zip->close();
        return response()->download($temp, (Str::slug($row->name ?: 'uigenesis-project').'-'.$framework.'.zip'))->deleteFileAfterSend(true);
    }

    private function templateBundle(array $snapshot): ?string
    {
        if (empty($snapshot['templateReady']) && ($snapshot['application']['generationMode'] ?? '') !== 'template') return null;
        $bundles = [
            'fitness' => 'fitness', 'saltbox' => 'saltbox', 'aurelia_finch' => 'aurelia_frinch',
            'discover' => 'discover', 'lexa' => 'lexa', 'mend' => 'mend',
            'pendoporasa' => 'pendoporasa-preview', 'hollr' => 'hollr', 'velora' => 'velora',
            'sehatprima' => 'sehatprima', 'lantera' => 'lantera', 'maribertemu' => 'maribertemu',
            'smacendikia' => 'smacendikia',
        ];
        $bundle = $bundles[$snapshot['type'] ?? ''] ?? null;
        return $bundle && is_dir(base_path('public/assets/template-sites/'.$bundle)) ? $bundle : null;
    }

    private function addTemplateAssets(ZipArchive $zip, string $bundle, string $prefix): void
    {
        $base = realpath(base_path('public/assets/template-sites/'.$bundle));
        if (!$base) return;
        $files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($base, \FilesystemIterator::SKIP_DOTS));
        foreach ($files as $file) {
            if (!$file->isFile() || $file->isLink()) continue;
            $relative = str_replace('\\', '/', substr($file->getPathname(), strlen($base) + 1));
            if (preg_match('~(^|/)(?:\.\.?|node_modules|\.git)(?:/|$)~i', $relative)) continue;
            if (!in_array(strtolower($file->getExtension()), ['html','css','js','json','png','jpg','jpeg','webp','gif','svg','ico','woff','woff2','ttf','avif','mp4','webm'], true)) continue;
            $zip->addFile($file->getPathname(), $prefix.'assets/template-sites/'.$bundle.'/'.$relative);
        }
    }

    private function bundleUserImages(string $document, string $userId, array &$assets, bool $rootRelative = false): string
    {
        $pattern = '~(?:(?:https?:)?//[^/\s"\'()]+)?/uploads/uigenesis/'.preg_quote($userId, '~').'/([A-Za-z0-9_.-]+\.(?:jpe?g|png|webp))~i';
        return preg_replace_callback($pattern, function (array $match) use ($userId, &$assets, $rootRelative): string {
            $filename = basename($match[1]);
            $source = public_path('uploads/uigenesis/'.$userId.'/'.$filename);
            if (!is_file($source)) return $match[0];
            $path = 'assets/uigenesis/'.$userId.'/'.$filename;
            $assets[$path] = file_get_contents($source);
            return $rootRelative ? '/'.$path : $path;
        }, $document) ?? $document;
    }

    private function componentSource(string $name, array $parts, bool $client = false): string
    {
        $runtime = '';
        $imports = '';
        if ($parts['scripts']) {
            $imports = "import { useEffect } from 'react';\n";
            $scripts = json_encode($parts['scripts'], JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_INVALID_UTF8_SUBSTITUTE);
            $runtime = <<<JS
  useEffect(() => {
    const listeners = [];
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function(type, listener, options) {
      listeners.push([this, type, listener, options]);
      return add.call(this, type, listener, options);
    };
    try {
      for (const code of {$scripts}) {
        const script = document.createElement('script');
        script.textContent = code;
        document.body.appendChild(script);
        script.remove();
      }
    } finally {
      EventTarget.prototype.addEventListener = add;
    }
    return () => listeners.forEach(([target, type, listener, options]) => target.removeEventListener(type, listener, options));
  }, []);
JS;
        }
        return ($client && $imports ? "'use client';\n\n" : '').$imports."export default function ".$name."() {\n".$runtime."\n  return (\n    <>\n".$parts['jsx']."\n    </>\n  );\n}\n";
    }

    /** @return array{jsx: string, css: string, scripts: array} */
    private function componentExportParts(string $document): array
    {
        // React does not execute script elements rendered from JSX. Preserve
        // the generated navigation and deletion runtime for client mounting.
        preg_match_all('~<script\b[^>]*>(.*?)</script\s*>~is', $document, $scriptMatches);
        $scripts = array_values(array_filter($scriptMatches[1] ?? [], static fn (string $script): bool =>
            str_contains($script, 'restoreDeletedTemplateExport') || str_contains($script, 'data-export-page-content')));
        preg_match_all('~<style\b[^>]*>(.*?)</style\s*>~is', $document, $styleMatches);
        $css = implode("\n\n", array_map('trim', $styleMatches[1] ?? []));
        $markup = preg_replace('~<style\b[^>]*>.*?</style\s*>~is', '', $document) ?? $document;
        if (preg_match('~<body\b[^>]*>(.*?)</body\s*>~is', $markup, $bodyMatch)) {
            $markup = $bodyMatch[1];
        } else {
            $markup = preg_replace('~<!doctype\b[^>]*>|</?html\b[^>]*>|<head\b[^>]*>.*?</head\s*>~is', '', $markup) ?? $markup;
        }

        $previousLibxmlSetting = libxml_use_internal_errors(true);
        $dom = new \DOMDocument('1.0', 'UTF-8');
        $html = '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="uigenesis-export-root">'.$markup.'</div></body></html>';
        $dom->loadHTML($html, LIBXML_NONET | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($previousLibxmlSetting);

        $xpath = new \DOMXPath($dom);
        $root = $xpath->query('//*[@id="uigenesis-export-root"]')->item(0);
        $nodes = [];
        if ($root) {
            foreach ($root->childNodes as $child) {
                $jsx = $this->renderJsxNode($child);
                if ($jsx !== '') $nodes[] = $jsx;
            }
        }

        return ['jsx' => implode("\n", $nodes), 'css' => $css, 'scripts' => $scripts];
    }

    private function renderJsxNode(\DOMNode $node): string
    {
        if ($node instanceof \DOMText) {
            $text = $node->nodeValue ?? '';
            if (trim($text) === '') {
                return $node->parentNode instanceof \DOMElement && in_array(strtolower($node->parentNode->tagName), ['pre', 'textarea'], true)
                    ? '{'.json_encode($text, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE).'}'
                    : '{" "}';
            }

            return '{'.json_encode($text, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE).'}';
        }

        if (!$node instanceof \DOMElement) return '';

        $tagName = strtolower($node->tagName);
        if (in_array($tagName, ['script', 'noscript'], true)) return '';
        $tagName = [
            'foreignobject' => 'foreignObject',
            'lineargradient' => 'linearGradient',
            'radialgradient' => 'radialGradient',
            'clippath' => 'clipPath',
            'textpath' => 'textPath',
        ][$tagName] ?? $tagName;

        $attributes = [];
        foreach ($node->attributes as $attribute) {
            $name = strtolower($attribute->nodeName);
            $value = $attribute->nodeValue ?? '';
            if (str_starts_with($name, 'on')) continue;
            if ($name === 'style') {
                $attributes[] = 'style={'.$this->jsxStyleObject($value).'}';
                continue;
            }

            $name = $this->jsxAttributeName($name);
            $booleanAttributes = ['allowFullScreen', 'async', 'autoFocus', 'autoPlay', 'controls', 'default', 'defaultChecked', 'defaultSelected', 'defer', 'disabled', 'formNoValidate', 'hidden', 'loop', 'multiple', 'muted', 'noValidate', 'open', 'playsInline', 'readOnly', 'required', 'reversed'];
            if ($value === '' && in_array($name, $booleanAttributes, true)) {
                $attributes[] = $name;
            } else {
                $attributes[] = $name.'="'.htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8').'"';
            }
        }

        $attributeString = $attributes ? ' '.implode(' ', $attributes) : '';
        $voidTags = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'];
        if (in_array(strtolower($node->tagName), $voidTags, true)) return '<'.$tagName.$attributeString.' />';

        $children = [];
        foreach ($node->childNodes as $child) {
            $jsx = $this->renderJsxNode($child);
            if ($jsx !== '') $children[] = $jsx;
        }

        return '<'.$tagName.$attributeString.'>'.implode('', $children).'</'.$tagName.'>';
    }

    private function jsxAttributeName(string $name): string
    {
        $knownNames = [
            'accept-charset' => 'acceptCharset', 'class' => 'className', 'for' => 'htmlFor',
            'http-equiv' => 'httpEquiv', 'tabindex' => 'tabIndex', 'readonly' => 'readOnly',
            'maxlength' => 'maxLength', 'colspan' => 'colSpan', 'rowspan' => 'rowSpan',
            'srcset' => 'srcSet', 'crossorigin' => 'crossOrigin', 'contenteditable' => 'contentEditable',
            'autofocus' => 'autoFocus', 'autocomplete' => 'autoComplete', 'formnovalidate' => 'formNoValidate',
            'checked' => 'defaultChecked', 'selected' => 'defaultSelected',
            'playsinline' => 'playsInline', 'viewbox' => 'viewBox', 'preserveaspectratio' => 'preserveAspectRatio',
            'fill-rule' => 'fillRule', 'clip-rule' => 'clipRule', 'stroke-width' => 'strokeWidth',
            'stroke-linecap' => 'strokeLinecap', 'stroke-linejoin' => 'strokeLinejoin', 'stroke-dasharray' => 'strokeDasharray',
            'stroke-dashoffset' => 'strokeDashoffset', 'xlink:href' => 'xlinkHref', 'xml:space' => 'xmlSpace',
        ];
        if (isset($knownNames[$name])) return $knownNames[$name];
        if (str_starts_with($name, 'data-') || str_starts_with($name, 'aria-')) return $name;
        return preg_replace_callback('/-([a-z])/', static fn (array $match): string => strtoupper($match[1]), $name) ?? $name;
    }

    private function jsxStyleObject(string $style): string
    {
        $properties = [];
        foreach (explode(';', $style) as $declaration) {
            if (!str_contains($declaration, ':')) continue;
            [$property, $value] = explode(':', $declaration, 2);
            $property = trim($property);
            $value = trim($value);
            if ($property === '' || $value === '') continue;
            if (!str_starts_with($property, '--')) {
                $property = preg_replace_callback('/-([a-z])/', static fn (array $match): string => strtoupper($match[1]), $property) ?? $property;
            }
            $properties[$property] = $value;
        }

        return json_encode((object) $properties, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE) ?: '{}';
    }
}
