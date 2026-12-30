// Run against the isolated fixture only. No AI endpoints are called.
import { spawn } from 'node:child_process';
import { readFile, writeFile, open } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import assert from 'node:assert/strict';

const fixture = process.env.UIGENESIS_FIXTURE_DIR;
if (!fixture || !(await readFile(path.join(fixture, 'fixture.sqlite'))).length) throw Error('Fixture required');
const root = process.cwd();
const out = path.join(root, 'docs/dashboard-refinement');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const freePort = () => new Promise(resolve => {
  const s = createServer(); s.listen(0, '127.0.0.1', () => { const port = s.address().port; s.close(() => resolve(port)); });
});
const port = await freePort(), debug = await freePort();
const base = 'http://127.0.0.1:' + port;
const edge = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const log = await open(path.join(fixture, 'server.log'), 'a');
const server = spawn('php', ['-S', '127.0.0.1:' + port, '-t', 'public', 'docs/dashboard-refinement/testing/router.php'], { cwd: root, env: process.env, windowsHide: true, stdio: ['ignore', log.fd, log.fd] });
const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=' + debug, '--user-data-dir=' + path.join(fixture, 'edge'), 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const results = [], exceptions = [], consoleErrors = [], blockedAI = [];
let ws, nextId = 0;
const pending = new Map();
async function until(fn, label, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch {} await delay(120); }
  throw Error('Timeout: ' + label);
}
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    const timer = setTimeout(() => { pending.delete(id); reject(Error(method + ' timeout')); }, 15000);
    pending.set(id, { resolve: v => { clearTimeout(timer); resolve(v); }, reject: e => { clearTimeout(timer); reject(e); } });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw Error(r.exceptionDetails.text);
  return r.result.value;
}
async function check(name, fn) {
  try { await fn(); results.push({ name, result: 'pass' }); }
  catch (e) { results.push({ name, result: 'fail', error: String(e) }); }
}
const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click(); true`);
const exists = selector => evaluate(`!!document.querySelector(${JSON.stringify(selector)})`);
async function navigate(url, selector) {
  if (url.includes('/dashboard')) url = url.replace('/dashboard', '/dashboard?fixture=' + Date.now());
  await cdp('Page.navigate', { url });
  const account = url.includes('/__fixture/login/') ? url.split('/').at(-1) : null;
  await until(() => evaluate(`document.readyState === 'complete' && ${account
    ? `window.UIGENESIS_USER?.id === ${JSON.stringify(account)}`
    : `location.href === ${JSON.stringify(url)}`} && !!document.querySelector(${JSON.stringify(selector)})`), selector);
  await delay(250);
}
async function viewport(width) {
  await cdp('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
  await delay(180);
}
async function shot(name) {
  const width = await evaluate('innerWidth');
  if (width <= 768) await cdp('Emulation.setDeviceMetricsOverride', { width, height: 2600, deviceScaleFactor: 1, mobile: false });
  await evaluate("document.querySelectorAll('.workspace-thumb iframe').forEach(frame => frame.loading = 'eager'); true");
  await delay(1000);
  const metrics = await cdp('Page.getLayoutMetrics');
  const size = metrics.cssContentSize || metrics.contentSize;
  const contentHeight = width <= 768
    ? await evaluate("Math.ceil(document.querySelector('.content').getBoundingClientRect().bottom + scrollY)")
    : Math.ceil(size.height);
  const image = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: Math.ceil(size.width), height: Math.min(2600, contentHeight), scale: 1 } });
  await writeFile(path.join(out, name + '.png'), Buffer.from(image.data, 'base64'));
  if (width <= 768) await viewport(width);
}
try {
  const targets = await until(async () => (await (await fetch('http://127.0.0.1:' + debug + '/json/list')).json()).find(t => t.type === 'page'), 'Edge');
  await until(async () => (await fetch(base + '/up')).ok, 'PHP');
  ws = new WebSocket(targets.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) { const p = pending.get(msg.id); if (p) { pending.delete(msg.id); msg.error ? p.reject(msg.error) : p.resolve(msg.result); } return; }
    if (msg.method === 'Runtime.exceptionThrown') exceptions.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map(arg => arg.description || arg.value || '').join(' '));
    }
    if (msg.method === 'Page.javascriptDialogOpening') void cdp('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    if (msg.method === 'Fetch.requestPaused') {
      const { requestId, request } = msg.params;
      const url = request.url;
      if (url.includes('/ai/')) blockedAI.push(url);
      const allowed = url.startsWith(base + '/') && !url.includes('/ai/');
      void cdp(allowed ? 'Fetch.continueRequest' : 'Fetch.failRequest', allowed ? { requestId } : { requestId, errorReason: 'BlockedByClient' }).catch(() => {});
    }
  };
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: fixture });
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await viewport(1440);
  await navigate(base + '/__fixture/login/test-empty', '#recentList .workspace-empty');
  await check('Empty state akun baru', async () => {
    assert.match(await evaluate("document.querySelector('#recentList').innerText"), /Mulai proyek pertama Anda/);
  });
  await shot('overview-empty-1440');
  await navigate(base + '/__fixture/login/test-full', '#recentList .workspace-card');
  await check('Ringkasan: 4 maksimum dan draft terkait tidak digandakan', async () => {
    assert.equal(await evaluate("document.querySelectorAll('#recentList .workspace-card').length"), 3);
    assert.equal(await evaluate("document.querySelectorAll('#recentList .workspace-status.draft').length"), 1);
  });
  await shot('overview-1440');
  for (const width of [768, 390]) {
    await viewport(width);
    await shot('overview-' + width);
    await navigate(base + '/dashboard#projects', '#projGrid .workspace-card');
    await shot('projects-' + width);
    await navigate(base + '/dashboard#overview', '#recentList .workspace-card');
  }
  await viewport(1440);
  await check('Ringkasan membatasi empat kartu', async () => {
    await evaluate("const originals = window.UIGENESIS_PROJECTS; originals.push({...originals[1], id:'PRJ-000098', name:'Uji tambahan 1'}, {...originals[1], id:'PRJ-000099', name:'Uji tambahan 2'}); document.querySelector('#sideNav [data-view=projects]').click(); true");
    await until(() => exists('#view-projects.active'), 'project navigation');
    await click('#sideNav [data-view="overview"]');
    await until(() => exists('#view-overview.active'), 'overview navigation');
    assert.equal(await evaluate("document.querySelectorAll('#recentList .workspace-card').length"), 4);
    await navigate(base + '/dashboard#overview', '#recentList .workspace-card');
  });
  await navigate(base + '/dashboard#projects', '#projGrid .workspace-card');
  await shot('projects-1440');
  await check('Status dan metode aktual', async () => {
    assert.equal(await evaluate("document.querySelectorAll('#projGrid .workspace-status.saved').length"), 2);
    assert.match(await evaluate("document.querySelector('#projGrid').innerText"), /Metode tidak diketahui/);
    assert.match(await evaluate("document.querySelector('#projGrid').innerText"), /Template/);
    assert.match(await evaluate("document.querySelector('#projGrid').innerText"), /AI/);
  });
  await check('Filter metode dan status serta pencarian bersamaan', async () => {
    await click('[data-workspace-status="saved"]');
    await evaluate("document.querySelector('#projFilter').value='ai'; document.querySelector('#projFilter').dispatchEvent(new Event('change')); document.querySelector('#projSearch').value='Kopi'; document.querySelector('#projSearch').dispatchEvent(new Event('input')); true");
    assert.equal(await evaluate("document.querySelectorAll('#projGrid .workspace-card').length"), 1);
    assert.match(await evaluate("document.querySelector('#projGrid').innerText"), /Kopi Senja/);
    await shot('projects-filter-ai-saved');
  });
  await check('Pencarian kosong dan pengurutan', async () => {
    await evaluate("document.querySelector('#projSearch').value='tidak ada'; document.querySelector('#projSearch').dispatchEvent(new Event('input')); true");
    assert.match(await evaluate("document.querySelector('#projGrid').innerText"), /Tidak ada proyek yang cocok/);
    await evaluate("document.querySelector('#projSearch').value=''; document.querySelector('#projFilter').value=''; document.querySelector('#workspaceSort').value='name'; document.querySelector('#workspaceSort').dispatchEvent(new Event('change')); true");
    await click('[data-workspace-status="all"]');
    assert.match(await evaluate("document.querySelector('#projGrid .workspace-card h4').textContent"), /Arsip Lama/);
  });
  await check('Lanjutkan draft terkait', async () => {
    await click('#projGrid [data-workspace-action="continue"]');
    await until(() => exists('#view-generator.active'), 'draft resume');
    assert.equal(await exists('#generatorFlow.stage-edit'), true);
    assert.equal(await exists('#canvasInspector'), true);
  });
  await check('Buka proyek tersimpan', async () => {
    await navigate(base + '/dashboard#projects', '#projGrid .workspace-card');
    await click('#projGrid [data-workspace-action="open"]');
    await until(() => exists('#view-generator.active'), 'project open');
  });
  await check('Navigasi modal dan kedua metode', async () => {
    await navigate(base + '/dashboard#overview', '#recentList .workspace-card');
    await click('#sideNav [data-view="projects"]');
    await until(() => exists('#view-projects.active'), 'sidebar projects');
    await click('#sideNav [data-view="settings"]');
    await until(() => exists('#view-settings.active'), 'sidebar settings');
    await click('#sideNav [data-view="overview"]');
    await until(() => exists('#view-overview.active'), 'sidebar overview');
    await click('.workspace-sidebar-new');
    assert.equal(await evaluate("document.querySelector('#workspaceMethodDialog').open"), true);
    await click('[data-workspace-close]');
    await click('#view-overview [data-workspace-mode="template"]');
    await until(() => exists('#view-generator.active'), 'template entry');
    assert.equal(await evaluate("document.querySelector('#templateSection').hidden"), false);
    await navigate(base + '/dashboard#overview', '#recentList .workspace-card');
    await click('#view-overview [data-workspace-mode="ai"]');
    await until(() => exists('#view-generator.active'), 'AI entry');
    assert.equal(await evaluate("document.querySelector('#briefSection').hidden"), false);
  });
  await delay(800);
  await navigate(base + '/dashboard#overview', '#recentList .workspace-card');
  for (const width of [1440, 1280, 1024, 768, 390, 375, 320]) {
    await viewport(width);
    await check('Responsivitas ' + width, async () => {
      const dims = await evaluate("({scroll:document.documentElement.scrollWidth, width:innerWidth})");
      assert.ok(dims.scroll <= dims.width, JSON.stringify(dims));
      if (width <= 960) {
        await click('#menuBtn');
        assert.equal(await evaluate("document.querySelector('#sidebar').classList.contains('open')"), true);
        await click('#closeDrawer');
      }
    });
    await navigate(base + '/dashboard#projects', '#projGrid .workspace-card');
    await check('Proyek responsif ' + width, async () => {
      const dims = await evaluate("({scroll:document.documentElement.scrollWidth, width:innerWidth})");
      assert.ok(dims.scroll <= dims.width, JSON.stringify(dims));
    });
    await navigate(base + '/dashboard#overview', '#recentList .workspace-card');
  }
  await viewport(1440);
  await check('Hapus proyek uji dengan konfirmasi', async () => {
    await navigate(base + '/dashboard#projects', '#projGrid .workspace-card');
    await evaluate("Array.from(document.querySelectorAll('#projGrid .workspace-menu')).find(m=>m.parentElement.querySelector('h4').textContent==='Arsip Lama').open=true; true");
    await evaluate("Array.from(document.querySelectorAll('#projGrid [data-workspace-action=delete]')).find(b=>b.dataset.id==='PRJ-000003').click(); true");
    await until(async () => !(await exists('#projGrid [data-id="PRJ-000003"]')), 'delete');
  });
  await check('Simpan perubahan draft ke proyek terkait', async () => {
    await navigate(base + '/__fixture/login/test-save', '#recentList .workspace-card');
    await click('#recentList [data-workspace-action="save"]');
    await until(() => evaluate("document.querySelector('#saveModal').classList.contains('open')"), 'save dialog');
    await click('#saveForm button[type="submit"]');
    await until(() => evaluate("document.body.innerText.includes('Proyek diperbarui')"), 'save project');
  });
  await check('Ekspor ZIP dari kartu proyek uji', async () => {
    await delay(700);
    await navigate(base + '/dashboard#projects', '#projGrid .workspace-card');
    await click('#projGrid [data-workspace-action="export"]');
    await until(() => evaluate("document.querySelector('#exportModal').classList.contains('open')"), 'export dialog');
    await evaluate("window.__zipMagic = null; const originalObjectURL = URL.createObjectURL.bind(URL); URL.createObjectURL = blob => { blob.slice(0,4).arrayBuffer().then(bytes => window.__zipMagic = [...new Uint8Array(bytes)]); return originalObjectURL(blob); }; true");
    await click('#exportFrameworkOptions [data-framework="html"]');
    await until(() => evaluate("document.body.innerText.includes('ZIP proyek berhasil diunduh')"), 'export ZIP');
    await until(() => evaluate("window.__zipMagic?.join(',') === '80,75,3,4'"), 'ZIP signature');
  });
  await check('Tidak ada panggilan AI atau exception browser', async () => {
    assert.deepEqual(blockedAI, []); assert.deepEqual(exceptions, []); assert.deepEqual(consoleErrors, []);
  });
} catch (error) {
  results.push({ name: 'Browser run', result: 'fail', error: String(error), page: await evaluate("location.href + ' ' + document.body.innerText.slice(0, 300)").catch(() => '') });
} finally {
  await writeFile(path.join(out, 'test-results.json'), JSON.stringify({ environment: 'Edge headless, SQLite fixture, viewport height 900', results, exceptions, consoleErrors, blockedAI }, null, 2));
  ws?.close(); browser.kill(); server.kill(); await log.close();
}
if (results.some(r => r.result !== 'pass')) process.exitCode = 1;
