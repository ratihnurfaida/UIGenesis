// Menguji alur pembuatan desain tahap 4B.
// Read-only browser fixture. All application writes and AI requests are mocked.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const shots = path.join(root, 'docs/design-creation-refinement/stage-4b/screenshots');
const temp = fs.mkdtempSync(path.join(root, 'storage/app/private/uig-stage4b-'));
const php = process.env.STAGE4B_PHP || 'C:/laragon/bin/php/php-8.4.28-Win32-vs17-x64/php.exe';
const chrome = process.env.STAGE4B_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, label, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch {} await sleep(100); }
  throw Error('Timeout: ' + label);
}
const render = spawnSync(php, ['-d', 'display_errors=0', '-d', 'error_reporting=0', 'tests/browser/stage-4b-render.php'], {
  cwd: root, env: { ...process.env, STAGE4B_VIEW_CACHE: temp }, encoding: 'utf8', maxBuffer: 16000000
});
if (render.status !== 0 || !render.stdout.includes('<!doctype html>')) throw Error(render.stderr || render.stdout);
const mock = `<script>
window.fixtureRequests = [];
const nativeFetch = window.fetch.bind(window);
const fixtureDrafts = new Map(JSON.parse(sessionStorage.getItem('stage4b-drafts') || '[]'));
let fixtureId = Number(sessionStorage.getItem('stage4b-id') || 0);
const persistFixture = () => {
  sessionStorage.setItem('stage4b-drafts', JSON.stringify([...fixtureDrafts]));
  sessionStorage.setItem('stage4b-id', String(fixtureId));
};
window.fetch = async (input, options = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  const method = options.method || 'GET';
  if (method === 'GET' && url.origin === location.origin && url.pathname.startsWith('/assets/')) return nativeFetch(input, options);
  const body = options.body ? JSON.parse(options.body) : {};
  window.fixtureRequests.push({ path: url.pathname, method });
  const json = data => new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
  if (url.pathname.startsWith('/user-drafts')) {
    if (method === 'POST') {
      const id = 'DRF-' + (++fixtureId);
      const draft = { draft_id: id, project_id: body.project_id, revision: 1, payload: body.payload };
      fixtureDrafts.set(id, draft); persistFixture(); return json(draft);
    }
    const id = url.pathname.split('/').pop(), draft = fixtureDrafts.get(id);
    if (method === 'PUT' && draft) { draft.payload = body.payload; draft.revision++; persistFixture(); return json(draft); }
    return json({ draft });
  }
  if (url.pathname === '/ai/palette') return json({ palettes: [1,2,3].map(n => ({
    name: 'Palet Uji ' + n, colors: { primary:'#4f46e5', secondary:'#818cf8', accent:'#c084fc', background:'#f8fafc', text:'#1e293b' }
  })) });
  if (url.pathname === '/palettes') return json({ palette_id: 'PAL-1' });
  if (url.pathname.startsWith('/projects') && method === 'POST') return json({ project: { ...body, id:'PRJ-000001', updated:Date.now(), created:Date.now() } });
  return json({ ok:true });
};
</script>`;
let legacyPayload = null;
const html = render.stdout.replace(/http:(?:\\\/|\/){2}127\.0\.0\.1(?:\\\/|\/)/g, '/')
  .replace(/<link[^>]+(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/g, '')
  .replace('</head>', mock + '</head>');
const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.png':'image/png', '.webp':'image/webp' };
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/dashboard' || pathname === '/') {
    res.setHeader('Content-Type', 'text/html');
    const legacy = new URL(req.url, 'http://localhost').searchParams.has('legacy');
    const seed = legacy && legacyPayload ? `<script>
      const seedDraft = ${JSON.stringify(legacyPayload).replace(/</g, '\\u003c')};
      const savedDraft = fixtureDrafts.get(seedDraft.draft_id);
      const legacyDraft = savedDraft ? { ...savedDraft.payload, draft_id: savedDraft.draft_id, revision: savedDraft.revision } : seedDraft;
      window.UIGENESIS_DRAFTS = [legacyDraft];
      if (!savedDraft) fixtureDrafts.set(legacyDraft.draft_id, { draft_id: legacyDraft.draft_id, revision: 2, project_id: null, payload: legacyDraft });
    </script>` : '';
    return res.end(seed ? html.replace('<script src="/assets/js/dashboard.js', seed + '<script src="/assets/js/dashboard.js') : html);
  }
  const file = path.resolve(root, 'public', '.' + decodeURIComponent(pathname));
  if (!file.startsWith(path.join(root, 'public') + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end();
  }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
class CDP {
  constructor(url) {
    this.ws = new WebSocket(url); this.id = 0; this.pending = new Map(); this.errors = [];
    this.ready = new Promise((r, j) => { this.ws.onopen=r; this.ws.onerror=j; });
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id) { const p=this.pending.get(m.id); if (p) { this.pending.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); } }
      else if (m.method === 'Runtime.exceptionThrown') this.errors.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
      else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') this.errors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
    };
  }
  async send(method, params={}) {
    await this.ready; const id=++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, {resolve, reject}); this.ws.send(JSON.stringify({id, method, params}));
    });
  }
  async eval(expression) {
    const r=await this.send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});
    if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  click(s) { return this.eval(`document.querySelector(${JSON.stringify(s)}).click()`); }
  input(s, v) { return this.eval(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`); }
  async shot(name) {
    await sleep(250); const r=await this.send('Page.captureScreenshot', {format:'png'});
    fs.writeFileSync(path.join(shots, name+'.png'), Buffer.from(r.data, 'base64'));
  }
  async fullShot(name) {
    await sleep(250);
    const { cssContentSize: s } = await this.send('Page.getLayoutMetrics');
    const r=await this.send('Page.captureScreenshot', {format:'png', captureBeyondViewport:true,
      clip:{x:0, y:0, width:s.width, height:Math.min(s.height, 6000), scale:1}});
    fs.writeFileSync(path.join(shots, name+'.png'), Buffer.from(r.data, 'base64'));
  }
}
let browser, client;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  fs.mkdirSync(shots, {recursive:true});
  const profile=path.join(temp, 'chrome-profile');
  browser=spawn(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-proxy-server',
    '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  browser.on('error', e => console.error('Chrome launch:', e.message));
  const portFile=path.join(profile, 'DevToolsActivePort');
  await until(()=>fs.existsSync(portFile), 'Chrome startup');
  const port=fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  client=new CDP(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await client.send('Runtime.enable'); await client.send('Page.enable'); await client.send('Log.enable');
  const size=async width=>client.send('Emulation.setDeviceMetricsOverride', {width, height:900, deviceScaleFactor:1, mobile:false});
  await size(1440);
  await client.send('Page.navigate', {url:'http://127.0.0.1:'+server.address().port+'/dashboard#generator'});
  await until(()=>client.eval("document.querySelector('#methodSection') && !document.querySelector('#methodSection').hidden && typeof UIGDraftSync !== 'undefined'"), 'dashboard');
  await client.click('[data-generation-mode="template"]');
  await until(()=>client.eval("!document.querySelector('#templateSection').hidden"), 'template gallery');
  assert.equal(await client.eval("document.querySelector('#templateBrandInput') === null"), true, 'gallery has no brand field');
  await client.input('#templateSearchInput', 'pendopo');
  assert.equal(await client.eval("[...document.querySelectorAll('#templateChoiceGrid .template-choice-card')].filter(c=>!c.hidden).length"), 1, 'template search still works');
  await client.input('#templateSearchInput', '');
  await client.shot('01-template-gallery-1440');
  await client.click('[data-use-template]');
  await sleep(900);
  assert.equal(await client.eval("window.fixtureRequests.filter(r=>r.path==='/user-drafts' && r.method==='POST').length"), 0, 'selection alone creates no draft');
  assert.equal(await client.eval("document.querySelector('#briefTitle').textContent"), 'Beri nama proyek');
  assert.equal(await client.eval("document.querySelector('[aria-current=step]').textContent.trim()"), '2 Nama Proyek');
  await client.shot('02-template-name-1440');
  await client.input('#appNameInput', 'Proyek Uji');
  await client.click('#recommendBtn');
  await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-mockup')"), 'template preview');
  assert.equal(await client.eval("document.querySelector('[aria-current=step]').textContent.trim()"), '3 Pratinjau');
  await client.shot('03-template-preview-1440');
  await client.click('#editMockupBtn');
  assert.equal(await client.eval("document.querySelector('[aria-current=step]').textContent.trim()"), '4 Edit Desain');
  await client.shot('04-template-edit-1440');
  await client.click('#editMockupBtn');
  assert.equal(await client.eval("document.querySelector('[aria-current=step]').textContent.trim()"), '5 Simpan');
  await client.shot('05-template-save-1440');
  await client.click('#saveBtn');
  await client.eval("document.querySelector('#saveForm').requestSubmit()");
  await until(()=>client.eval("window.fixtureRequests.some(r=>r.path==='/projects' && r.method==='POST')"), 'template save');
  await until(()=>client.eval("!document.querySelector('#saveModal').classList.contains('open')"), 'save modal closed');
  for (const width of [1280, 1024, 768, 390, 375, 320]) {
    await size(width); await client.shot('responsive-template-'+width);
    const bounds=await client.eval("(()=>{const e=document.querySelector('#flowSteps');return {scroll:e.scrollWidth,client:e.clientWidth}})()");
    assert.ok(bounds.scroll<=bounds.client+1, 'stepper overflow '+width);
  }
  await size(1440);
  // Start a fresh design through the existing workspace control.
  await client.click('[data-workspace-new]');
  await client.click('[data-workspace-mode="ai"]');
  await until(()=>client.eval("!document.querySelector('#briefSection').hidden"), 'new AI design');
  await client.input('#appNameInput', 'Aplikasi Uji');
  await client.input('#appCategory', 'commerce');
  await client.input('#appStyle', 'modern');
  await client.input('#siteStructure', 'single_page');
  assert.equal(await client.eval("document.querySelector('#pageOptionsLegend').textContent"), 'Bagian yang dibutuhkan');
  await client.eval("document.querySelector('#pageOptions input').click()");
  await client.eval("document.querySelector('#featureOptions input')?.click()");
  await client.shot('06-ai-brief-1440');
  await client.fullShot('06-ai-brief-full-1440');
  await client.click('#recommendBtn');
  await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-palette') && !document.querySelector('#recommendBtn').disabled"), 'AI palette');
  await client.shot('07-ai-palette-1440');
  await client.click('#prepareDesignBtn');
  await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-design')"), 'AI summary');
  assert.ok(await client.eval("document.querySelector('#designSummary').textContent.includes('Aplikasi Uji') && document.querySelector('#designSummary').textContent.includes('Home') && document.querySelector('#designSummary').textContent.includes('Promo & kupon')"));
  await client.shot('08-ai-summary-1440');
  await client.click('#backToPaletteBtn'); await client.click('#backToBriefBtn');
  assert.equal(await client.eval("document.querySelector('#appNameInput').value"), 'Aplikasi Uji');
  assert.equal(await client.eval("document.querySelectorAll('#pageOptions input:checked').length"), 1);
  for (const width of [1280, 1024, 768, 390, 375, 320]) {
    await size(width); await client.shot('responsive-ai-brief-'+width);
    assert.ok(await client.eval("(()=>{const e=document.querySelector('#flowSteps');return e.scrollWidth<=e.clientWidth+1})()"), 'AI stepper overflow '+width);
  }
  // Resume an old template draft from the former summary step.
  legacyPayload=await client.eval("(()=>{const p=structuredClone(fixtureDrafts.get('DRF-1').payload);p.flowStep='design';p.state.colors.primary='#123456';return {...p,draft_id:'DRF-LEGACY',revision:2,project_id:null}})()");
  await size(1440);
  await client.send('Page.navigate', {url:'http://127.0.0.1:'+server.address().port+'/dashboard?legacy=1#projects'});
  await until(()=>client.eval("!!document.querySelector('[data-workspace-action=continue][data-id=DRF-LEGACY]')"), 'legacy draft card');
  await client.click('[data-workspace-action=continue][data-id="DRF-LEGACY"]');
  await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-mockup')"), 'legacy template preview');
  assert.equal(await client.eval("document.querySelector('[aria-current=step]').textContent.trim()"), '3 Pratinjau');
  assert.equal(await client.eval("window.fixtureRequests.filter(r=>r.path==='/user-drafts' && r.method==='POST').length"), 0, 'resume creates no draft');
  await client.click('#editTemplateSettingsBtn');
  await client.input('#appNameInput', 'Nama Lama Diubah');
  await sleep(1300);
  const restored=await client.eval("fixtureDrafts.get('DRF-LEGACY').payload");
  assert.equal(restored.state.colors.primary, '#123456', 'legacy colors retained');
  await client.shot('09-legacy-template-name-1440');
  await client.send('Page.reload');
  await until(()=>client.eval("!!document.querySelector('#sideNav [data-view=projects]')"), 'reload');
  await client.click('#sideNav [data-view=projects]');
  await until(()=>client.eval("!!document.querySelector('[data-workspace-action=continue][data-id=DRF-LEGACY]')"), 'draft after refresh');
  await client.click('[data-workspace-action=continue][data-id="DRF-LEGACY"]');
  await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-form') && !document.querySelector('#briefSection').hidden"), 'resume name after refresh');
  assert.equal(await client.eval("document.querySelector('#appNameInput').value"), 'Nama Lama Diubah');
  // A legacy draft stopped before applying its custom palette.
  legacyPayload=structuredClone(restored);
  legacyPayload.draft_id='DRF-PALETTE';
  legacyPayload.flowStep='palette';
  legacyPayload.state.templateReady=false;
  legacyPayload.state.colors.primary='#654321';
  legacyPayload.paletteUi={ choices:[0], selected:0, source:'community', aiChoices:[],
    overrides:{ [legacyPayload.appBrief.style+':0']:{name:'Kustom', colors:{
      primary:'#abcdef', secondary:'#123456', accent:'#654321', background:'#ffffff', text:'#111111'
    }} } };
  await client.send('Page.navigate', {url:'http://127.0.0.1:'+server.address().port+'/dashboard?legacy=palette#projects'});
  await until(()=>client.eval("!!document.querySelector('[data-workspace-action=continue][data-id=DRF-PALETTE]')"), 'legacy palette card');
  await client.click('[data-workspace-action=continue][data-id="DRF-PALETTE"]');
  await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-mockup')"), 'legacy palette preview');
  await client.click('#editTemplateSettingsBtn');
  await client.input('#appNameInput', 'Palet Dipertahankan');
  await sleep(1300);
  assert.equal(await client.eval("fixtureDrafts.get('DRF-PALETTE').payload.state.colors.primary"), '#abcdef');
  console.log(JSON.stringify({result:'passed', requests:await client.eval('window.fixtureRequests'), consoleErrors:client.errors}, null, 2));
})().catch(e=>{console.error(e.stack);console.error('Browser errors', client?.errors);process.exitCode=1;})
  .finally(async()=>{if(client){try{await client.send('Browser.close')}catch{} client.ws.close();} if(browser&&!browser.killed)browser.kill(); server.close(); await sleep(500); try{fs.rmSync(temp, {recursive:true, force:true, maxRetries:3});}catch{}});
