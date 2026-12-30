// Menguji pembayaran dan langganan.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL, token = process.env.DRAFT_BROWSER_TOKEN;
if (!base || !token || process.env.APP_ENV !== 'testing' || !process.env.DRAFT_TEST_DIR) throw Error('Isolated test required.');
const fixture = JSON.parse(fs.readFileSync(path.join(process.env.DRAFT_TEST_DIR, 'subscription-fixture.json')));
const out = path.resolve('docs/subscription-system/payment-ui-refinement/regression/screenshots');
fs.mkdirSync(out, {recursive:true});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, label) {
  for (let i=0;i<200;i++) { try { const v=await fn(); if(v) return v; } catch {} await sleep(100); }
  throw Error('Timeout: '+label);
}
let chrome, ws;
const results=[];
(async()=>{
  const profile=path.join(process.env.DRAFT_TEST_DIR, 'subscription-browser-'+Date.now());
  chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id, timer=setTimeout(()=>{pending.delete(n);reject(Error(method));}, 30000);pending.set(n, {resolve, reject, timer});ws.send(JSON.stringify({id:n, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const nav=async url=>send('Page.navigate', {url:base+url});
  const size=(width, height)=>send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:1, mobile:false});
  const shot=async name=>{await sleep(250);const r=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(out, name+'.png'), Buffer.from(r.data, 'base64'));};
  await send('Page.enable');await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Network.setExtraHTTPHeaders', {headers:{'X-Draft-Test-Token':token}});
  await size(1280, 900);
  await nav('/__draft_test/login');
  await until(()=>ev('location.pathname === "/dashboard" && document.readyState === "complete"'), 'login');
  await nav('/subscription/payments/'+fixture.reference);
  await until(()=>ev('!!document.querySelector(".payment-success")'), 'success');
  assert.ok(await ev('document.body.textContent.includes("Paket Pro simulasi telah aktif")'));
  assert.ok(await ev('document.body.textContent.includes("Tanggal berakhir")'));
  assert.equal(await ev('document.querySelectorAll(".simulation-qr, .simulation-code").length'), 0);
  assert.equal(await ev('Array.from(document.querySelectorAll("a")).some(a=>a.textContent.includes("Mulai checkout baru"))'), false);
  await shot('success-desktop');
  results.push('PASS: halaman sukses dan masa aktif');
  assert.equal(await ev('!!document.querySelector(".payment-check-status")'), false);
  assert.equal(await ev(`(async()=>{const r=await fetch(location.pathname+'/status',{headers:{Accept:'application/json'}});return (await r.json()).status;})()`), 'success');
  const denied=await ev(`(async()=>{const r=await fetch('/subscription/payments/${fixture.foreign}/status',{headers:{Accept:'application/json'}});return r.status;})()`);
  assert.equal(denied, 404);
  results.push('PASS: pemeriksaan status dan penolakan lintas akun');
  await send('Page.reload');
  await until(()=>ev('!!document.querySelector(".payment-success")'), 'reload');
  await size(390, 844);await shot('success-mobile');
  assert.ok(await ev('document.documentElement.scrollWidth <= innerWidth'));
  await size(1280, 900);
  await ev('Array.from(document.querySelectorAll("a")).find(a=>a.textContent.includes("Kembali ke Dashboard")).click()');
  await until(()=>ev('location.pathname === "/dashboard" && !!document.querySelector(".subscription-active")'), 'dashboard');
  await shot('dashboard-desktop');
  assert.ok(await ev('document.querySelector(".subscription-sidebar")?.textContent.includes("Berakhir")'));
  assert.ok(await ev('!!document.querySelector(".subscription-sidebar progress")'));
  await nav('/subscription/checkout/pro');
  await until(()=>ev('!!document.querySelector(".payment-success")'), 'active checkout redirect');
  results.push('PASS: detail pembayaran disembunyikan dan checkout aktif diarahkan ke status');
  await nav('/__draft_test/login');
  await until(()=>ev('location.pathname === "/dashboard" && !!document.querySelector(".subscription-active")'), 'login again');
  results.push('PASS: refresh, login ulang, dashboard, dan tampilan mobile');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{
  fs.writeFileSync(path.resolve(out, '../browser-results.json'), JSON.stringify(results, null, 2)+'\n');
  if(ws)ws.close();if(chrome)chrome.kill();
});
