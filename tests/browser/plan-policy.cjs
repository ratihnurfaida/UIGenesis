// Menguji tampilan dan akses pengguna.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL, token = process.env.DRAFT_BROWSER_TOKEN;
if (process.env.PLAN_BROWSER_TEST !== '1' || !base?.startsWith('http://127.0.0.1:') || !token) throw Error('Isolated browser required.');
const sleep = n => new Promise(r => setTimeout(r, n));
async function until(fn, label) {
  for (let i = 0; i < 200; i++) { try { const v = await fn(); if (v) return v; } catch {} await sleep(100); }
  throw Error('Timeout: ' + label);
}
let chrome, ws;
(async () => {
  const profile = process.env.DRAFT_BROWSER_PROFILE;
  chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-sandbox', '--disable-gpu',
    '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pending = new Map(), aiRequests = [];
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.method === 'Network.requestWillBeSent' && new URL(m.params.request.url).pathname.startsWith('/ai/')) aiRequests.push(m.params.request.url);
    const p = pending.get(m.id); if (p) { pending.delete(m.id); clearTimeout(p.timer); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq, timer = setTimeout(() => { pending.delete(id); reject(Error(method)); }, 30000);
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
  });
  const ev = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.text); return r.result.value; };
  await send('Page.enable'); await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Network.setExtraHTTPHeaders', { headers: { 'X-Draft-Test-Token': token } });
  for (const plan of ['free', 'pro']) {
    await send('Page.navigate', { url: base + '/__draft_test/login' + (plan === 'pro' ? '?account=pro' : '') });
    await until(() => ev(`document.readyState === 'complete' && document.querySelector('#mockupQuota')?.dataset.plan === '${plan}'`), plan + ' dashboard');
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      const state = await ev(`(() => { const b = [...document.querySelectorAll('#exportFrameworkOptions [data-framework]')];
        document.querySelector('#exportModal').classList.add('open');
        return { locked: b.filter(x => x.dataset.locked === 'true').map(x => x.dataset.framework),
          hint: document.querySelector('#pagePolicyHint').textContent, sidebar: document.querySelector('#sidebarQuotaText').textContent,
          width: document.documentElement.scrollWidth }; })()`);
      assert.deepEqual(state.locked, plan === 'free' ? ['react', 'next'] : []);
      assert.ok(state.hint.includes(plan === 'free' ? '3 halaman' : '5 halaman'));
      assert.ok(state.sidebar.includes(plan === 'free' ? '5/5' : '15/15'));
      assert.ok(state.width <= width + 1, 'horizontal overflow');
      if (plan === 'free') {
        await ev(`document.querySelector('[data-framework="react"]').click()`);
        assert.ok(await ev(`document.querySelector('#exportProModal').classList.contains('open')`));
        assert.ok(await ev(`document.querySelector('#exportProTitle').textContent === 'Ekspor dengan framework favoritmu'`));
        await ev(`document.querySelector('#exportProModal .plan-dialog-actions [data-close]').click()`);
        assert.ok(await ev(`document.querySelector('#exportModal').classList.contains('open')`));
      }
      await ev(`document.querySelector('#exportModal [data-close]').click()`);
      console.log(`PASS browser ${plan} ${width}x${height}: quota, page hint, export permissions/dialog`);
    }
    await ev(`document.querySelector('[data-generation-mode="ai"]').click();
      const category = document.querySelector('#appCategory'); category.value = 'commerce'; category.dispatchEvent(new Event('change', {bubbles:true}));`);
    const selected = await ev(`(() => { const total = document.querySelectorAll('#pageOptions input[type=checkbox]').length;
      for (let i = 0; i < ${plan === 'free' ? 4 : 6}; i++) document.querySelectorAll('#pageOptions input[type=checkbox]')[i]?.click();
      return { count: document.querySelectorAll('#pageOptions input:checked').length, total,
        hint: document.querySelector('#customPageMessage').textContent }; })()`);
    assert.ok(selected.total >= (plan === 'free' ? 4 : 6), 'Not enough fixture options');
    assert.equal(selected.count, plan === 'free' ? 3 : 5);
    assert.ok(selected.hint.includes(plan === 'free' ? '3 halaman' : '5 halaman'));
    console.log(`PASS browser ${plan}: page selection limit`);
  }
  assert.equal(aiRequests.length, 0, 'Unexpected AI request');
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => { if (ws) ws.close(); if (chrome) chrome.kill(); });
