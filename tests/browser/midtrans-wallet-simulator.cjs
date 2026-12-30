// Menguji pembayaran dan langganan.
// Operates only on official Midtrans Sandbox simulators using isolated test fixtures.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const dir = path.resolve(process.argv[2] || '.');
if (!/^draft-backend-test-[a-f0-9]{32}$/.test(path.basename(dir)) ||
    path.dirname(dir) !== path.resolve('storage/app/private')) throw Error('Isolated fixture required');
const fixtures = JSON.parse(fs.readFileSync(path.join(dir, 'midtrans-wallet-live-fixtures.json'), 'utf8'));
const profile = path.join(dir, 'wallet-simulator-chrome-' + Date.now());
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'],
  { windowsHide: true, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn) {
  for (let i = 0; i < 150; i++) { try { const v = await fn(); if (v) return v; } catch {} await sleep(200); }
  throw Error('Simulator timed out');
}
let ws;
(async () => {
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0]);
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data), p = pending.get(m.id); if (p) {
    pending.delete(m.id); clearTimeout(p.timer); m.error ? p.reject(Error('Browser error')) : p.resolve(m.result);
  }};
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id, timer = setTimeout(() => { pending.delete(n); reject(Error('Browser timeout')); }, 30000);
    pending.set(n, { resolve, reject, timer }); ws.send(JSON.stringify({ id: n, method, params }));
  });
  const ev = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error('Evaluation failed'); return r.result.value; };
  await send('Page.enable');
  const providers = process.argv[3] ? [process.argv[3]] : ['gopay', 'shopeepay'];
  if (providers.some(p => !['gopay', 'shopeepay'].includes(p))) throw Error('Invalid provider');
  for (const provider of providers) {
    const fixture = fixtures[provider] || {};
    if (provider === 'gopay') {
      const qr = new URL(fixture.qr);
      if (qr.protocol !== 'https:' || qr.hostname !== 'api.sandbox.midtrans.com' ||
          !/^\/v[24]\/gopay\/[A-Za-z0-9-]+\/qr-code$/.test(qr.pathname)) throw Error('Invalid GoPay QR');
      await send('Page.navigate', { url: 'https://simulator.sandbox.midtrans.com/v2/qris/index' });
      await until(() => ev('location.hostname === "simulator.sandbox.midtrans.com" && document.readyState === "complete" && !!document.querySelector("input")'));
      const submitted = await ev(`(() => { const e=document.querySelector('input[type=url],input[type=text],input:not([type])');
        if(!e)return false; e.value=${JSON.stringify(qr.href)}; e.dispatchEvent(new Event('input',{bubbles:true}));
        e.dispatchEvent(new Event('change',{bubbles:true})); const b=e.form?.querySelector('input[type=submit],button[type=submit]'); if(!b)return false; b.click();return true; })()`);
      if (!submitted) throw Error('QR simulator input unavailable');
    } else {
      const link = new URL(fixture.redirect);
      if (link.protocol !== 'https:' || link.hostname !== 'simulator.sandbox.midtrans.com' ||
          !link.pathname.startsWith('/shopeepay/')) throw Error('Invalid ShopeePay simulator link');
      await send('Page.navigate', { url: link.href });
      await until(() => ev('location.hostname === "simulator.sandbox.midtrans.com" && location.pathname === "/shopeepay/payment-pin" && document.readyState === "complete"'));
      const entered = await ev(`(() => { const e=document.querySelector('input[type=password],input[name=pin],input[name=payment_pin]');
        if(!e)return false; e.value='123456'; e.dispatchEvent(new Event('input',{bubbles:true}));
        e.dispatchEvent(new Event('change',{bubbles:true})); return true; })()`);
      if (!entered) throw Error('Sandbox PIN field unavailable');
    }
    try { await until(() => ev(`location.hostname === 'simulator.sandbox.midtrans.com' && document.readyState === 'complete' &&
      Array.from(document.querySelectorAll('button,input[type=submit]')).some(e => /^(pay|paid|simulate payment|success|confirm)$/i.test((e.textContent||'').trim() || e.value || ''))`));
    } catch {
      const info = await ev(`({host:location.hostname, path:location.pathname.replace(/[A-Za-z0-9_-]{20,}/g, ':id'),
        controls:Array.from(document.querySelectorAll('button,input[type=submit],input:not([type])')).map(e =>
          ({type:e.type, label:((e.textContent||'').trim() || e.value || '').replace(/[0-9]/g,'').slice(0,40)})).slice(0,12)})`);
      console.log(provider.toUpperCase() + ' simulator controls ' + JSON.stringify(info));
      throw Error('Simulator confirmation unavailable');
    }
    const paid = await ev(`(() => { const b=Array.from(document.querySelectorAll('button,input[type=submit]'))
      .find(e=>/^(pay|paid|simulate payment|success|confirm)$/i.test((e.textContent||'').trim() || e.value || '')); if(!b)return false; b.click();return true; })()`);
    if (!paid) throw Error('Simulator confirmation unavailable');
    await sleep(3000); console.log(provider.toUpperCase() + ' simulator confirmation submitted');
  }
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => { if (ws) ws.close(); chrome.kill(); });
