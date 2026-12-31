// Menguji penyimpanan dan pemulihan draft.
// Chrome DevTools Protocol regression runner. Requires the isolated PHP server.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const url = process.env.DRAFT_BROWSER_URL;
const token = process.env.DRAFT_BROWSER_TOKEN;
const profile = process.env.DRAFT_BROWSER_PROFILE || path.join(process.env.DRAFT_TEST_DIR || '', 'browser-profile');
const finalPhase = process.env.DRAFT_BROWSER_PHASE === 'final';
const dashboardPhase = finalPhase || process.env.DRAFT_BROWSER_PHASE === 'dashboard';
const shots = process.env.DRAFT_BROWSER_SHOTS || path.resolve(__dirname, '../../docs/project-draft-implementation/' + (dashboardPhase ? 'dashboard' : 'frontend') + '/screenshots');
if (!url?.startsWith('http://127.0.0.1:') || !token || !process.env.DRAFT_TEST_DIR) throw new Error('Isolated server required');
async function until(fn, label, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { try { const value = await fn(); if (value) return value; } catch {} await sleep(100); }
  throw new Error('Timed out: ' + label);
}
class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl); this.seq = 0; this.pending = new Map(); this.events = new Map();
    this.ready = new Promise((resolve, reject) => { this.ws.onopen = resolve; this.ws.onerror = reject; });
    this.ws.onmessage = event => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const p = this.pending.get(msg.id); if (!p) return;
        this.pending.delete(msg.id); clearTimeout(p.timer);
        msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
      } else for (const fn of this.events.get(msg.method) || []) fn(msg.params);
    };
  }
  on(method, fn) { this.events.set(method, [...(this.events.get(method) || []), fn]); }
  async send(method, params = {}) {
    await this.ready; const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error('CDP timeout ' + method)); }, 20000);
      this.pending.set(id, { resolve, reject, timer }); this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const result = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  async click(selector) { await this.eval('document.querySelector(' + JSON.stringify(selector) + ').click()'); }
  async input(selector, value) {
    await this.eval('(()=>{const e=document.querySelector(' + JSON.stringify(selector) + ');e.value=' +
      JSON.stringify(value) + ';e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  }
  async screenshot(name) {
    if (finalPhase) {
      await until(() => this.eval('!Array.from(document.querySelectorAll(".workspace-thumb[data-preview-state=loading]")).some(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight})'), 'visible thumbnails settled', 18000);
    }
    const shot = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(path.join(shots, name), Buffer.from(shot.data, 'base64'));
  }
}
let chrome;
const clients = [];
const diagnostics = { errors: [], responses: [] };
function unzipEntries(bytes) {
  const z = Buffer.from(bytes), files = new Map();
  for (let i = 0; i + 46 <= z.length; i++) {
    if (z.readUInt32LE(i) !== 0x02014b50) continue;
    const method = z.readUInt16LE(i + 10), size = z.readUInt32LE(i + 20);
    const n = z.readUInt16LE(i + 28), extra = z.readUInt16LE(i + 30), comment = z.readUInt16LE(i + 32);
    const offset = z.readUInt32LE(i + 42), name = z.toString('utf8', i + 46, i + 46 + n);
    assert.equal(z.readUInt32LE(offset), 0x04034b50);
    const start = offset + 30 + z.readUInt16LE(offset + 26) + z.readUInt16LE(offset + 28);
    const data = z.subarray(start, start + size);
    files.set(name, (method === 8 ? require('node:zlib').inflateRawSync(data) : data).toString('utf8'));
    i += 45 + n + extra + comment;
  }
  return files;
}
async function main() {
  fs.mkdirSync(profile, { recursive: true });
  const activePort = path.join(profile, 'DevToolsActivePort');
  // A fresh profile is supplied by the launcher for each run.
  if (fs.existsSync(activePort)) throw new Error('Use a fresh browser profile');
  let dev;
  async function launchChrome() {
    chrome = spawn(process.env.DRAFT_CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
      '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
      '--disable-component-update', '--disable-sync', '--no-proxy-server', '--remote-debugging-port=0',
      '--user-data-dir=' + profile, 'about:blank'
    ], { windowsHide: true, stdio: 'ignore' });
    const port = await until(() => fs.existsSync(activePort) && Number(fs.readFileSync(activePort, 'utf8').split('\n')[0]), 'Chrome startup', 30000);
    dev = 'http://127.0.0.1:' + port;
  }
  await launchChrome();
  let aiCalls = 0, exceptions = [];
  async function tab() {
    const target = await (await fetch(dev + '/json/new?about:blank', { method: 'PUT' })).json();
    const c = new CDP(target.webSocketDebuggerUrl); clients.push(c);
    await c.send('Page.enable'); await c.send('Runtime.enable'); await c.send('Network.enable');
    await c.send('Network.setExtraHTTPHeaders', { headers: { 'X-Draft-Test-Token': token } });
    c.on('Runtime.exceptionThrown', e => {
      exceptions.push(e.exceptionDetails.text);
      diagnostics.errors.push((e.exceptionDetails.exception?.description || e.exceptionDetails.text).split('\n')[0]);
    });
    c.on('Network.responseReceived', e => {
      const u = new URL(e.response.url);
      if (u.pathname.includes('draft') || u.pathname.includes('/export/') || e.response.status >= 400) diagnostics.responses.push([u.pathname, e.response.status]);
    });
    c.on('Network.requestWillBeSent', e => { if (/\/ai\/|\/mockup-usage/.test(e.request.url)) aiCalls++; });
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    return c;
  }
  let a = await tab();
  const downloads = path.join(profile, 'downloads');
  fs.mkdirSync(downloads, { recursive: true });
  await a.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
  if (finalPhase) {
    await a.send('Page.navigate', { url: url + '/login' });
    await until(() => a.eval('!!document.querySelector("input[name=_token]")'), 'real login form');
    const auth = await a.eval('fetch("/dashboard").then(r=>({status:r.status,path:new URL(r.url).pathname}))');
    assert.deepEqual(auth, { status: 200, path: '/login' });
    assert.equal(await a.eval('fetch("/login",{method:"POST",headers:{Accept:"application/json"}}).then(r=>r.status)'), 419, 'CSRF required');
    // The protected-route middleware invalidates the previous session.
    await a.send('Page.navigate', { url: url + '/login?fresh=1' });
    await until(() => a.eval('location.search==="?fresh=1" && !!document.querySelector("input[name=_token]")'), 'fresh login session');
    const credentials = JSON.stringify({ email: process.env.DRAFT_BROWSER_USER + '@example.invalid', password: token });
    const login = await a.eval('(async()=>{const c=' + credentials + ';const body=new URLSearchParams({...c,_token:document.querySelector("input[name=_token]").value});const r=await fetch("/login",{method:"POST",body});return {status:r.status,path:new URL(r.url).pathname}})()');
    assert.deepEqual(login, { status: 200, path: '/dashboard' }, 'real login');
    await a.send('Page.navigate', { url: url + '/dashboard#projects' });
    await until(() => a.eval('!!document.querySelector("#projGrid [data-workspace-action=export]")'), 'saved export fixture');
    assert.equal(await a.eval('fetch("/user-drafts",{method:"POST",headers:{Accept:"application/json","Content-Type":"application/json"},body:"{}"}).then(r=>r.status)'), 419, 'authenticated CSRF required');
    const project = await a.eval('document.querySelector("#projGrid [data-workspace-action=export]").dataset.id');
    for (const [format, expected] of Object.entries({
      html: ['index.html'], react: ['src/App.jsx', 'src/style.css', 'package.json'],
      next: ['app/page.jsx', 'app/layout.jsx', 'app/globals.css'], laravel: ['routes/web.php', 'resources/views/uigenesis-preview.blade.php']
    })) {
      const bytes = await a.eval('fetch(' + JSON.stringify('/projects/' + project + '/export/' + format) + ').then(async r=>{if(!r.ok)throw Error("export "+r.status);return Array.from(new Uint8Array(await r.arrayBuffer()))})');
      const files = unzipEntries(bytes);
      for (const file of expected) assert.ok(files.has(file), format + ': ' + file);
      if (format === 'react' || format === 'next') assert.ok(!files.get(expected[0]).includes('<iframe'), format + ' native component');
    }
    assert.equal(await a.eval('fetch("/logout",{method:"POST",headers:{"X-CSRF-TOKEN":document.querySelector("meta[name=csrf-token]").content}}).then(r=>new URL(r.url).pathname)'), '/', 'logout');
    assert.equal(await a.eval('fetch("/dashboard").then(r=>new URL(r.url).pathname)'), '/login', 'session ended');
    console.log('PASS real login/logout, CSRF, protected route and four ZIP formats');
  }
  await a.send('Page.navigate', { url: url + '/__draft_test/login' });
  await until(() => a.eval('document.readyState==="complete" && !!window.UIGDraftSync && !!document.querySelector("#view-generator.active") && location.hash==="#generator"'), 'dashboard login');
  if (process.env.DRAFT_BROWSER_PHASE === 'lifecycle') {
    const scenario = process.env.UIG_NAVIGATION_TEST === '1' ? './navigation-patch.cjs' : './draft-lifecycle.cjs';
    await require(scenario)({ a, until, sleep, assert, url });
    assert.equal(aiCalls, 0);
    assert.deepEqual(exceptions, []);
    return;
  }
  if (dashboardPhase) {
    await a.send('Page.navigate', { url: url + '/dashboard#overview' });
    await until(() => a.eval('document.querySelector("#view-overview")?.classList.contains("active") && document.querySelectorAll("#recentList .workspace-card").length===4'), 'overview cards');
    await sleep(1200);
    await a.screenshot('01-ringkasan.png');
    await a.send('Page.navigate', { url: url + '/dashboard#projects' });
    await until(() => a.eval('document.querySelector("#view-projects")?.classList.contains("active") && document.querySelectorAll("#projGrid .workspace-card").length===4'), 'project cards');
    const count = expression => a.eval('document.querySelectorAll(' + JSON.stringify(expression) + ').length');
    assert.equal(await count('#projGrid .workspace-status.draft'), 2);
    assert.equal(await count('#projGrid .workspace-status.changes'), 1);
    assert.equal(await count('#projGrid .workspace-status.saved'), 1);
    if (finalPhase) {
      assert.ok(await a.eval('document.body.textContent.includes("Kelola seluruh proyek dan draft desain Anda.")'), 'subtitle');
      await until(() => a.eval('!!document.querySelector("#projGrid .workspace-thumb[data-preview-state=ready]")'), 'preview ready');
      await a.eval('(()=>{document.querySelector("[data-workspace-status=draft]").click();const f=document.querySelector("#projGrid .workspace-thumb[data-preview-state=loading] iframe");if(f)f.dispatchEvent(new Event("error"));})()');
      assert.ok(await a.eval('!!document.querySelector("#projGrid .workspace-thumb[data-preview-state=failed]")'), 'preview fallback');
      await a.click('[data-workspace-status="all"]');
      assert.ok(await a.eval('(()=>{const c=[...document.querySelectorAll("#projGrid .workspace-card")];return c.every(x=>Math.abs(x.getBoundingClientRect().height-c[0].getBoundingClientRect().height)<2)})()'), 'equal card heights');
    }
    await a.screenshot('02-proyek-semua.png');
    await a.click('[data-workspace-status="draft"]');
    assert.equal(await count('#projGrid .workspace-card'), 3);
    await a.screenshot('03-status-draft.png');
    await a.click('[data-workspace-status="saved"]');
    assert.equal(await count('#projGrid .workspace-card'), 1);
    await a.screenshot('04-status-tersimpan.png');
    await a.click('[data-workspace-status="all"]');
    await a.input('#projSearch', 'Template perubahan');
    assert.equal(await count('#projGrid .workspace-card'), 1);
    await a.screenshot('05-draft-perubahan.png');
    await a.input('#projSearch', '');
    await a.eval('(()=>{const e=document.querySelector("#projFilter");e.value="ai";e.dispatchEvent(new Event("change"))})()');
    assert.equal(await count('#projGrid .workspace-card'), 2);
    await a.screenshot('06-filter-ai.png');
    await a.eval('(()=>{const e=document.querySelector("#projFilter");e.value="";e.dispatchEvent(new Event("change"));const s=document.querySelector("#workspaceSort");s.value="name";s.dispatchEvent(new Event("change"))})()');
    await a.eval('document.querySelector("#projGrid .workspace-status.changes").closest(".workspace-card").querySelector("summary").click()');
    await a.click('[data-workspace-action="cancel-change"]');
    await until(() => a.eval('document.querySelector("#workspaceCancelDialog").open'), 'cancel dialog');
    if (finalPhase) {
      assert.ok(await a.eval('document.activeElement.matches("[data-cancel-dismiss]")'), 'dialog initial focus');
      await a.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await a.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      assert.ok(await a.eval('document.activeElement.matches("[data-cancel-confirm]")'), 'dialog keyboard navigation');
    }
    await a.screenshot('07-dialog-batalkan.png');
    await a.click('[data-cancel-dismiss]');
    assert.equal(await count('#projGrid .workspace-status.changes'), 1);
    await a.click('[data-workspace-action="cancel-change"]');
    await a.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await a.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await until(() => a.eval('!document.querySelector("#workspaceCancelDialog").open'), 'escape cancellation');
    assert.equal(await count('#projGrid .workspace-status.changes'), 1);
    // A concurrent update must prevent deletion with the stale revision.
    const concurrent = await a.eval(`(async()=>{const id=document.querySelector('[data-workspace-action="cancel-change"]').dataset.id;
      const headers={'Accept':'application/json','Content-Type':'application/json','X-CSRF-TOKEN':document.querySelector('meta[name=csrf-token]').content};
      const d=(await (await fetch('/user-drafts/'+id,{headers})).json()).draft;
      const r=await fetch('/user-drafts/'+id,{method:'PUT',headers,body:JSON.stringify({revision:d.revision,project_id:d.project_id,payload:{...d.payload,fixtureChanged:true}})});return r.status})()`);
    assert.equal(concurrent, 200);
    await a.click('[data-workspace-action="cancel-change"]');
    await a.click('[data-cancel-confirm]');
    await until(() => a.eval('document.querySelector(".toast.error")?.textContent.includes("Versi draft telah berubah")'), 'stale cancellation rejected');
    assert.equal(await count('#projGrid .workspace-status.changes'), 1);
    await a.eval('window.__dashboardReload=true');
    await a.send('Page.reload');
    await until(() => a.eval('!window.__dashboardReload && document.readyState==="complete" && !!document.querySelector("#projGrid .workspace-status.changes")'), 'refresh latest revision');
    await a.click('[data-workspace-action="cancel-change"]');
    await a.click('[data-cancel-confirm]');
    await until(() => a.eval('document.querySelectorAll("#projGrid .workspace-status.saved").length===2'), 'cancel preserves saved project');
    assert.equal(await count('#projGrid .workspace-card'), 4);
    await a.eval('document.querySelector("#projGrid .workspace-status.draft").closest(".workspace-card").querySelector("summary").click()');
    a.on('Page.javascriptDialogOpening', () => { void a.send('Page.handleJavaScriptDialog', { accept: true }); });
    await a.click('[data-workspace-action="delete-draft"]');
    await until(() => a.eval('document.querySelectorAll("#projGrid .workspace-card").length===3'), 'independent draft deleted');
    for (const width of [1440, 1280, 1024, 768, 390, 375, 320]) {
      await a.send('Emulation.setDeviceMetricsOverride', { width, height: width < 500 ? 844 : 900, deviceScaleFactor: 1, mobile: false });
      await until(() => a.eval('window.innerWidth===' + width), 'viewport ' + width);
      assert.ok(await a.eval('document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2'), 'overflow at ' + width);
      if (width === 390) {
        if (finalPhase) {
          await a.click('#menuBtn');
          assert.ok(await a.eval('document.querySelector("#sidebar").classList.contains("open") && document.activeElement.id==="closeDrawer"'), 'drawer focus');
          await a.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
          await a.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
          assert.ok(await a.eval('!document.querySelector("#sidebar").classList.contains("open") && document.activeElement.id==="menuBtn"'), 'drawer focus restored');
        }
        await sleep(3500);
        await a.eval('window.scrollTo(0,0)');
        await sleep(400);
        await a.screenshot('08-mobile-proyek.png');
      }
    }
    assert.equal(aiCalls, 0); assert.deepEqual(exceptions, []);
    console.log('PASS dashboard: three statuses, deduplication, filters, cancellation, independent deletion, seven widths, zero AI calls');
    if (finalPhase) {
      await a.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await a.send('Page.navigate', { url: url + '/dashboard#generator' });
      await until(() => a.eval('document.readyState==="complete" && !document.querySelector("#methodSection").hidden'), 'restart fixture generator');
      await a.click('#methodSection [data-generation-mode="ai"]');
      await a.input('#appNameInput', 'Pemulihan browser ditutup');
      await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'restart fixture save');
      await a.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
      await a.input('#appNameInput', 'Perubahan offline sebelum browser ditutup');
      await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("Offline") && Object.keys(localStorage).some(k=>k.startsWith("uig:draft:v2:"))'), 'offline journal before browser close');
      await a.send('Browser.close');
      await until(() => chrome.exitCode !== null, 'Chrome process closed');
      const expectedProfile = path.resolve(process.env.DRAFT_TEST_DIR, path.basename(profile));
      assert.equal(path.resolve(profile), expectedProfile, 'isolated browser profile');
      assert.match(path.basename(profile), /^browser-profile-[a-f0-9]{32}$/);
      if (fs.existsSync(activePort)) fs.unlinkSync(activePort);
      await launchChrome();
      a = await tab();
      await a.send('Page.navigate', { url: url + '/dashboard#projects' });
      await until(() => a.eval('document.querySelector("#projGrid")?.textContent.includes("Perubahan offline sebelum browser ditutup")'), 'browser restart recovery');
      assert.equal(aiCalls, 0);
      console.log('PASS browser process restart: offline draft recovered from persistent profile');
    }
    return;
  }
  await a.click('#methodSection [data-generation-mode="ai"]');
  await a.input('#appNameInput', 'Draft pertama');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'first autosave');
  await a.screenshot('desktop-autosave.png');
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('document.querySelector("#view-projects")?.classList.contains("active")'), 'projects');
  await a.send('Page.navigate', { url: url + '/dashboard#generator' });
  await until(() => a.eval('document.readyState==="complete" && !!document.querySelector("#view-generator.active") && location.hash==="#generator"'), 'new generator');
  await a.click('#methodSection [data-generation-mode="ai"]');
  await a.input('#appNameInput', 'Draft kedua');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'second autosave');
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('document.querySelector("#projGrid")?.textContent.includes("Draft pertama") && document.querySelector("#projGrid")?.textContent.includes("Draft kedua")'), 'independent drafts');
  await a.eval('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Draft pertama")).click()');
  await until(() => a.eval('document.querySelector("#appNameInput")?.value==="Draft pertama" && location.hash==="#generator"'), 'resume first');
  const b = await tab();
  await b.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => b.eval('!!document.querySelector("[data-workspace-action=continue]")'), 'second tab projects');
  await b.eval('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Draft pertama")).click()');
  await until(() => b.eval('document.querySelector("#appNameInput")?.value==="Draft pertama" && location.hash==="#generator"'), 'second tab resume');
  await a.input('#appNameInput', 'Perubahan tab A');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'tab A save');
  await b.input('#appNameInput', 'Perubahan tab B');
  await until(() => b.eval('document.querySelector("#draftSaveStatus").textContent.includes("Konflik")'), 'tab B conflict');
  await b.click('#draftReviewBtn');
  await until(() => b.eval('document.querySelector("#draftConflictDialog").open'), 'conflict dialog');
  await b.screenshot('conflict-review.png');
  await b.click('#draftKeepCopy');
  await until(() => b.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'conflict copy');
  await a.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await a.input('#appNameInput', 'Perubahan offline');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("Offline")'), 'offline recovery');
  assert.ok(await a.eval('Object.keys(localStorage).some(k=>k.startsWith("uig:draft:v2:"))'));
  await a.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'reconnect');
  await a.eval('window.__fetchDraftTest=window.fetch;window.fetch=function(url,options){if(String(url).includes("/user-drafts"))return Promise.reject(new TypeError("simulated timeout"));return window.__fetchDraftTest.apply(this,arguments)}');
  await a.input('#appNameInput', 'Pulih setelah refresh');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("Gagal menyimpan")'), 'simulated timeout');
  assert.ok(await a.eval('Object.keys(localStorage).some(k=>k.startsWith("uig:draft:v2:"))'));
  await a.eval('window.__draftReloadMarker=true');
  await a.send('Page.reload');
  await until(() => a.eval('!window.__draftReloadMarker && document.readyState==="complete" && !!document.querySelector("#methodSection")'), 'reload');
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('document.querySelector("#projGrid")?.textContent.includes("Pulih setelah refresh")'), 'recovered after refresh');
  await a.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const fixtures = JSON.parse(fs.readFileSync(path.join(process.env.DRAFT_TEST_DIR, 'browser-fixtures.json'), 'utf8'));
  assert.equal(await a.eval('fetch("/user-drafts/' + fixtures.foreignDraft + '",{headers:{Accept:"application/json"}}).then(r=>r.status)'), 404, 'cross-account access');
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('document.querySelector("#projGrid")?.textContent.includes("AI fixture")'), 'AI fixture listed');
  await a.eval('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("AI fixture")).click()');
  await until(() => a.eval('!!document.querySelector("#mockup iframe[data-ai-code-page]") && document.querySelector("#generatorFlow").classList.contains("stage-finished")'), 'AI preview resume');
  assert.ok(await a.eval('document.querySelector("#editMockupBtn").hidden'), 'AI remains regeneration-only');
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('document.querySelector("#view-projects").classList.contains("active")'), 'leave AI preview');
  await a.eval('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Palette fixture")).click()');
  await until(() => a.eval('document.querySelectorAll("#recommendationList [data-recommendation]").length===3 && document.querySelector("#generatorFlow").classList.contains("stage-palette")'), 'restore palette choices');
  await a.click('#recommendationList [data-recommendation="1"]');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'palette selection autosave');
  await a.click('#prepareDesignBtn');
  await until(() => a.eval('document.querySelector("#generatorFlow").classList.contains("stage-design") && document.querySelector("#designSummary").textContent.includes("Fixture B")'), 'palette summary');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'summary autosave');
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('document.querySelector("#view-projects").classList.contains("active")'), 'leave palette summary');
  await a.eval('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Palette fixture")).click()');
  await until(() => a.eval('location.hash==="#generator" && document.querySelector("#view-generator").classList.contains("active") && document.querySelector("#generatorFlow").classList.contains("stage-design") && document.querySelector("#designSummary").textContent.includes("Fixture B")'), 'restore selected palette summary');
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('document.querySelector("#view-projects").classList.contains("active")'), 'leave restored summary');
  await a.send('Page.navigate', { url: url + '/dashboard?test=template#generator' });
  await until(() => a.eval('location.search==="?test=template" && document.readyState==="complete" && document.querySelector("#generatorFlow").classList.contains("stage-form") && !document.querySelector("#methodSection").hidden'), 'template start');
  await a.click('#methodSection [data-generation-mode="template"]');
  await until(() => a.eval('!!document.querySelector("#templateChoiceGrid [data-use-template]")'), 'template choices');
  await a.eval('document.querySelector("#templateChoiceGrid [data-use-template]").click()');
  await a.input('#appNameInput', 'Template uji');
  await a.click('#recommendBtn');
  await until(() => a.eval('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'template preview');
  await a.click('#editMockupBtn');
  await until(() => a.eval('document.querySelector("#generatorFlow").classList.contains("stage-edit")'), 'template editor');
  await until(() => a.eval('!!document.querySelector("#mockup iframe[data-bundled-template]")?.contentDocument?.querySelector("h1[contenteditable=true]")'), 'template canvas');
  await a.eval('(()=>{const d=document.querySelector("#mockup iframe[data-bundled-template]").contentDocument;const h=d.querySelector("h1");h.textContent="Judul hasil edit uji";h.dispatchEvent(new Event("input",{bubbles:true}));})()');
  // Reopen in the same tab while the canvas still has its editing baseline.
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'template edit saved');
  await a.eval('window.__autosaveRegression={original:window.fetch.bind(window),events:[],loseNext:false};window.fetch=async function(url,opts){const t=window.__autosaveRegression;const r=await t.original(url,opts);if(new URL(url,location.href).pathname.startsWith("/user-drafts/")&&opts?.method==="PUT"){const body=JSON.parse(opts.body);t.events.push({path:new URL(url,location.href).pathname,id:body.request_id,revision:body.revision,status:r.status});if(t.loseNext){t.loseNext=false;await new Promise(resolve=>setTimeout(resolve,1200));throw new TypeError("simulated lost response")}}return r};location.hash="#projects"');
  await until(() => a.eval('document.querySelector("#view-projects").classList.contains("active")'), 'template projects');
  await a.eval('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Template uji")).click()');
  await until(() => a.eval('location.hash==="#generator" && !!document.querySelector("#mockup iframe[data-bundled-template]")?.contentDocument?.querySelector("h1")'), 'reopened template');
  if (!await a.eval('document.querySelector("#generatorFlow").classList.contains("stage-edit")')) await a.click('#editMockupBtn');
  await until(() => a.eval('!!document.querySelector("#mockup iframe[data-bundled-template]")?.contentDocument?.querySelector("h1[contenteditable=true]")'), 'reopened editor');
  await sleep(1000);
  await a.eval('__autosaveRegression.loseNext=true');
  const editHeading = text => a.eval('(()=>{const h=document.querySelector("#mockup iframe[data-bundled-template]").contentDocument.querySelector("h1");h.textContent='+JSON.stringify(text)+';h.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await editHeading('Edit ulang pertama');
  await until(() => a.eval('__autosaveRegression.loseNext===false'), 'lost autosave response');
  await editHeading('Edit ulang terakhir');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'replayed autosave and queued edit', 20000);
  const autosaveEvents=await a.eval('__autosaveRegression.events');
  assert.ok(autosaveEvents.every(e=>e.status===200), 'no false conflict on reopen');
  assert.ok(autosaveEvents.some((e, i)=>i>0&&e.id===autosaveEvents[i-1].id), 'retry uses the same request id');
  await a.eval('window.fetch=__autosaveRegression.original');
  // An equivalent legacy journal must not create a false conflict or be removed.
  const draftPath=autosaveEvents.at(-1).path;
  await a.eval(`(async()=>{const d=(await (await fetch(${JSON.stringify(draftPath)},{headers:{Accept:'application/json'}})).json()).draft;
    localStorage.setItem('uig_draft_'+window.UIGENESIS_USER_ID,JSON.stringify({...d.payload,draft_id:d.draft_id}));})()`);
  await a.send('Page.reload');
  await until(() => a.eval('document.readyState==="complete" && Object.keys(localStorage).some(k=>k.startsWith("uig_draft_")&&k.endsWith(":imported-v1"))'), 'legacy journal evaluated');
  assert.ok(await a.eval('!!localStorage.getItem("uig_draft_"+window.UIGENESIS_USER_ID)'), 'legacy journal preserved');
  assert.ok(!await a.eval('Object.keys(localStorage).filter(k=>k.startsWith("uig:draft:v2:")).map(k=>JSON.parse(localStorage.getItem(k))).some(r=>String(r.draftId)===' + JSON.stringify(draftPath.split('/').pop()) + '&&r.conflict)'), 'equivalent legacy journal has no conflict');
  await a.eval('location.hash="#projects"');
  await until(() => a.eval('document.querySelector("#view-projects").classList.contains("active")'), 'legacy projects');
  await a.eval('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Template uji")).click()');
  await until(() => a.eval('location.hash==="#generator" && document.querySelector("#generatorFlow").classList.contains("stage-edit")'), 'resume after legacy check');
  await a.click('#editMockupBtn');
  await until(() => a.eval('!document.querySelector("#saveBtn").hidden'), 'finished editor');
  await a.click('#saveBtn');
  await a.input('#saveName', 'Proyek template uji');
  await a.eval('window.__realFetch=window.fetch;window.__loseSave=true;window.fetch=async function(url,options){const result=await window.__realFetch.apply(this,arguments);if(window.__loseSave && new URL(url,location.href).pathname==="/projects" && options?.method==="POST"){window.__loseSave=false;throw new TypeError("lost response")}return result}');
  await a.eval('document.querySelector("#saveForm").requestSubmit()');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("perlu dikonfirmasi")'), 'manual save lost response');
  await a.eval('document.querySelector("#saveForm").requestSubmit()');
  await until(() => a.eval('!document.querySelector("#saveModal").classList.contains("open") && document.querySelector("#saveBtn").disabled===false && document.querySelector("#draftSaveStatus").hidden'), 'manual save');
  await a.click('#exportBtn');
  await until(() => a.eval('!!document.querySelector("#exportFrameworkOptions [data-framework=html]")'), 'export options');
  await a.click('#exportFrameworkOptions [data-framework="html"]');
  await until(() => a.eval('!document.querySelector("#exportFrameworkOptions [data-framework=html]").disabled'), 'ZIP export');
  await until(() => diagnostics.responses.some(([p, s]) => /\/export\/html$/.test(p) && s === 200), 'ZIP export response');
  const zip = await until(() => fs.readdirSync(downloads).find(name => name.endsWith('.zip')), 'ZIP downloaded');
  assert.equal(fs.readFileSync(path.join(downloads, zip)).subarray(0, 2).toString(), 'PK');
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('document.querySelector("#projGrid").textContent.includes("Proyek template uji")'), 'saved project listed');
  const createsBeforeOpen = diagnostics.responses.filter(([p, s]) => p === '/user-drafts' && s === 201).length;
  await a.eval('Array.from(document.querySelectorAll("[data-workspace-action=open]")).find(b=>b.closest(".workspace-card").textContent.includes("Proyek template uji")).click()');
  await until(() => a.eval('!document.querySelector("#editTemplateSettingsBtn").hidden && location.hash==="#generator"'), 'open saved template');
  await until(() => a.eval('document.querySelector("#mockup iframe[data-bundled-template]")?.contentDocument?.body?.textContent.includes("Edit ulang terakhir")'), 'edited canvas restored');
  await a.click('#editMockupBtn');
  await sleep(900);
  assert.equal(diagnostics.responses.filter(([p, s]) => p === '/user-drafts' && s === 201).length, createsBeforeOpen, 'opening and finishing unchanged project must not create a draft');
  await a.click('#editTemplateSettingsBtn');
  await sleep(900);
  assert.equal(diagnostics.responses.filter(([p, s]) => p === '/user-drafts' && s === 201).length, createsBeforeOpen, 'opening settings must not create a draft');
  await a.input('#appNameInput', 'Perubahan template uji');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'linked draft autosave');
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('!!document.querySelector("[data-workspace-action=cancel-change]")'), 'linked draft listed');
  a.on('Page.javascriptDialogOpening', () => { void a.send('Page.handleJavaScriptDialog', { accept: true }); });
  await a.click('[data-workspace-action="cancel-change"]');
  await until(() => a.eval('document.querySelector("#workspaceCancelDialog").open'), 'linked cancellation confirmation');
  await a.click('[data-cancel-confirm]');
  try {
    await until(() => a.eval('document.querySelector("#projGrid").textContent.includes("Proyek template uji") && !document.querySelector("#projGrid [data-workspace-action=cancel-change]")'), 'cancel linked draft preserves project');
  } catch (error) {
    console.error('Cancellation UI:', await a.eval('({dialog:document.querySelector("#workspaceCancelDialog").open, result:document.querySelector("#workspaceCancelDialog").returnValue, cards:document.querySelector("#projGrid").innerText, toast:document.querySelector(".toast")?.textContent})'));
    throw error;
  }
  await a.send('Page.bringToFront');
  await until(() => a.eval('!document.querySelector(".toast")'), 'notifications cleared');
  for (const [width, height] of [[768, 1024], [390, 844]]) {
    await a.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await until(() => a.eval('document.documentElement.clientWidth <= ' + width), 'responsive width');
    await a.screenshot('responsive-' + width + '.png');
    assert.ok(await a.eval('document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2'), 'horizontal overflow at ' + width);
  }
  await a.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  // A divergent legacy recovery stays available for review and never overwrites the server.
  await a.send('Page.navigate', { url: url + '/dashboard#projects' });
  await until(() => a.eval('document.readyState==="complete" && !!window.UIGDraftSync && !!document.querySelector("meta[name=csrf-token]")'), 'legacy fixture page');
  const legacyFixture = await a.eval(`(async()=>{
    const headers={Accept:'application/json','Content-Type':'application/json','X-CSRF-TOKEN':document.querySelector('meta[name=csrf-token]').content};
    const payload={flowStep:'form',state:{brand:'  Teks uji  ',locks:{},customPages:{}},appBrief:{name:'Server uji'}};
    const r=await fetch('/user-drafts',{method:'POST',headers,body:JSON.stringify({request_id:crypto.randomUUID(),payload})});
    if(!r.ok)throw Error('fixture '+r.status);
    const d=(await r.json()).draft;
    if(d.payload.state.brand!==payload.state.brand || Array.isArray(d.payload.state.locks))throw Error('JSON types or whitespace changed');
    localStorage.setItem('uig_draft_'+window.UIGENESIS_USER_ID,JSON.stringify({...d.payload,draft_id:d.draft_id,appBrief:{name:'Recovery berbeda uji'}}));
    return {id:d.draft_id,revision:d.revision};
  })()`);
  await a.send('Page.reload');
  await until(() => a.eval('document.readyState==="complete" && Object.keys(localStorage).some(k=>k.startsWith("uig:draft:v2:")&&JSON.parse(localStorage.getItem(k)).conflict?.type==="recovery")'), 'divergent legacy recovery');
  assert.ok(await a.eval('!!localStorage.getItem("uig_draft_"+window.UIGENESIS_USER_ID)'), 'divergent legacy retained');
  const legacyRemote = await a.eval(`fetch('/user-drafts/${legacyFixture.id}',{headers:{Accept:'application/json'}}).then(r=>r.json()).then(d=>({revision:d.draft.revision,name:d.draft.payload.appBrief.name}))`);
  assert.deepEqual(legacyRemote, {revision:legacyFixture.revision, name:'Server uji'}, 'legacy recovery cannot overwrite server');
  await a.send('Page.navigate', { url: url + '/dashboard#generator' });
  await until(() => a.eval('!document.querySelector("#methodSection").hidden'), 'storage failure start');
  await a.click('#methodSection [data-generation-mode="ai"]');
  await a.eval('Storage.prototype.setItem=function(){throw new DOMException("quota","QuotaExceededError")}');
  await a.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await a.input('#appNameInput', 'Storage gagal');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("Gagal menyimpan di perangkat")'), 'storage failure status');
  await a.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await a.eval('window.__draftReloadMarker=true');
  await a.send('Page.reload');
  await until(() => a.eval('!window.__draftReloadMarker && document.readyState==="complete" && !!window.UIGDraftSync'), 'restore storage API');
  const expired = await a.eval('fetch("/__draft_test/expire",{method:"POST",headers:{"X-CSRF-TOKEN":document.querySelector("meta[name=csrf-token]").content,"Accept":"application/json"}}).then(r=>r.status)');
  assert.equal(expired, 200);
  if (await a.eval('!document.querySelector("#methodSection").hidden')) await a.click('#methodSection [data-generation-mode="ai"]');
  await a.input('#appNameInput', 'Sesi kedaluwarsa');
  await until(() => a.eval('document.querySelector("#draftSaveStatus").textContent.includes("Sesi berakhir")'), 'expired session status');
  assert.equal(await a.eval('document.querySelector("#mockupQuota").dataset.used'), '0', 'no AI quota consumption');
  assert.equal(aiCalls, 0, 'AI requests must remain blocked');
  assert.deepEqual(exceptions, [], 'uncaught browser exceptions');
  console.log('PASS browser: drafts, AI/template resume, editor, manual save, export, cancellation, conflict, offline, storage/session errors, account isolation, responsive, zero AI calls');
}
main().catch(async e => {
  console.error(e.message, JSON.stringify(diagnostics));
  if (clients[0]) {
    try { console.error('UI diagnostics:', await clients[0].eval('({ready:document.readyState, sync:typeof window.UIGDraftSync, status:document.querySelector("#draftSaveStatus")?.textContent, flow:document.querySelector("#generatorFlow")?.className, method:document.querySelector("#methodSection")?.hidden, page:location.pathname})')); } catch {}
  }
  process.exitCode = 1;
}).finally(async () => {
  if (clients[0]) { try { await Promise.race([clients[0].send('Browser.close'), sleep(1000)]); } catch {} }
  for (const c of clients) c.ws.close();
  if (chrome) chrome.kill();
});
