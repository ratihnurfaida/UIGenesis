// Menguji pembayaran dan langganan.
// Real Laravel checkout UI, guarded synthetic account, no payment or AI requests.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const base=process.env.DRAFT_BROWSER_URL, token=process.env.DRAFT_BROWSER_TOKEN, user=process.env.DRAFT_BROWSER_USER;
if(!base||!token||!/^USR-BROWSER-[a-f0-9]{12}$/.test(user||'')||!process.env.DRAFT_TEST_DIR) throw Error('Isolated environment required');
const out=path.resolve('docs/subscription-system/checkout-ui'), shots=path.join(out, 'screenshots');
fs.mkdirSync(shots, {recursive:true});
const sleep=n=>new Promise(r=>setTimeout(r, n));
async function until(fn, label){for(let i=0;i<250;i++){try{const v=await fn();if(v)return v;}catch{}await sleep(100);}throw Error('Timeout: '+label);}
let chrome, ws;const results=[];
(async()=>{
  const anonymous=await fetch(base+'/subscription/checkout/pro', {headers:{'X-Draft-Test-Token':token, Accept:'text/html'}, redirect:'manual'});
  assert.equal(anonymous.status, 302);
  assert.ok(anonymous.headers.get('location')?.includes('/login'));
  results.push({scenario:'Checkout tanpa sesi ditolak', status:'PASS'});
  const profile=path.join(process.env.DRAFT_TEST_DIR, 'checkout-browser-'+Date.now());
  chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map(), requests=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.method==='Network.requestWillBeSent')requests.push({url:m.params.request.url, method:m.params.request.method});
    const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id, timer=setTimeout(()=>{pending.delete(n);reject(Error(method));}, 30000);pending.set(n, {resolve, reject, timer});ws.send(JSON.stringify({id:n, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const click=s=>ev('document.querySelector('+JSON.stringify(s)+').click()');
  const size=(width, height=900)=>send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:1, mobile:false});
  const shot=async name=>{await sleep(250);const r=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(shots, name+'.png'), Buffer.from(r.data, 'base64'));};
  const fill=(selector, value)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('blur'));})()`);
  await send('Page.enable');await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Network.setExtraHTTPHeaders', {headers:{'X-Draft-Test-Token':token}});
  await size(1280);await send('Page.navigate', {url:base+'/__draft_test/login'});
  await until(()=>ev('document.readyState==="complete" && !!document.querySelector("#subscriptionPlansBtn")'), 'dashboard');
  await click('[data-view="settings"]');
  await until(()=>ev('document.querySelector("#view-settings").classList.contains("active")'), 'settings');
  await click('#subscriptionPlansBtn');
  assert.ok(await ev('document.querySelector("#upgradeModal").classList.contains("open") && document.querySelector("[data-buy-plan=Studio]").disabled'));
  await click('[data-subscription-checkout]');
  await until(()=>ev('location.pathname==="/subscription/checkout/pro" && document.readyState==="complete" && !!document.querySelector("#checkoutForm")'), 'checkout');
  const checkoutStart=requests.length;
  assert.ok(await ev(`document.querySelector('#billingName').value===${JSON.stringify(user)} && document.querySelector('#billingEmail').value===${JSON.stringify(user+'@example.invalid')}`));
  results.push({scenario:'Pilih Pro dan pengisian akun otomatis, Studio nonaktif', status:'PASS'});
  for(const width of [320, 375, 390, 768, 1024, 1280, 1440]){
    await size(width);await sleep(150);
    const m=await ev(`(()=>{const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,width:b.width}};
      return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,fields:r(document.querySelector('.checkout-fields')),summary:r(document.querySelector('.checkout-summary'))};})()`);
    assert.ok(m.scroll<=width+1 && m.fields.x>=0 && m.summary.right<=width+1);
    if(width<=850)assert.ok(m.summary.y>m.fields.y);else assert.ok(Math.abs(m.summary.y-m.fields.y)<2);
    results.push({width, status:'PASS', ...m});
    if(width===390||width===1280)await shot('checkout-'+width);
  }
  const disabled=()=>ev('document.querySelector(".checkout-submit").disabled');
  assert.equal(await disabled(), true);
  await fill('#billingName', ' ');await fill('#billingEmail', 'not-an-email');
  assert.ok(await ev('!document.querySelector("#nameError").hidden && !document.querySelector("#emailError").hidden'));
  await click('[value=qris]');assert.equal(await disabled(), true);
  await fill('#billingName', 'Nama Pengujian');await fill('#billingEmail', 'uji@example.invalid');
  assert.equal(await disabled(), false);
  for(const [value, label] of [['qris', 'QRIS'], ['bank', 'Transfer bank / virtual account'], ['wallet', 'Dompet digital']]){
    await click('[value='+value+']');
    assert.equal(await ev('document.querySelector("#selectedMethod").textContent'), label);
    assert.equal(await ev('document.querySelectorAll("[name=payment_method]:checked").length'), 1);
  }
  await click('.checkout-submit');
  assert.ok(await ev('!document.querySelector("#checkoutResult").hidden && document.querySelector("#resultName").textContent==="Nama Pengujian" && document.querySelector("#resultEmail").textContent==="uji@example.invalid" && document.querySelector("#resultMethod").textContent==="Dompet digital"'));
  await shot('ringkasan-pilihan');
  assert.equal(requests.slice(checkoutStart).filter(r=>r.method!=='GET'&&r.method!=='HEAD').length, 0);
  results.push({scenario:'Validasi, tiga metode, ringkasan dan tanpa permintaan transaksi', status:'PASS'});
  await click('.checkout-back');
  await until(()=>ev('location.pathname==="/dashboard" && document.querySelector("#upgradeModal")?.classList.contains("open")'), 'kembali ke paket');
  results.push({scenario:'Kembali membuka pilihan paket', status:'PASS'});
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2)+'\n');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{ws?.close();chrome?.kill();});
