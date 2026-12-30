// Menguji tampilan dan akses pengguna.
// Chrome viewport and touch checks. Run only through the isolated test harness.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL, token = process.env.DRAFT_BROWSER_TOKEN;
if (!process.env.DRAFT_TEST_DIR || process.env.UIG_MOBILE_TEST !== '1' ||
    !token || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base || '')) throw Error('Isolated harness required.');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, label, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { const value = await fn(); if (value) return value; } catch {} await sleep(80); }
  throw Error('Timeout: ' + label);
}
let chrome, ws;
(async () => {
  const profile = path.join(process.env.DRAFT_TEST_DIR, process.env.DRAFT_SECTION_STORAGE, 'mobile-chrome');
  chrome = spawn(process.env.DRAFT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-background-networking', '--no-first-run', '--no-proxy-server',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1',
      '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0], 'Chrome');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let seq = 0;
  const pending = new Map(), errors = [];
  ws.onmessage = event => {
    const m = JSON.parse(event.data), p = pending.get(m.id);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
    if (m.method === 'Network.responseReceived' && m.params.response.url.startsWith(base) && m.params.response.status >= 400)
      errors.push('HTTP ' + m.params.response.status + ' ' + new URL(m.params.response.url).pathname);
    if (m.method === 'Fetch.requestPaused') ws.send(JSON.stringify({ id: ++seq, method: 'Fetch.failRequest',
      params: { requestId: m.params.requestId, errorReason: 'BlockedByClient' } }));
    if (p) { pending.delete(m.id); clearTimeout(p.timer); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq, timer = setTimeout(() => { pending.delete(id); reject(Error('CDP timeout ' + method)); }, 20000);
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
  });
  const ev = async expression => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.text);
    return r.result.value;
  };
  await send('Page.enable'); await send('Network.enable'); await send('Runtime.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });
  await send('Network.setExtraHTTPHeaders', { headers: { 'X-Draft-Test-Token': token } });
  async function viewport(width, height = 850, touch = width <= 820) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 5 });
    await sleep(120);
  }
  async function navigate(route) {
    try { await send('Page.navigate', { url: base + route }); }
    catch (error) { throw Error('Navigation failed for ' + route.replace(/SIM-[A-Z0-9]+/g, '[fixture]') + ': ' + error.message); }
    await until(() => ev('location.pathname===' + JSON.stringify(route.split('#')[0]) + ' && document.readyState==="complete" && !!document.body'), route);
    await sleep(250);
  }
  const click = selector => ev('document.querySelector(' + JSON.stringify(selector) + ').click()');
  async function touch(selector) {
    const point = await ev('(()=>{const b=document.querySelector(' + JSON.stringify(selector) + '); if(!b)return null; b.scrollIntoView({block:"center"});const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;const hit=document.elementFromPoint(x,y);return {x,y,hit:b===hit||b.contains(hit),hitTag:hit?.tagName,hitClass:hit?.className,hitText:hit?.textContent?.trim().slice(0,60),xScroll:document.querySelector(".stage")?.scrollTop};})()');
    assert.ok(point, 'Missing touch target ' + selector);
    assert.ok(point.hit, 'Touch target obscured: ' + selector + ' ' + JSON.stringify(point));
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  async function touchPrototype(selector) {
    const point = await ev(`(()=>{const f=document.querySelector('.uig-prototype-dialog iframe'), d=f?.contentDocument;
      const el=d?.querySelector(${JSON.stringify(selector)}); if(!el)return null;
      el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect(), fr=f.getBoundingClientRect();
      return {x:fr.left+(r.left+r.width/2)*fr.width/f.offsetWidth,y:fr.top+(r.top+r.height/2)*fr.height/f.offsetHeight};})()`);
    assert.ok(point, 'Missing prototype target ' + selector);
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  const prototype = expression => ev(`(()=>{const d=document.querySelector('.uig-prototype-dialog iframe')?.contentDocument;return d && (${expression});})()`);
  const widths = [320, 360, 375, 390, 412, 430, 768, 820, 1024, 1280, 1366, 1440];
  const overflow = [];
  async function sweep(label) {
    for (const width of widths) {
      await viewport(width);
      const result = await ev('(()=>{const d=document.documentElement;return {width:innerWidth,scroll:d.scrollWidth,body:document.body.scrollWidth}})()');
      if (result.scroll > result.width + 1 || result.body > result.width + 1) overflow.push({ page: label, viewport: width, ...result });
    }
  }
  await viewport(390);
  if (process.env.UIG_MOBILE_PAYMENT_ONLY !== '1') {
    for (const route of ['/', '/login', '/register', '/forgot-password']) {
      await navigate(route); await sweep(route);
    }
  }
  await send('Page.navigate', { url: base + '/__draft_test/login' });
  await until(() => ev('location.pathname==="/dashboard" && !!window.UIGDraftSync'), 'synthetic login');
  for (const width of [390, 768, 1366]) {
    await viewport(width);
    const toast = await ev(`(()=>{window.toast('Notifikasi pengujian');const e=document.querySelector('.toast-wrap');
      const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {center:r.left+r.width/2,top:r.top,pointer:s.pointerEvents,viewport:innerWidth};})()`);
    assert.ok(Math.abs(toast.center-toast.viewport/2)<=2 && toast.top<40 && toast.pointer==='none', 'Toast position ' + width);
  }
  console.log('PASS top-center notification on mobile, tablet and desktop');
  if (process.env.UIG_MOBILE_PAYMENT_ONLY !== '1') {
    for (const hash of ['overview', 'projects', 'generator', 'settings']) {
      await ev('location.hash=' + JSON.stringify(hash)); await sleep(350); await sweep('dashboard#' + hash);
    }
    for (const route of ['/subscription', '/subscription/checkout/pro']) {
      await navigate(route); await sweep(route);
    }
  }
  const paymentFixture = JSON.parse(fs.readFileSync(path.join(process.env.DRAFT_TEST_DIR,
    process.env.DRAFT_SECTION_STORAGE, 'payment-fixture.json'), 'utf8'));
  for (const method of ['qris', 'bank']) {
    await navigate('/subscription/payments/' + paymentFixture[method]);
    await sweep('payment simulation ' + method);
    assert.ok(await ev('!!document.querySelector(".payment-instructions")'), 'Payment instructions');
    console.log('PASS payment simulation', method);
  }
  if (process.env.UIG_MOBILE_PAYMENT_ONLY === '1') {
    console.log('Viewport overflow:', JSON.stringify(overflow), 'Browser errors:', JSON.stringify(errors));
    if (overflow.length || errors.length) process.exitCode = 1;
    return;
  }
  await viewport(390); await navigate('/dashboard#projects');
  await until(() => ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).some(b=>b.closest(".workspace-card").textContent.includes("Prototype fixture"))'), 'fixture');
  await ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Prototype fixture")).click()');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("is-final-preview")'), 'preview');
  await sweep('AI preview'); await viewport(390);
  await touch('#previewEdit');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("stage-edit")'), 'editor');
  await sweep('AI editor'); await viewport(390);
  await click('#deviceSeg [data-device=mobile]');
  const zoomBefore = await ev('Number(document.querySelector("#workspaceZoomValue").value)');
  const canvas = await ev('(()=>{const r=document.querySelector(".device-screen").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [
    { x: canvas.x-20, y: canvas.y, id: 1 }, { x: canvas.x+20, y: canvas.y, id: 2 }] });
  await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [
    { x: canvas.x-30, y: canvas.y, id: 1 }, { x: canvas.x+30, y: canvas.y, id: 2 }] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await until(() => ev('Number(document.querySelector("#workspaceZoomValue").value)>' + zoomBefore), 'canvas pinch zoom');
  await click('#workspaceZoomFit');
  await touch('[data-mobile-tool=pages]');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("workspace-pages-open")'), 'pages sheet');
  assert.equal(await ev('document.querySelector("[data-mobile-tool=pages]").getAttribute("aria-expanded")'), 'true');
  await touch('.workspace-sheet-close');
  assert.equal(await ev('document.querySelector(".workspace-sheet-close").hidden'), true);
  await until(() => ev('!document.querySelector("#generatorFlow").classList.contains("workspace-pages-open")'), 'close sheet');
  await touch('[data-mobile-tool=panel]');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("workspace-panel-open")'), 'panel sheet');
  await touch('.workspace-sheet-close');
  await touch('[data-mobile-tool=prototype]');
  await until(() => ev('!!document.querySelector(".uig-prototype-dialog[open], .uig-prototype-dialog")'), 'mobile prototype');
  await sweep('prototype'); await viewport(390);
  await until(() => prototype('!!d.__uigInteractiveAttached && !!d.querySelector("summary")'), 'prototype fixture');
  await touchPrototype('summary');
  await until(() => prototype('d.querySelector("details").open'), 'touch FAQ');
  await touchPrototype('[aria-controls=menu]');
  await until(() => prototype('!d.querySelector("#menu").hidden'), 'touch menu');
  await touchPrototype('[data-bs-toggle=modal]');
  await until(() => prototype('d.querySelector("dialog").open'), 'touch modal');
  await touchPrototype('[data-bs-dismiss=modal]');
  await touchPrototype('[data-prototype-page=Product]');
  await until(() => prototype('d.querySelector("h1")?.textContent==="Product fixture"'), 'touch navigation');
  await touch('[data-proto-back]');
  await until(() => prototype('d.querySelector("h1")?.textContent==="Home fixture"'), 'touch back');
  await touch('[data-proto-close]');
  assert.equal(await ev('document.querySelector("#generatorFlow").classList.contains("stage-edit")'), true);
  await viewport(768, 390); await sleep(200);
  assert.equal(await ev('document.querySelector("[data-mobile-tool=pages]").getClientRects().length > 0'), true);
  await viewport(1440, 900, false);
  assert.equal(await ev('document.querySelector("[data-mobile-tool=pages]").getClientRects().length'), 0);
  await viewport(390);
  await navigate('/dashboard#generator');
  await until(() => ev('!!document.querySelector("[data-generation-mode=template]")'), 'template mode');
  await click('[data-generation-mode=template]');
  await until(() => ev('!!document.querySelector("[data-use-template=kindergarten]")'), 'template gallery');
  await click('[data-use-template=kindergarten]');
  await until(() => ev('!document.querySelector("#briefSection").hidden'), 'template brief');
  await ev('(()=>{const e=document.querySelector("#appNameInput");e.value="Mobile fixture";e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await click('#recommendBtn');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("is-final-preview")'), 'template preview');
  await click('#previewEdit');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("stage-edit") && !!document.querySelector("#mockup h1")'), 'template editor');
  await sweep('Template editor'); await viewport(390);
  await click('#deviceSeg [data-device=mobile]');
  await touch('#mockup h1');
  await until(() => ev('!!document.querySelector("[data-uig-editor-ui=layout] button[aria-label]")'), 'touch selection handle');
  const handle = await ev('(()=>{const b=document.querySelector("[data-uig-editor-ui=layout] button[aria-label^=Pindahkan]"),r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
  const beforeDrag = await ev('document.querySelector("#mockup h1").getAttribute("style")');
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [handle] });
  await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: handle.x+12, y: handle.y+12 }] });
  await until(() => ev('Array.from(document.querySelectorAll("[data-uig-editor-ui=layout] *")).some(e=>e.style.display==="block" && /Posisi lokal|Lokasi tidak valid/.test(e.textContent))'), 'touch drag preview');
  await send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  assert.equal(await ev('document.querySelector("#mockup h1").getAttribute("style")'), beforeDrag);
  await touch('[data-mobile-tool=panel]');
  try {
    await until(() => ev('document.querySelector("#canvasInspector").getBoundingClientRect().height>0'), 'manual inspector sheet', 4000);
  } catch (error) {
    console.error('Inspector diagnostics:', await ev('(()=>{const p=document.querySelector("#canvasInspector"),f=document.querySelector("#generatorFlow"),b=document.querySelector("[data-mobile-tool=panel]");return {flow:f.className,hidden:p.hidden,display:getComputedStyle(p).display,height:p.getBoundingClientRect().height,tool:b.getAttribute("aria-expanded")};})()'));
    throw error;
  }
  await touch('.workspace-sheet-close');
  console.log('PASS touch editor sheets, pinch zoom, prototype return, landscape, desktop and template selection');
  console.log('Viewport overflow:', JSON.stringify(overflow));
  console.log('Browser errors:', JSON.stringify(errors));
  if (overflow.length || errors.length) process.exitCode = 1;
})().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; }).finally(() => {
  ws?.close();
  if (chrome?.pid && process.platform === 'win32') spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
  else chrome?.kill();
});
