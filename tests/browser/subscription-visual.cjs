// Menguji pembayaran dan langganan.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL, token = process.env.DRAFT_BROWSER_TOKEN;
if (!base || !token || process.env.APP_ENV !== 'testing' || process.env.SUBSCRIPTION_UI_TEST !== '1') throw Error('Isolated test required.');
const fixture = JSON.parse(fs.readFileSync(path.join(process.env.DRAFT_TEST_DIR, 'subscription-visual-fixture.json')));
const phase = process.env.SUBSCRIPTION_UI_PHASE;
const out = path.resolve('docs/subscription-system/payment-ui-refinement/screenshots');
fs.mkdirSync(out, {recursive:true});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, label) { for(let i=0;i<240;i++){try{const v=await fn();if(v)return v;}catch{}await sleep(100);}throw Error('Timeout: '+label); }
let chrome, ws; const results=[];
(async()=>{
  const profile=path.join(process.env.DRAFT_TEST_DIR, 'visual-browser-'+Date.now());
  chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id, timer=setTimeout(()=>{pending.delete(n);reject(Error(method));}, 30000);pending.set(n, {resolve, reject, timer});ws.send(JSON.stringify({id:n, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const size=(width, height)=>send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:1, mobile:false});
  const nav=async url=>{await send('Page.navigate', {url:base+url});await until(()=>ev(`document.readyState==='complete' && location.pathname===${JSON.stringify(url.split('?')[0])}`), 'navigation '+url);};
  const shot=async name=>{await sleep(350);const r=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(out, phase+'-'+name+'.png'), Buffer.from(r.data, 'base64'));};
  await send('Page.enable');await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Network.setExtraHTTPHeaders', {headers:{'X-Draft-Test-Token':token}});
  await size(1280, 900);
  await send('Page.navigate', {url:base+'/__draft_test/login'});
  await until(()=>ev('location.pathname==="/dashboard" && document.readyState==="complete" && !!document.querySelector("#sidebarQuotaText")'), 'free dashboard');
  if(phase==='after') assert.ok(await ev(`getComputedStyle(document.querySelector('.subscription-sidebar')).display==='grid'`));
  await shot('sidebar-free');
  await nav('/subscription/checkout/pro');
  await until(()=>ev('!!document.querySelector("#checkoutForm")'), 'checkout');
  await shot('checkout-desktop');
  if(phase==='after'){
    await ev(`document.querySelector('#billingName').value='';document.querySelector('#billingName').dispatchEvent(new Event('blur'))`);
    assert.ok(await ev(`!document.querySelector('#nameError').hidden && document.querySelector('.checkout-submit').disabled`));
    await ev(`document.querySelector('#billingName').value='Pengguna Uji';document.querySelector('#billingName').dispatchEvent(new Event('input'));document.querySelector('[value=qris]').click()`);
    assert.ok(await ev(`!document.querySelector('.checkout-submit').disabled && getComputedStyle(document.querySelector('.checkout-method:has(input:checked)')).borderColor !== ''`));
    await shot('checkout-selected');
    for(const width of [768, 390]){await size(width, width===768?1024:844);await shot('checkout-'+width);assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth'));}
    await size(1280, 900);
    await ev(`document.querySelector('.checkout-submit').click()`);
    await until(()=>ev(`location.pathname.startsWith('/subscription/payments/SIM-') && !!document.querySelector('.payment-status.status-pending')`), 'checkout submission');
    await ev(`document.querySelector('.checkout-back').click()`);
    await until(()=>ev(`location.pathname==='/subscription/checkout/pro' && !!document.querySelector('#checkoutForm')`), 'return to checkout');
  }
  for(const kind of ['qris', 'bank', 'wallet', 'failed', 'cancelled', 'expired']){
    await nav('/subscription/payments/'+fixture[kind]);
    await until(()=>ev('!!document.querySelector(".payment-status")'), 'payment '+kind);
    await shot(kind);
    if(phase==='after'){
      assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth'));
      for(const width of [768, 390]){
        await size(width, width===768?1024:844);
        assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth'));
        await shot(kind+'-'+width);
      }
      await size(1280, 900);
    }
    results.push({scenario:kind, status:'PASS'});
  }
  if(phase==='after'){
    await nav('/subscription/payments/'+fixture.qris);
    await ev(`document.querySelector('[data-cancel-open]').click()`);
    assert.ok(await ev(`document.querySelector('dialog').open`));
    await shot('cancel-confirmation');
    await ev(`document.querySelector('[data-cancel-dismiss]').click()`);
    assert.ok(await ev(`!document.querySelector('dialog').open`));
    await ev(`document.querySelector('[data-cancel-open]').click()`);
    await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
    await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
    await until(()=>ev(`!document.querySelector('dialog').open`), 'escape dialog');
    assert.ok(await ev(`document.activeElement.matches('[data-cancel-open]')`));
    await ev(`document.querySelector('.payment-check-status').requestSubmit()`);
    await until(()=>ev('!!document.querySelector(".payment-status")'), 'status check');
    await size(390, 844);await shot('qris-mobile');assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth'));
    await size(768, 1024);await shot('qris-tablet');await size(1280, 900);
    await ev(`document.querySelector('[data-cancel-open]').click();document.querySelector('.payment-dialog [type=submit]').click()`);
    await until(()=>ev(`document.querySelector('.status-cancelled')?.textContent.includes('dibatalkan')`), 'confirmed cancellation');
  }
  await send('Page.navigate', {url:base+'/__draft_test/login?account=pro'});
  await until(()=>ev('location.pathname==="/dashboard" && document.readyState==="complete" && !!document.querySelector(".subscription-sidebar-status, .subscription-active")'), 'pro dashboard');
  await shot('sidebar-pro');
  if(phase==='after'){
    assert.ok(await ev(`!!document.querySelector('.subscription-sidebar progress') && document.querySelector('.subscription-sidebar').children.length===2 && !!document.querySelector('#subscriptionManageLink')`));
    await size(390, 844);
    await ev(`document.querySelector('#menuBtn').click()`);
    await shot('sidebar-pro-390');
    assert.ok(await ev(`document.documentElement.scrollWidth<=innerWidth`));
    await size(1280, 900);
  }
  await nav('/subscription/payments/'+fixture.success);
  await until(()=>ev('!!document.querySelector(".payment-status.status-success, .payment-success")'), 'success');
  await shot('success');
  if(phase==='after'){
    assert.ok(await ev(`document.querySelector('.payment-success') && !document.querySelector('.payment-check-status, .simulation-qr, .simulation-code')`));
    for(const width of [768, 390]){await size(width, width===768?1024:844);await shot('success-'+width);assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth'));}
  }
  results.push({scenario:'free/pro sidebar, checkout, success', status:'PASS'});
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{
  fs.writeFileSync(path.join(out, '../'+phase+'-results.json'), JSON.stringify(results, null, 2)+'\n');
  if(ws)ws.close();if(chrome)chrome.kill();
});
