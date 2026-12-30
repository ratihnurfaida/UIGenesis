// Menguji tampilan dan penggunaan template.
// Read-only browser fixture. All application writes and AI requests are mocked.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const shots = path.join(root, 'docs/design-creation-refinement/pendopo-rasa-fix/screenshots');
const temp = fs.mkdtempSync(path.join(root, 'storage/app/private/uig-pendopo-'));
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
  if (options.body instanceof FormData) {
    window.fixtureRequests.push({ path: url.pathname, method, upload: true });
    return new Response(JSON.stringify({ url: '/assets/template-sites/pendoporasa-preview/dist/src/assets/images/about_rempah_dapur_indonesia_1797255015165.jpg' }), { headers: { 'Content-Type': 'application/json' } });
  }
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
const missingPendopo = [];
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
    let page = seed ? html.replace('<script src="/assets/js/dashboard.js', seed + '<script src="/assets/js/dashboard.js') : html;
    if (new URL(req.url, 'http://localhost').searchParams.has('legacy-preview')) {
      page = page.replace('/assets/js/mockups.js?', '/assets/js/mockups.js?legacy=1&');
    }
    return res.end(page);
  }
  const file = path.resolve(root, 'public', '.' + decodeURIComponent(pathname));
  if (!file.startsWith(path.join(root, 'public') + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    if (pathname.includes('pendoporasa')) missingPendopo.push(pathname);
    res.writeHead(404); return res.end();
  }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  if (pathname === '/assets/js/mockups.js' && new URL(req.url, 'http://localhost').searchParams.has('legacy')) {
    return res.end(fs.readFileSync(file, 'utf8').replace('const directory = template?.bundle || bundle;', 'const directory = bundle;'));
  }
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
  async elementShot(name, selector) {
    const clip = await this.eval(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:1}})()`);
    const r=await this.send('Page.captureScreenshot', {format:'png', captureBeyondViewport:true, clip});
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
  const portFile=path.join(profile, 'DevToolsActivePort');
  await until(()=>fs.existsSync(portFile), 'Chrome startup');
  const port=fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  client=new CDP(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await client.send('Runtime.enable'); await client.send('Page.enable'); await client.send('Log.enable');
  await client.send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
  const base='http://127.0.0.1:'+server.address().port;
  const gallery=async legacy=>{
    const url=base+'/dashboard'+(legacy?'?legacy-preview=1':'?fixed=1')+'#generator';
    await client.send('Page.navigate', {url});
    await until(()=>client.eval('location.href==='+JSON.stringify(url)+" && document.readyState==='complete' && !!document.querySelector('[data-generation-mode=template]') && !document.querySelector('#methodSection').hidden"), 'dashboard');
    await client.click('[data-generation-mode=template]');
    await until(()=>client.eval("!!document.querySelector('[data-template-key=pendoporasa]')"), 'gallery');
    await client.eval("document.querySelector('[data-template-key=pendoporasa]').scrollIntoView({block:'center'})");
    await until(async()=>{await client.eval("document.querySelector('[data-template-key=pendoporasa]').scrollIntoView({behavior:'instant',block:'center'})");return client.eval("!!document.querySelector('[data-template-key=pendoporasa] iframe')")}, 'thumbnail');
  };
  await gallery(true);
  await client.eval("document.querySelector('[data-template-key=pendoporasa]').scrollIntoView({behavior:'instant',block:'center'})");
  await sleep(700);
  await client.elementShot('01-before-reproduced-gallery', '[data-template-key=pendoporasa]');
  await client.click('[data-view-template=pendoporasa]');
  await until(()=>client.eval("!!document.querySelector('.template-full-frame')?.contentDocument?.querySelector('#root [role=img]')"), 'original preview');
  await client.shot('02-before-preview-current-source');
  assert.ok(missingPendopo.includes('/assets/template-sites/pendoporasa/dist/index.html'), 'reproduced original thumbnail 404');
  missingPendopo.length = 0;
  await gallery(false);
  await until(()=>client.eval("!!document.querySelector('[data-template-key=pendoporasa] iframe')?.contentDocument?.querySelector('#root [role=img]')"), 'thumbnail rendered');
  await client.eval("document.querySelector('[data-template-key=pendoporasa]').scrollIntoView({behavior:'instant',block:'center'})");
  await client.elementShot('03-after-gallery', '[data-template-key=pendoporasa]');
  await client.click('[data-view-template=hollr]');
  await until(()=>client.eval("document.querySelector('.template-full-frame')?.contentDocument?.body?.textContent.includes('Louder Work')"), 'other template preview');
  await client.click('[data-template-dialog-close]');
  await client.click('[data-view-template=pendoporasa]');
  await until(()=>client.eval("!!document.querySelector('.template-full-frame')?.contentDocument?.querySelector('#root [role=img]')"), 'preview');
  await client.shot('04-after-preview');
  await client.click('[data-template-dialog-close]');
  await client.click('[data-use-template=pendoporasa]');
  await client.input('#appNameInput', 'Pendopo Uji');
  await client.click('#recommendBtn');
  await until(()=>client.eval("!!document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]')?.contentDocument?.querySelector('#root [role=img]')"), 'selected template');
  await client.shot('05-selected');
  await client.click('#editMockupBtn');
  await until(()=>client.eval("!!document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]')?.contentDocument?.querySelector('#root[data-uigenesis-canvas]')"), 'editor mounted');
  await client.eval("document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]').contentDocument.querySelector('[role=img]').click()");
  assert.equal(await client.eval("document.querySelector('#canvasImageSourceField').hidden"), false);
  const replacement='/assets/template-sites/pendoporasa-preview/dist/src/assets/images/hero_pendopo_nusantara_feast_1797255015446.jpg';
  await client.input('#canvasImageSourceInput', replacement);
  await until(()=>client.eval("Array.from(fixtureDrafts.values()).some(d=>JSON.stringify(d.payload.state.customPages||{}).includes('hero_pendopo_nusantara_feast_1797255015446.jpg'))"), 'autosaved image URL');
  await client.eval(`(async()=>{const blob=await (await nativeFetch('${replacement}')).blob();const transfer=new DataTransfer();transfer.items.add(new File([blob],'test.jpg',{type:'image/jpeg'}));const input=document.querySelector('#canvasImageFileInput');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await until(()=>client.eval("Array.from(fixtureDrafts.values()).some(d=>JSON.stringify(d.payload.state.customPages||{}).includes('about_rempah_dapur_indonesia_1797255015165.jpg'))"), 'autosaved image');
  assert.ok(await client.eval("fixtureRequests.some(r=>r.upload)"), 'mock upload requested');
  await client.eval("(()=>{const f=document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]');f.scrollIntoView({behavior:'instant',block:'center'});f.contentDocument.querySelector('[role=img]').scrollIntoView({behavior:'instant',block:'center'});})()");
  await client.shot('06-image-edit');
  const draft=await client.eval("Array.from(fixtureDrafts.values()).find(d=>d.payload.state.type==='pendoporasa')");
  assert.ok(draft);
  legacyPayload={...draft.payload, draft_id:draft.draft_id, revision:draft.revision};
  await client.send('Page.navigate', {url:base+'/dashboard?legacy=1#projects'});
  await until(()=>client.eval('!!document.querySelector('+JSON.stringify('[data-workspace-action=continue][data-id="'+draft.draft_id+'"]')+')'), 'draft card');
  await client.click('[data-workspace-action=continue][data-id="'+draft.draft_id+'"]');
  await until(()=>client.eval("!!document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]')?.contentDocument?.querySelector('#root [role=img]')?.style.backgroundImage.includes('about_rempah_dapur_indonesia')"), 'restored');
  assert.ok(await client.eval("document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]').contentDocument.querySelector('[role=img]').style.backgroundImage.includes('about_rempah_dapur_indonesia')"), 'restored image');
  await client.eval("(()=>{const f=document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]');f.scrollIntoView({behavior:'instant',block:'center'});f.contentDocument.querySelector('[role=img]').scrollIntoView({behavior:'instant',block:'center'});})()");
  await client.shot('07-restored-image');
  if (await client.eval("document.querySelector('#generatorFlow').classList.contains('stage-edit')")) {
    await client.click('#editMockupBtn');
    await until(()=>client.eval("!document.querySelector('#generatorFlow').classList.contains('stage-edit')"), 'finish editing');
  }
  await until(()=>client.eval("!!document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]')?.contentDocument?.querySelector('nav a[href=\"/menu\"]')"), 'navigation ready');
  await client.eval("document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]').contentDocument.querySelector('nav a[href=\"/menu\"]').click()");
  await until(()=>client.eval("document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]')?.src.includes('route=%2Fmenu') && !!document.querySelector('#mockupSection iframe[data-bundled-template=pendoporasa-preview]')?.contentDocument?.querySelector('#root h1')"), 'menu navigation');
  assert.deepEqual(missingPendopo, [], 'no Pendopo asset 404 after fix');
  console.log(JSON.stringify({result:'passed', pendopo404:missingPendopo, otherConsoleErrors:client.errors.filter(e=>!e.includes('ERR_NAME_NOT_RESOLVED')&&!e.includes('/pendoporasa/dist/index.html'))}, null, 2));
})().catch(async e=>{console.error(e.stack);try{console.error('State', await client?.eval("JSON.stringify({flow:document.querySelector('#generatorFlow')?.className,frames:[...document.querySelectorAll('iframe')].filter(f=>f.dataset.bundledTemplate==='pendoporasa-preview').map(f=>({src:f.src,ready:f.contentDocument?.readyState,root:f.contentDocument?.querySelector('#root')?.outerHTML.slice(0,200)}))})"));}catch{} console.error('Browser errors', client?.errors?.filter(e=>!e.includes('ERR_NAME_NOT_RESOLVED')));process.exitCode=1;})
  .finally(async()=>{if(client){try{await client.send('Browser.close')}catch{} client.ws.close();} if(browser&&!browser.killed)browser.kill(); server.close(); await sleep(500); try{fs.rmSync(temp, {recursive:true, force:true, maxRetries:3});}catch{}});
