// Menguji pembayaran dan langganan.
// Official Midtrans Sandbox simulators only. No real bank channels are used.
const fs = require('node:fs'), path = require('node:path');
const { spawn } = require('node:child_process');
const dir = process.env.DRAFT_TEST_DIR;
if (!dir || process.env.MIDTRANS_LIVE_SANDBOX_TEST !== '1') throw Error('Isolated sandbox required');
const fixtures = JSON.parse(fs.readFileSync(path.join(dir, 'midtrans-bank-live-fixtures.json'), 'utf8'));
const profile = path.join(dir, 'bank-simulator-chrome-' + Date.now());
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn) { for (let i = 0; i < 150; i++) { try { const v = await fn(); if (v) return v; } catch {} await sleep(200); } throw Error('Simulator timed out'); }
let ws;
(async () => {
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0]);
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data), p = pending.get(m.id); if (p) { pending.delete(m.id); clearTimeout(p.timer); m.error ? p.reject(Error('CDP error')) : p.resolve(m.result); } };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id, timer = setTimeout(() => { pending.delete(n); reject(Error('CDP timeout')); }, 30000); pending.set(n, {resolve, reject, timer}); ws.send(JSON.stringify({id:n, method, params})); });
  const ev = async expression => { const r = await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true}); if (r.exceptionDetails) throw Error('Page evaluation failed'); return r.result.value; };
  await send('Page.enable');
  const urls = {bca:'https://simulator.sandbox.midtrans.com/bca/va/index', bni:'https://simulator.sandbox.midtrans.com/bni/va/index', bri:'https://simulator.sandbox.midtrans.com/openapi/va/index?bank=bri'};
  for (const [bank, url] of Object.entries(urls)) {
    const va = fixtures[bank]?.va;
    if (!/^\d{6,32}$/.test(va || '')) { console.log(bank.toUpperCase() + ' SKIPPED: no verified VA'); continue; }
    await send('Page.navigate', {url});
    await until(() => ev('location.hostname === "simulator.sandbox.midtrans.com" && document.readyState === "complete" && !!document.querySelector("input[type=text],input:not([type])")'));
    const filled = await ev(`(() => { const e = document.querySelector('input[type=text],input:not([type])'); if (!e) return false; e.value = ${JSON.stringify(va)}; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); const s = document.querySelector('select[name=bank]'); if (s) { s.value = ${JSON.stringify(bank)}; s.dispatchEvent(new Event('change',{bubbles:true})); } return true; })()`);
    if (!filled) throw Error('VA field unavailable');
    const inquiry = await ev(`(() => {const b = Array.from(document.querySelectorAll('button,input[type=submit]')).find(e => /inquire|inquiry|check|submit/i.test((e.textContent||'')+' '+(e.value||''))); if (!b) return false; b.click(); return true;})()`);
    if (!inquiry) { console.log(bank.toUpperCase()+' inquiry control NOT_FOUND'); continue; }
    const pay = await until(() => ev(`location.hostname === 'simulator.sandbox.midtrans.com' && document.readyState === 'complete' && Array.from(document.querySelectorAll('button,input[type=submit]')).some(e => (e.textContent||'').trim().toLowerCase()==='pay' || (e.value||'').toLowerCase()==='pay')`));
    if (pay) await ev(`(() => {const b=Array.from(document.querySelectorAll('button,input[type=submit]')).find(e => (e.textContent||'').trim().toLowerCase()==='pay' || (e.value||'').toLowerCase()==='pay'); b.click(); return true;})()`);
    await sleep(2500); console.log(bank.toUpperCase() + ' simulator payment submitted');
  }
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => { if (ws) ws.close(); chrome.kill(); });
