// Menguji pembayaran dan langganan.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const base = process.env.PAYMENT_BROWSER_URL, token = process.env.PAYMENT_BROWSER_TOKEN;
if (!base || !token || process.env.APP_ENV !== 'testing') throw Error('Isolated test required');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, label) { for (let i=0;i<150;i++) { try { const v=await fn(); if(v) return v; } catch {} await sleep(100); } throw Error('Timeout: '+label); }
let chrome, ws;
(async () => {
  const profile=path.join(process.env.DRAFT_TEST_DIR, 'payment-visual-'+Date.now());
  chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0; const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id); if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id, timer=setTimeout(()=>{pending.delete(n);reject(Error(method));}, 15000);pending.set(n, {resolve, reject, timer});ws.send(JSON.stringify({id:n, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error('Evaluation failed');return r.result.value;};
  await send('Page.enable'); await send('Network.enable'); await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Page.navigate', {url:base+'/__payment_test/'+token+'/qris'});
  await until(()=>ev(`location.pathname==='/subscription/checkout/pro' && document.readyState==='complete' && !!document.querySelector('#checkoutForm')`), 'checkout');
  const out=path.resolve('docs/subscription-system/midtrans-wallet-deployment/screenshots'); fs.mkdirSync(out, {recursive:true});
  for (const width of [1440, 1024, 768, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', {width, height:width>768?900:844, deviceScaleFactor:1, mobile:false});
    for (const [method, providers] of [['midtrans_qris', []], ['midtrans_bank', ['bca', 'bni', 'bri']], ['midtrans_wallet', ['gopay', 'shopeepay']]]) {
      await ev(`document.querySelector('[value=${method}]').click()`);
      const state=await ev(`({width:document.documentElement.scrollWidth, viewport:innerWidth, methods:document.querySelectorAll('[name=payment_method]').length, visible:[...document.querySelectorAll('[data-provider-for]')].filter(e=>!e.hidden).map(e=>e.dataset.providerFor)})`);
      assert.ok(state.width<=state.viewport, 'horizontal overflow '+width); assert.equal(state.methods, 3);
      assert.deepEqual(state.visible, providers.length?[method]:[]);
      for(const provider of providers) { await ev(`(()=>{const s=document.querySelector('#provider-${method}');s.value='${provider}';s.dispatchEvent(new Event('change',{bubbles:true}));})()`); }
      if(method==='midtrans_wallet' && [1440, 768, 390].includes(width)) {
        const {cssContentSize:box}=await send('Page.getLayoutMetrics');
        const shot=await send('Page.captureScreenshot', {format:'png', captureBeyondViewport:true, clip:{x:0, y:0, width:width, height:Math.ceil(box.height), scale:1}});
        fs.writeFileSync(path.join(out, 'checkout-wallet-'+width+'.png'), Buffer.from(shot.data, 'base64'));
      }
      console.log('PASS checkout '+width+' '+method);
    }
  }
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{if(ws)ws.close();if(chrome)chrome.kill();});
