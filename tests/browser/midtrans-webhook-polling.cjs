// Menguji pembayaran dan langganan.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const base = process.env.MANAGEMENT_BROWSER_URL, token = process.env.MANAGEMENT_BROWSER_TOKEN;
if (!base || !token || process.env.APP_ENV !== 'testing') throw Error('Isolated test required');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, label) {
  for (let i = 0; i < 180; i++) {
    try { const result = await fn(); if (result) return result; } catch {}
    await sleep(100);
  }
  throw Error('Timeout: ' + label);
}
let chrome, ws;
(async () => {
  const profile = path.join(process.env.DRAFT_TEST_DIR, 'webhook-browser-' + Date.now());
  chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
      '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0; const pending = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data), task = pending.get(message.id);
    if (task) { pending.delete(message.id); clearTimeout(task.timer); message.error ? task.reject(Error(message.error.message)) : task.resolve(message.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id, timer = setTimeout(() => reject(Error(method + ' request ' + n)), 60000);
    pending.set(n, { resolve, reject, timer }); ws.send(JSON.stringify({ id: n, method, params }));
  });
  const ev = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error('Evaluation failed');
    return result.result.value;
  };
  await send('Page.enable'); await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: [
    'window.__checks = [];',
    'const originalFetch = window.fetch.bind(window), originalTimeout = window.setTimeout.bind(window);',
    'window.fetch = (...args) => { window.__checks.push(String(args[0])); return originalFetch(...args); };',
    'window.setTimeout = (fn, ms, ...args) => originalTimeout(fn, ms === 15000 ? 200 : ms, ...args);'
  ].join(' ') });
  await send('Page.navigate', { url: base + '/__management_test/' + token + '/free' });
  await until(() => ev("location.pathname === '/subscription' && !!document.querySelector('.badge-pending')"), 'pending history');
  console.log('PASS browser pending history');
  const detail = await ev("document.querySelector('.badge-pending').closest('tr').querySelector('a').href");
  await send('Page.navigate', { url: detail });
  await until(() => ev("!!document.querySelector('.manage-primary')"), 'detail');
  const payment = await ev("document.querySelector('.manage-primary').href");
  await send('Page.navigate', { url: payment });
  await until(() => ev("!!document.querySelector('[data-payment-status-url]') && !!document.querySelector('.payment-check-status')"), 'payment');
  console.log('PASS browser pending payment');
  await until(() => ev("window.__checks.length >= 2"), 'local polling');
  const checks = await ev("window.__checks");
  assert.ok(checks.every(url => url.includes('/subscription/local-status/bank/')));
  console.log('PASS browser local polling');
  await ev("document.querySelector('[data-cancel-open]').click()");
  assert.ok(await ev("document.querySelector('.payment-dialog').open"));
  const count = await ev("window.__checks.length"); await sleep(550);
  assert.equal(await ev("window.__checks.length"), count);
  await ev("document.querySelector('[data-cancel-dismiss]').click()");
  console.log('PASS browser dialog pauses polling');
  await send('Page.navigate', { url: base + '/__management_test/' + token + '/active' });
  await until(() => ev("location.pathname === '/subscription' && !!document.querySelector('.manage-actions a')"), 'active');
  const successDetail = await ev("document.querySelector('.manage-actions a').href");
  await send('Page.navigate', { url: successDetail });
  await until(() => ev("!!document.querySelector('.manage-facts dd')"), 'success detail');
  const ref = await ev("document.querySelector('.manage-facts dd').textContent.trim()");
  await send('Page.navigate', { url: base + '/subscription/midtrans-wallet/' + ref });
  await until(() => ev("!!document.querySelector('.payment-success')"), 'success payment');
  await sleep(550);
  assert.equal(await ev("window.__checks.length"), 0);
  console.log('PASS browser local polling, manual control, dialog pause, terminal page');
})().catch(error => { console.error(error.message); process.exitCode = 1; })
  .finally(() => { if (ws) ws.close(); if (chrome) chrome.kill(); });
