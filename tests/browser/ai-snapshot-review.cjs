// Menguji pengeditan dan pratinjau desain.
// Review an offline design copy through the real editor and isolated test account.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL;
const token = process.env.DRAFT_BROWSER_TOKEN;
const snapshot = process.env.UIG_EDITOR_REVIEW_SNAPSHOT;
if (!process.env.DRAFT_TEST_DIR || !token || !snapshot ||
    process.env.SECTION_TEST_SIMULATION !== '1' || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base || ''))
  throw Error('An isolated review environment is required.');
const output = path.dirname(fs.realpathSync(snapshot));
if (!/^uig-editor-review-[a-f0-9]{32}$/.test(path.basename(output)) ||
    !output.startsWith(fs.realpathSync(require('node:os').tmpdir()) + path.sep))
  throw Error('Review output must be in the temporary review directory.');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, label, timeout = 20000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try { const value = await fn(); if (value) return value; } catch (e) { last = e; }
    await sleep(100);
  }
  throw Error('Timeout: ' + label + (last ? ' (' + last.message.slice(0, 100) + ')' : ''));
}
let chrome, ws;
(async () => {
  const profile = path.join(process.env.DRAFT_TEST_DIR, process.env.DRAFT_SECTION_STORAGE, 'snapshot-chrome');
  chrome = spawn(process.env.DRAFT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1',
      '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'],
    { windowsHide: true, stdio: 'ignore' });
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(), 'Chrome');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data), item = pending.get(message.id);
    if (message.method === 'Fetch.requestPaused') {
      const source = fs.readFileSync(path.resolve(__dirname, '../../public/assets/js/mockups.js'), 'utf8');
      const start = source.indexOf('      /* Generated styles sometimes float legends');
      const end = source.indexOf('      :is(.ug-grid-3,.product-grid', start);
      if (start < 0 || end < 0) throw Error('Previous layout rules not found.');
      const before = (source.slice(0, start) + source.slice(end))
        .replace(/^\s*\[class\*="catalog" i\]:has\(> aside\)\{grid-template-columns:minmax\(0,1fr\)!important\}\s*$/m, '');
      send('Fetch.fulfillRequest', { requestId: message.params.requestId, responseCode: 200,
        responseHeaders: [{ name: 'Content-Type', value: 'text/javascript; charset=utf-8' }],
        body: Buffer.from(before).toString('base64') }).catch(() => {});
      return;
    }
    if (!item) return;
    pending.delete(message.id); clearTimeout(item.timer);
    message.error ? item.reject(Error(message.error.message)) : item.resolve(message.result);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq, timer = setTimeout(() => { pending.delete(id); reject(Error('CDP timeout')); }, 30000);
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
  });
  const ev = async expression => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const click = selector => ev('document.querySelector(' + JSON.stringify(selector) + ').click()');
  const frame = expression => ev(`(()=>{const d=document.querySelector('#mockup iframe[data-ai-code-page]')?.contentDocument;return d && (${expression});})()`);
  const shot = async name => {
    await sleep(250);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(data, 'base64'));
  };
  const viewport = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride',
    { width, height, deviceScaleFactor: 1, mobile });
  await send('Page.enable'); await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Network.setExtraHTTPHeaders', { headers: { 'X-Draft-Test-Token': token } });
  await viewport(1440, 900);
  await send('Page.navigate', { url: base + '/__draft_test/login' });
  await until(() => ev('!!window.UIGDraftSync'), 'login');
  await send('Page.navigate', { url: base + '/dashboard#projects' });
  await until(() => ev('document.querySelector("#projGrid")?.textContent.includes("Section fixture")'), 'fixture');
  await ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Section fixture")).click()');
  await until(() => frame('!!d.querySelector("[data-generated-page]")'), 'snapshot preview');
  await click('#previewEdit');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("stage-edit") && !document.querySelector("#aiElementPanel").hidden'), 'AI workspace');
  await until(() => frame('!!d.querySelector("[data-generated-page] [data-uig-editor-id]")'), 'target identities');
  for (const name of ['Home', 'Product', 'Detail']) {
    const info = await frame(`(()=>{const s=[...d.querySelectorAll('[data-generated-page]')].find(e=>e.dataset.generatedPage===${JSON.stringify(name)});return s&&{elements:s.querySelectorAll('*').length};})()`);
    assert.ok(info?.elements > 0, name + ' exists');
    await frame(`(()=>{const s=[...d.querySelectorAll('[data-generated-page]')].find(e=>e.dataset.generatedPage===${JSON.stringify(name)});s.scrollIntoView({block:'start',behavior:'instant'});return true;})()`);
    await ev('document.querySelector("#mockup iframe[data-ai-code-page]").scrollIntoView({block:"center",behavior:"instant"})');
    const target = await frame(`(()=>{const s=[...d.querySelectorAll('[data-generated-page]')].find(e=>e.dataset.generatedPage===${JSON.stringify(name)});const e=s.querySelector('h1,h2,h3')||s.querySelector('p,button');if(!e)return false;e.dispatchEvent(new d.defaultView.MouseEvent('click',{bubbles:true,cancelable:true}));return !!e.dataset.uigTargetKind;})()`);
    assert.ok(target, name + ' selected');
    await shot('desktop-' + name.toLowerCase());
    console.log('PASS snapshot page selection:', name);
  }
  await ev('(()=>{const p=document.querySelector("#aiElementPrompt");p.value="Ringkas teks yang dipilih";p.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await click('#aiElementGenerate');
  await until(() => ev('!document.querySelector("#aiElementReview").hidden'), 'mock preview');
  await click('#aiElementCancel');
  assert.ok(await ev('document.querySelector("#aiElementReview").hidden'));
  console.log('PASS snapshot mock preview and cancel');
  await viewport(390, 844, true);
  await sleep(500);
  await click('[data-device=mobile]');
  await until(() => frame('d.defaultView.innerWidth <= 420'), 'mobile canvas width');
  const mobileLayout = await frame(`(()=>{const w=d.defaultView, s=d.querySelector('[data-generated-page="Product"]');return {
    width:w.innerWidth, documentWidth:d.documentElement.scrollWidth,
    cards:[...s.querySelectorAll('article')].every(c=>{const r=c.getBoundingClientRect();return [...c.querySelectorAll('a,button,h4')].every(e=>{const b=e.getBoundingClientRect();return b.left>=r.left-2&&b.right<=r.right+2;});})
  };})()`);
  assert.ok(mobileLayout.documentWidth <= mobileLayout.width + 2, 'mobile document overflow');
  assert.ok(mobileLayout.cards, 'mobile card contents overflow');
  await frame(`d.querySelector('[data-generated-page="Product"]').scrollIntoView({block:'start',behavior:'instant'})`);
  await shot('mobile-product');
  await click('[data-mobile-tool=panel]');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("workspace-panel-open")'), 'mobile panel');
  await shot('mobile-ai-panel');
  await ev('document.querySelector(".workspace-sheet-close").click()');
  await until(() => ev('!document.querySelector("#generatorFlow").classList.contains("workspace-panel-open")'), 'mobile close');
  await shot('mobile-canvas');
  console.log('PASS mobile AI sheet open and close');
  // Reconstruct only the layout rules before this review's last fix in Chrome.
  // The actual application files and the isolated snapshot remain unchanged.
  await viewport(1440, 900);
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*assets/js/mockups.js*' }] });
  await send('Page.navigate', { url: base + '/dashboard?review-before=1#projects' });
  await until(() => ev('document.querySelector("#projGrid")?.textContent.includes("Section fixture")'), 'before fixture');
  await ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Section fixture")).click()');
  await until(() => frame('!!d.querySelector("[data-generated-page]")'), 'before preview');
  await click('#previewEdit');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("stage-edit")'), 'before editor');
  await click('[data-device=desktop]');
  await until(() => frame('d.defaultView.innerWidth > 800'), 'before desktop canvas');
  await frame(`d.querySelector('[data-generated-page="Product"]').scrollIntoView({block:'start',behavior:'instant'})`);
  await ev('document.querySelector("#mockup iframe[data-ai-code-page]").scrollIntoView({block:"center",behavior:"instant"})');
  await shot('desktop-product-before-filter-fix');
  console.log('PASS screenshot before last layout fix');
})().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => {
  ws?.close();
  if (chrome?.pid && process.platform === 'win32')
    spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
  else chrome?.kill();
});
