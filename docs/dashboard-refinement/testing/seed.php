<?php
// Creates a fresh, isolated SQLite fixture. Requires an empty destination.
$dir = $argv[1] ?? '';
if (!$dir || file_exists($dir.'/fixture.sqlite')) exit(1);
foreach (['', '/storage/app', '/storage/framework/sessions', '/storage/framework/views', '/storage/framework/cache', '/storage/logs'] as $sub) {
    if (!is_dir($dir.$sub)) mkdir($dir.$sub, 0777, true);
}
$db = new PDO('sqlite:'.$dir.'/fixture.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->exec("
CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, email TEXT, password TEXT, plan TEXT, mockups_used INTEGER, email_verified_at TEXT);
CREATE TABLE app_categories (id TEXT PRIMARY KEY, code TEXT, name TEXT, is_active INTEGER, created_at TEXT, updated_at TEXT);
CREATE TABLE projects (id TEXT PRIMARY KEY, user_id TEXT, name TEXT, flow_status TEXT, app_category_id TEXT, design_style_id TEXT, website_type_id TEXT, font_id TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE project_versions (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id TEXT, version_number INTEGER, snapshot TEXT, created_by_user_id TEXT, note TEXT, created_at TEXT);
CREATE TABLE activity_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, action TEXT, project_id TEXT, metadata TEXT, created_at TEXT);
CREATE TABLE user_drafts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, payload TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE id_sequences (prefix TEXT PRIMARY KEY, next_value INTEGER);
CREATE TABLE design_styles (id TEXT PRIMARY KEY, code TEXT, name TEXT, description TEXT, is_active INTEGER, created_at TEXT, updated_at TEXT);
CREATE TABLE website_types (id TEXT PRIMARY KEY, code TEXT, name TEXT, description TEXT, is_active INTEGER, created_at TEXT, updated_at TEXT);
CREATE TABLE fonts (id TEXT PRIMARY KEY, name TEXT, css_family TEXT, category TEXT, is_active INTEGER, created_at TEXT, updated_at TEXT);
CREATE TABLE palettes (id TEXT PRIMARY KEY, user_id TEXT, design_style_id TEXT, name TEXT, source TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE palette_colors (palette_id TEXT, role TEXT, hex_value TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE project_palettes (project_id TEXT, palette_id TEXT, is_selected INTEGER, selected_at TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE page_options (id TEXT PRIMARY KEY, app_category_id TEXT, code TEXT, name TEXT, sort_order INTEGER, created_at TEXT, updated_at TEXT);
CREATE TABLE feature_options (id TEXT PRIMARY KEY, app_category_id TEXT, code TEXT, name TEXT, sort_order INTEGER, created_at TEXT, updated_at TEXT);
CREATE TABLE projects_pages (project_id TEXT, page_option_id TEXT, sort_order INTEGER, slug TEXT, ui_schema TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE project_features (project_id TEXT, feature_option_id TEXT, created_at TEXT, updated_at TEXT);
INSERT INTO users VALUES ('test-full','Nadia Putri','nadia@example.test','','free',1,'2026-01-01'), ('test-empty','Ayu Uji','ayu@example.test','','free',0,'2026-01-01'), ('test-save','Raka Uji','raka@example.test','','free',1,'2026-01-01');
INSERT INTO app_categories (id,code) VALUES ('CAT-001','commerce');
INSERT INTO id_sequences VALUES ('PRJ',4),('PAL',0),('CAT',1),('DST',0),('WEB',0),('FNT',0),('PAG',0),('FTR',0);
");
$insert = $db->prepare('INSERT INTO projects (id,user_id,name,flow_status,app_category_id,created_at,updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
$version = $db->prepare('INSERT INTO project_versions (project_id, version_number, snapshot) VALUES (?, 1, ?)');
foreach ([
    ['PRJ-000001', 'Velora Store', 'template', '2026-12-10'],
    ['PRJ-000002', 'Kopi Senja', 'ai', '2026-12-11'],
    ['PRJ-000003', 'Arsip Lama', null, '2026-12-09'],
] as [$id, $name, $mode, $date]) {
    $insert->execute([$id, 'test-full', $name, 'completed', 'CAT-001', $date, $date]);
    $snapshot = ['brand' => $name, 'type' => 'velora', 'font' => 'Inter', 'radius' => 'rounded', 'mode' => 'light',
        'colors' => ['primary' => '#4f46e5', 'secondary' => '#a5b4fc', 'accent' => '#0f766e', 'background' => '#ffffff', 'text' => '#0f172a'],
        'application' => $mode ? ['generationMode' => $mode, 'category' => 'commerce'] : []];
    if ($mode === 'template') $snapshot['templateReady'] = true;
    if ($mode === 'ai') $snapshot['customHtml'] = '<!doctype html><html><body style="margin:0;background:#f5e4cf;color:#4a2b1d;font:32px system-ui"><header style="padding:32px 70px;border-bottom:2px solid #d6b99a;display:flex;justify-content:space-between"><b>Kopi Senja</b><span>Menu &nbsp; Tentang</span></header><main style="padding:65px 70px"><small style="font-size:20px">KOPI PILIHAN</small><h1 style="font:700 76px Georgia;margin:18px 0">Rasa hangat setiap hari.</h1><div style="background:#865533;color:white;padding:14px 28px;display:inline-block;border-radius:12px">Lihat menu</div></main></body></html>';
    $version->execute([$id, json_encode($snapshot)]);
}
$draft = ['editingId' => 'PRJ-000001', 'flowStep' => 'edit',
    'state' => ['projectId' => 'PRJ-000001', 'brand' => 'Velora Store', 'type' => 'velora', 'font' => 'Inter', 'radius' => 'rounded', 'mode' => 'light',
        'colors' => ['primary' => '#4f46e5', 'secondary' => '#a5b4fc', 'accent' => '#0f766e', 'background' => '#ffffff', 'text' => '#0f172a'],
        'templateReady' => true, 'application' => ['generationMode' => 'template', 'category' => 'commerce', 'pages' => ['Home']]],
    'appBrief' => ['name' => 'Velora Store', 'generationMode' => 'template', 'category' => 'commerce', 'pages' => ['Home'], 'features' => []]];
$db->prepare('INSERT INTO user_drafts (user_id,payload,created_at,updated_at) VALUES (?,?,?,?)')
    ->execute(['test-full', json_encode($draft), '2026-12-12', '2026-12-12']);
$insert->execute(['PRJ-000004', 'test-save', 'Velora Uji', 'completed', 'CAT-001', '2026-12-10', '2026-12-10']);
$version->execute(['PRJ-000004', json_encode(['type' => 'velora', 'templateReady' => true, 'application' => ['generationMode' => 'template']])]);
$draft['editingId'] = $draft['state']['projectId'] = 'PRJ-000004';
$draft['state']['brand'] = $draft['appBrief']['name'] = 'Velora Uji';
$db->prepare('INSERT INTO user_drafts (user_id,payload,created_at,updated_at) VALUES (?,?,?,?)')
    ->execute(['test-save', json_encode($draft), '2026-12-12', '2026-12-12']);
