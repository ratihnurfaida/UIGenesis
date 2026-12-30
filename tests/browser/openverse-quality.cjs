// Menguji penggunaan gambar desain.
// Offline visual fixture. All outputs stay in the caller's disposable directory.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const scratch = process.env.OPENVERSE_QUALITY_SCRATCH;
if (!scratch || !/^uig-ov-(?:quality|auth)-[a-f0-9]{32}$/.test(path.basename(scratch))) throw Error('Disposable directory required.');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, label) {
  for (let i = 0; i < 150; i++) {
    try { const v = await fn(); if (v) return v; } catch {}
    await sleep(100);
  }
  throw Error('Timeout: ' + label);
}
let chrome, ws;
(async () => {
  const profile = path.join(scratch, 'chrome-' + process.pid + '-' + Date.now());
  chrome = spawn(process.env.DRAFT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking',
      '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(), 'Chrome');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let sequence = 0; const pending = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data), item = pending.get(message.id);
    if (item) { pending.delete(message.id); clearTimeout(item.timer); message.error ? item.reject(Error(message.error.message)) : item.resolve(message.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence, timer = setTimeout(() => { pending.delete(id); reject(Error('CDP timeout')); }, 30000);
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
  });
  const ev = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  await send('Page.enable'); await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
  for (const [label, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const navigation = await send('Page.navigate', { url: pathToFileURL(path.join(scratch, 'public/index.html')).href });
    if (navigation.errorText) throw Error('Navigation: ' + navigation.errorText);
    let last;
    const result = await until(async () => {
      const r = await ev('(()=>({ready:document.readyState, cards:document.querySelectorAll("article").length, images:[...document.images].map(i=>({ok:i.complete&&i.naturalWidth>0,src:i.getAttribute("src")})), width:document.documentElement.scrollWidth, viewport:innerWidth, height:document.documentElement.scrollHeight}))()');
      last = r;
      return r?.ready === 'complete' && r.cards === 8 && r.images.every(i => i.ok) ? r : null;
    }, label).catch(e => { throw Error(e.message + ': ' + JSON.stringify(last)); });
    assert.equal(result.images.length, 7);
    assert.ok(result.width <= result.viewport, 'Horizontal overflow');
    const image = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height: result.height, scale: 1 } });
    fs.writeFileSync(path.join(scratch, label + '.png'), Buffer.from(image.data, 'base64'));
    console.log(JSON.stringify({ viewport: label, width, height, cards: result.cards, loadedImages: result.images.length, overflow: false }));
  }
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => {
  if (ws) ws.close();
  if (chrome) chrome.kill();
});
