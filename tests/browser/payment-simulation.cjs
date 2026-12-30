// Menguji pembayaran dan langganan.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {spawn, execFileSync} = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL, token = process.env.DRAFT_BROWSER_TOKEN;
if (!base || !token || !process.env.DRAFT_TEST_DIR || process.env.APP_ENV !== 'testing') throw Error('Isolated test environment required.');
const out = path.resolve('docs/subscription-system/payment-ui-refinement/regression/payment'), shots = path.join(out, 'screenshots');
fs.mkdirSync(shots, {recursive:true});
const results = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, label) {
  for (let i=0;i<200;i++) { try { const value=await fn(); if(value) return value; } catch {} await sleep(100); }
  throw Error('Timeout: '+label);
}
function database(...args) {
  const output=execFileSync('php', ['-d', 'display_errors=0', '-d', 'error_reporting=0', 'tests/payment-simulation.php', ...args], {encoding:'utf8'});
  return args[0]==='inspect' ? JSON.parse(output) : output;
}
let chrome, ws, send, ev;
async function check(name, fn) {
  try { await fn(); results.push({scenario:name, status:'PASS'}); }
  catch(error) { results.push({scenario:name, status:'FAIL', detail:error.message}); throw error; }
}
(async()=>{
  const initial=database('inspect');
  const anonymous=await fetch(base+'/subscription/payments/SIM-'+'0'.repeat(26), {headers:{'X-Draft-Test-Token':token, Accept:'text/html'}, redirect:'manual'});
  assert.equal(anonymous.status, 302);
  results.push({scenario:'Akses tanpa sesi ditolak', status:'PASS'});
  const profile=path.join(process.env.DRAFT_TEST_DIR, 'payment-browser-'+Date.now());
  chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0; const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id); if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id, timer=setTimeout(()=>{pending.delete(n);reject(Error(method));}, 30000);pending.set(n, {resolve, reject, timer});ws.send(JSON.stringify({id:n, method, params}));});
  ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const nav=async url=>{await send('Page.navigate', {url:base+url}); await until(()=>ev('document.readyState === "complete" && location.origin === '+JSON.stringify(base)), 'navigation');};
  const size=(width, height)=>send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:1, mobile:false});
  const shot=async name=>{await sleep(300);const image=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(shots, name+'.png'), Buffer.from(image.data, 'base64'));};
  await send('Page.enable');await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Network.setExtraHTTPHeaders', {headers:{'X-Draft-Test-Token':token}});
  await size(1280, 900);
  await nav('/__draft_test/login');
  await nav('/subscription/checkout/pro');
  await until(()=>ev('!!document.querySelector("#checkoutForm")'), 'checkout');
  await check('Validasi checkout di browser', async()=>{
    assert.equal(await ev('document.querySelector(".checkout-submit").disabled'), true);
    await ev('document.querySelector("[value=bank]").click()');
    assert.equal(await ev('document.querySelector(".checkout-submit").disabled'), true);
    const invalid=await ev(`(async()=>{const f=document.querySelector('#checkoutForm');const data=new FormData(f);data.set('billing_email','bad');data.set('payment_method','bank');data.delete('provider');const r=await fetch(f.action,{method:'POST',headers:{Accept:'application/json'},body:data});return {status:r.status,errors:Object.keys((await r.json()).errors||{})};})()`);
    assert.equal(invalid.status, 422);assert.ok(invalid.errors.includes('billing_email'));assert.ok(invalid.errors.includes('provider'));
  });
  const references={};
  // Membuat data baru setelah validasi.
  async function create(method, provider) {
    await nav('/subscription/checkout/pro');await until(()=>ev('!!document.querySelector("#checkoutForm")'), 'checkout form');
    await ev(`(()=>{const n=document.querySelector('#billingName'),e=document.querySelector('#billingEmail');n.value='Pengguna Simulasi';n.dispatchEvent(new Event('input'));e.value='uji@example.invalid';e.dispatchEvent(new Event('input'));document.querySelector('[value=${method}]').click();})()`);
    if(provider) await ev(`(()=>{const s=document.querySelector('#provider-${method}');s.value='${provider}';s.dispatchEvent(new Event('change'));})()`);
    assert.equal(await ev('document.querySelector(".checkout-submit").disabled'), false);
    // Submit the identical payload twice, including an untrusted price.
    const redirects=await ev(`(async()=>{const f=document.querySelector('#checkoutForm'), d=new FormData(f);d.set('amount','1');return await Promise.all([1,2].map(async()=>{const r=await fetch(f.action,{method:'POST',body:d});return {url:r.url,status:r.status};}));})()`);
    assert.equal(redirects[0].status, 200);assert.equal(redirects[0].url, redirects[1].url);
    const ref=redirects[0].url.split('/').pop();assert.match(ref, /^SIM-[A-Z0-9]{26}$/);
    references[method]=ref;
    await nav('/subscription/payments/'+ref);
    await until(()=>ev('!!document.querySelector(".payment-instructions")'), 'payment');
    assert.equal(await ev('document.querySelector(".payment-status").textContent.trim()'), 'Menunggu pembayaran');
    await shot(method+'-desktop');
    const order=database('inspect').orders.find(o=>o.reference===ref);
    assert.equal(order.amount, 49000);assert.equal(order.duration_days, 30);
    await send('Page.reload');await until(()=>ev('!!document.querySelector(".payment-instructions")'), 'refresh');
    assert.equal(database('inspect').orders.filter(o=>o.reference===ref).length, 1);
    await size(390, 844);await shot(method+'-mobile');
    assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'), true);
    await size(768, 900);assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'), true);
    await size(1280, 900);
    await ev('document.querySelector(".checkout-back").click()');
    await until(()=>ev('!!document.querySelector("#checkoutForm") && location.pathname.includes("checkout")'), 'back');
    assert.equal(await ev('document.querySelector("#billingName").value'), 'Pengguna Simulasi');
    assert.equal(await ev('document.querySelector("[name=payment_method]:checked").value'), method);
    if(provider) assert.equal(await ev(`document.querySelector('#provider-${method}').value`), provider);
    const resumed=await ev(`(async()=>{const f=document.querySelector('#checkoutForm');const r=await fetch(f.action,{method:'POST',headers:{Accept:'application/json'},body:new FormData(f)});return {url:r.url,status:r.status,errors:r.ok?null:await r.json()};})()`);
    assert.equal(resumed.status, 200, JSON.stringify(resumed.errors));
    assert.equal(resumed.url.split('/').pop(), ref);
    return ref;
  }
  await check('QRIS, tampilan, duplikasi, refresh dan kembali', ()=>create('qris'));
  await check('Transfer bank, tampilan, duplikasi, refresh dan kembali', ()=>create('bank', 'bca'));
  await check('Dompet digital, tampilan, duplikasi, refresh dan kembali', ()=>create('wallet', 'gopay'));
  await check('Pesanan lintas akun ditolak', async()=>{
    const ref=JSON.parse(fs.readFileSync(path.join(process.env.DRAFT_TEST_DIR, 'payment-fixture.json'))).foreign;
    const r=await fetch(base+'/subscription/payments/'+ref, {headers:{'X-Draft-Test-Token':token, Accept:'text/html'}, redirect:'manual'});
    // Browser cookies are not shared with fetch. Check authenticated access in Chrome.
    assert.equal(r.status, 302);
    const denied=await ev(`(async()=>{const r=await fetch('/subscription/payments/${ref}');return r.status;})()`);
    assert.equal(denied, 404);
    const cancelDenied=await ev(`(async()=>{const csrf=document.querySelector('[name=_token]').value;const r=await fetch('/subscription/payments/${ref}/cancel',{method:'POST',headers:{'X-CSRF-TOKEN':csrf}});return r.status;})()`);
    assert.equal(cancelDenied, 404);
  });
  await check('Status gagal melalui simulasi server', async()=>{
    database('resolve', references.bank, 'failed');await nav('/subscription/payments/'+references.bank);
    await until(()=>ev('document.querySelector(".payment-status")?.textContent.includes("gagal")'), 'failed');
  });
  await check('Pembatalan oleh pemilik', async()=>{
    await nav('/subscription/payments/'+references.wallet);
    await until(()=>ev('!!document.querySelector(".payment-cancel")'), 'cancel button');
    await ev('document.querySelector("[data-cancel-open]").click(); document.querySelector(".payment-dialog [type=submit]").click()');
    await until(()=>ev('document.querySelector(".payment-status")?.textContent.includes("dibatalkan")'), 'cancelled');
  });
  await check('Status kedaluwarsa melalui waktu server', async()=>{
    await nav('/subscription/checkout/pro');await until(()=>ev('!!document.querySelector("#checkoutForm")'), 'checkout');
    await ev('document.querySelector("[value=qris]").click();document.querySelector(".checkout-submit").click()');
    await until(()=>ev('!!document.querySelector(".payment-instructions")'), 'new payment');
    const ref=await ev('location.pathname.split("/").pop()');database('expire', ref);
    await send('Page.reload');
    await until(()=>ev('document.querySelector(".payment-status")?.textContent.includes("kedaluwarsa")'), 'expired');
  });
  await check('Status berhasil melalui simulasi server', async()=>{
    database('resolve', references.qris, 'success');await nav('/subscription/payments/'+references.qris);
    await until(()=>ev('!!document.querySelector(".payment-success")'), 'success');
  });
  await check('Akun tetap dan satu langganan simulasi tercatat', async()=>{
    const final=database('inspect');assert.equal(final.account, initial.account);assert.equal(final.subscriptions.length, 1);
    assert.equal(final.subscriptions[0].simulated_payment_reference, references.qris);
    assert.equal(final.orders.length, 4);
  });
})().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(()=>{
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2)+'\n');
  if(ws)ws.close();if(chrome)chrome.kill();
});
