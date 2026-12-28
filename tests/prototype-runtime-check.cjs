// Run only inside the isolated test runner. All generated projects are disposable.
const fs = require('node:fs'), path = require('node:path'), net = require('node:net');
const { spawn, spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const dir = process.env.DRAFT_TEST_DIR, run = process.env.DRAFT_SECTION_STORAGE;
if (!dir || !/^section-run-[a-f0-9]{32}$/.test(run || '') || process.env.SECTION_TEST_SIMULATION !== '1'
    || process.env.UIG_PROTOTYPE_RUNTIME_EXPORT !== '1') throw Error('Isolated runner required');
const root = path.join(dir, run);
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(DRAFT_|SECTION_|UIG_|DB_|DATABASE_|OPENAI_|CLOUDFLARE_|MIDTRANS_|REDIS_|MAIL_|AWS_|GOOGLE_|ANTHROPIC_|GEMINI_|APP_)/i.test(k)));
Object.assign(env, { NEXT_TELEMETRY_DISABLED: '1', CIRCLE_NODE_TOTAL: '2', APP_ENV: 'testing', APP_DEBUG: 'false',
  APP_KEY: 'base64:' + require('node:crypto').randomBytes(32).toString('base64'), SESSION_DRIVER: 'array', CACHE_STORE: 'array', LOG_CHANNEL: 'stderr' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, label, ms = 30000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch {} await sleep(100); }
  throw Error('Timeout: ' + label);
}
function command(cmd, args, cwd, shell = false) {
  const result = spawnSync(cmd, args, { cwd, env, shell, encoding: 'utf8', windowsHide: true, timeout: 240000, maxBuffer: 12e6 });
  if (result.status !== 0) throw Error(cmd + ' failed: ' + [result.error?.code, result.stdout?.slice(-1800), result.stderr?.slice(-1800)].filter(Boolean).join('\n'));
}
async function port() {
  const s = net.createServer(); await new Promise(r => s.listen(0, '127.0.0.1', r));
  const p = s.address().port; await new Promise(r => s.close(r)); return p;
}
let chrome, ws, server;
async function browser() {
  const profile = path.join(root, 'runtime-chrome');
  chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-background-networking',
    '--no-first-run','--remote-debugging-port=0','--user-data-dir=' + profile, 'about:blank'], { env, windowsHide: true, stdio: 'ignore' });
  const debug = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0], 'Chrome startup');
  const list = await (await fetch('http://127.0.0.1:' + debug + '/json/list')).json();
  ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map(), errors = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data), p = pending.get(m.id);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errors.push('HTTP ' + m.params.response.status + ' ' + new URL(m.params.response.url).pathname);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text.slice(0, 200));
    if (p) { pending.delete(m.id); clearTimeout(p.timer); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id, timer = setTimeout(() => { pending.delete(n); reject(Error('CDP timeout ' + method)); }, 30000);
    pending.set(n, { resolve, reject, timer }); ws.send(JSON.stringify({ id: n, method, params }));
  });
  for (const domain of ['Page','Runtime','Network','Log']) await send(domain + '.enable');
  const ev = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.text); return r.result.value; };
  return { send, ev, errors };
}
async function verify(format, app, b) {
  const p = await port();
  if (format === 'html') server = spawn('php', ['-S','127.0.0.1:' + p,'-t',app], { env, windowsHide: true, stdio: 'ignore' });
  if (format === 'laravel') server = spawn('php', ['-S','127.0.0.1:' + p,'-t',path.join(app,'public'),path.join(app,'public/index.php')], { env, windowsHide: true, stdio: ['ignore','ignore','pipe'] });
  let serverErrors = '';
  if (format === 'react') server = spawn(process.execPath, [path.join(app,'node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port',String(p),'--strictPort'], { cwd: app, env, windowsHide: true, stdio: 'ignore' });
  if (format === 'next') server = spawn(process.execPath, [path.join(app,'node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(p)], { cwd: app, env, windowsHide: true, stdio: 'ignore' });
  server.stderr?.on('data', chunk => { serverErrors = (serverErrors + chunk.toString()).slice(-3000); });
  const url = 'http://127.0.0.1:' + p + (format === 'laravel' ? '/uigenesis' : '/');
  await until(async () => { const response = await fetch(url); await response.text(); return true; }, format + ' HTTP', 60000);
  if (format === 'laravel') {
    const response = await fetch(url), body = await response.text();
    if (!response.ok || !body.includes('runtime-grid')) throw Error('Laravel HTTP ' + response.status + ': ' + serverErrors.slice(-1800));
  }
  b.errors.length = 0;
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const navigation = await b.send('Page.navigate', { url });
  try {
    await until(() => b.ev('!!document.__uigInteractiveAttached && !!document.querySelector(".runtime-grid img")?.naturalWidth'), format + ' mount/assets');
  } catch (error) {
    console.error(format + ' mount diagnostics:', await b.ev('({url:location.pathname,ready:document.readyState,attached:!!document.__uigInteractiveAttached,grid:!!document.querySelector(".runtime-grid"),image:document.querySelector(".runtime-grid img")?.naturalWidth,scripts:document.scripts.length,title:document.title})'), b.errors.slice(-6));
    const response = await fetch(url); const body = await response.text();
    console.error(format + ' HTTP diagnostics:', response.status, response.headers.get('content-type'), 'body bytes', body.length,
      'has fixture', body.includes('runtime-grid'), 'prefix', body.slice(0, 200), 'navigation', JSON.stringify(navigation),
      await b.ev('({href:location.href,contentType:document.contentType,body:document.body?.innerHTML.slice(0,250)})'),
      serverErrors.replace(/\r?\n/g, ' ').slice(-1000));
    throw error;
  }
  const click = text => b.ev(`Array.from(document.querySelectorAll('[data-uig-interaction], [data-bs-dismiss]')).find(e=>e.textContent.trim()===${JSON.stringify(text)}).click()`);
  assert.equal(await b.ev('getComputedStyle(document.querySelector(".runtime-grid")).gridTemplateColumns.split(" ").length'), 2);
  await click('Modal'); assert.equal(await b.ev('document.querySelector("dialog").open'), true);
  await click('Close'); assert.equal(await b.ev('document.querySelector("dialog").open'), false);
  await click('Scroll'); await until(() => b.ev('scrollY > 0'), format + ' scroll');
  await click('Product'); await until(() => b.ev('!document.querySelector("[data-export-page-content=Product]").hidden'), format + ' page');
  await click('Back'); await until(() => b.ev('!document.querySelector("[data-export-page-content=Home]").hidden'), format + ' back');
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 740, deviceScaleFactor: 1, mobile: false });
  await until(() => b.ev('getComputedStyle(document.querySelector(".runtime-grid")).gridTemplateColumns.split(" ").length===1'), format + ' mobile CSS');
  await sleep(300);
  assert.deepEqual(b.errors.filter(e => !e.includes('/favicon.ico')), [], format + ' JS/HTTP errors');
  server.kill(); server = null;
  console.log('PASS production ' + format + ': navigation, back, scroll, modal, image, CSS, mobile, JS/HTTP');
}
function laravelShell(app) {
  for (const sub of ['public','bootstrap/cache','storage/framework/views','storage/framework/sessions','storage/framework/cache/data','storage/logs'])
    fs.mkdirSync(path.join(app, sub), { recursive: true });
  const vendor = path.resolve('vendor/autoload.php').replaceAll('\\', '/');
  fs.writeFileSync(path.join(app, 'bootstrap/app.php'), `<?php
require ${JSON.stringify(vendor)};
return Illuminate\\Foundation\\Application::configure(basePath: dirname(__DIR__))
    ->withRouting(web: __DIR__.'/../routes/web.php')->withMiddleware(function () {})->withExceptions()->create();
`);
  fs.writeFileSync(path.join(app, 'bootstrap/providers.php'), '<?php return [];');
  fs.writeFileSync(path.join(app, 'public/index.php'), `<?php
$app = require __DIR__.'/../bootstrap/app.php';
$app->handleRequest(Illuminate\\Http\\Request::capture());
`);
}
(async () => {
  const apps = {};
  const formats = process.env.UIG_RUNTIME_FORMATS?.split(',') || ['html','laravel','react','next'];
  if (formats.some(f => !['html','laravel','react','next'].includes(f))) throw Error('Invalid format');
  for (const format of formats) {
    const app = path.join(root, format); fs.mkdirSync(app);
    command('powershell', ['-NoProfile','-Command', `Expand-Archive -LiteralPath '${path.join(root, format + '.zip').replaceAll("'", "''")}' -DestinationPath '${app.replaceAll("'", "''")}' -Force`], root);
    if (format === 'laravel') laravelShell(app);
    if (format === 'react' || format === 'next') {
      console.log('Installing temporary dependencies: ' + format);
      command('npm.cmd', ['install','--ignore-scripts','--no-audit','--no-fund','--prefer-offline','--fetch-retries=0','--fetch-timeout=30000'], app, true);
      command('npm.cmd', ['run','build'], app, true);
      console.log('PASS production build ' + format);
    }
    apps[format] = app;
  }
  const b = await browser();
  const failures = [];
  for (const format of formats) {
    try { await verify(format, apps[format], b); }
    catch (error) { failures.push(format); console.error(error.stack || error.message); }
    finally { server?.kill(); server = null; }
  }
  if (failures.length) throw Error('Runtime failed: ' + failures.join(', '));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; }).finally(() => {
  ws?.close(); server?.kill();
  if (chrome?.pid && process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
  } else chrome?.kill();
});
