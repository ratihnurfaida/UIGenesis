// Menguji pembayaran dan langganan.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const base=process.env.MANAGEMENT_BROWSER_URL, token=process.env.MANAGEMENT_BROWSER_TOKEN;
if(!base||!token||process.env.APP_ENV!=='testing') throw Error('Isolated test required');
const sleep=ms=>new Promise(r=>setTimeout(r, ms));
async function until(fn, label){for(let i=0;i<150;i++){try{const v=await fn();if(v)return v;}catch{}await sleep(100);}throw Error('Timeout '+label);}
let chrome, ws;
(async()=>{
  const profile=path.join(process.env.DRAFT_TEST_DIR, 'management-visual-'+Date.now());
  chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json(); ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;}); let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id, timer=setTimeout(()=>{pending.delete(n);reject(Error(method));}, 15000);pending.set(n, {resolve, reject, timer});ws.send(JSON.stringify({id:n, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error('Evaluation failed');return r.result.value;};
  const login=async kind=>{await send('Page.navigate', {url:base+'/__management_test/'+token+'/'+kind});await until(()=>ev(`location.pathname==='/subscription' && document.readyState==='complete' && !!document.querySelector('.manage-card')`), 'login '+kind);};
  const out=path.resolve('docs/subscription-system/management/screenshots');fs.mkdirSync(out, {recursive:true});
  const expiryOut=path.resolve('docs/subscription-system/expiration/screenshots');fs.mkdirSync(expiryOut, {recursive:true});
  await send('Page.enable');await send('Network.enable');await send('Network.setBlockedURLs', {urls:['https://*']});
  for(const kind of ['free', 'active', 'oneday', 'boundary', 'expired']){
    await login(kind);
    const plan=await ev(`document.querySelector('.manage-plan').textContent.trim()`);assert.equal(plan, ['active', 'oneday'].includes(kind)?'Pro':'Gratis');
    if(kind==='oneday') assert.ok(await ev(`document.body.textContent.includes('1 hari')`));
    if(['boundary', 'expired'].includes(kind)) assert.ok(await ev(`document.body.textContent.includes('telah kedaluwarsa') && !!document.querySelector('a[href$="/subscription/checkout/pro"]')`));
    for(const width of [1440, 768, 390, 320]){
      await send('Emulation.setDeviceMetricsOverride', {width, height:width>768?900:844, deviceScaleFactor:1, mobile:false});
      assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth'), 'overflow '+width);
      if((kind==='free'&&[1440, 390].includes(width))||(kind==='active'&&width===1440)||(width===1440&&['oneday', 'boundary', 'expired'].includes(kind))){
        const {cssContentSize:box}=await send('Page.getLayoutMetrics');const shot=await send('Page.captureScreenshot', {format:'png', captureBeyondViewport:true, clip:{x:0, y:0, width, height:Math.ceil(box.height), scale:1}});
        const bytes=Buffer.from(shot.data, 'base64');
        if(['free', 'active'].includes(kind)) fs.writeFileSync(path.join(out, kind+'-'+width+'.png'), bytes);
        if(width===1440) fs.writeFileSync(path.join(expiryOut, kind+'.png'), bytes);
      }
      console.log('PASS '+kind+' '+width);
    }
    if(kind!=='free'){
      const detail=await ev(`document.querySelector('.manage-actions a').href`);
      const parts=new URL(detail).pathname.split('/');
      const paymentPath='/subscription/'+({local:'payments', qris:'midtrans', bank:'midtrans-bank', wallet:'midtrans-wallet'}[parts[3]])+'/'+parts[4];
      await send('Page.navigate', {url:base+'/dashboard'});
      await until(()=>ev(`location.pathname==='/dashboard' && document.readyState==='complete' && !!document.querySelector('.subscription-sidebar')`), 'sidebar '+kind);
      if(['active', 'oneday'].includes(kind)) assert.ok(await ev(`document.querySelector('.subscription-sidebar-days').textContent.includes('${kind==='active'?30:1} hari')`));
      else assert.ok(await ev(`document.querySelector('.subscription-sidebar').textContent.includes('telah berakhir')`));
      await send('Page.navigate', {url:base+paymentPath});
      await until(()=>ev(`!!document.querySelector('.payment-success') && document.readyState==='complete'`), 'payment detail '+kind);
      assert.ok(await ev(`document.querySelector('.payment-success').textContent.includes('Sisa masa aktif') && document.querySelector('.payment-success').textContent.includes('${kind==='active'?30:kind==='oneday'?1:0} hari')`));
      console.log('PASS sidebar and payment duration '+kind);
    }
    if(kind==='free'){
      assert.equal(await ev(`document.querySelectorAll('.manage-table tbody tr').length`), 5);
      const pendingUrl=await ev(`document.querySelector('.badge-pending').closest('tr').querySelector('a').href`);
      await send('Page.navigate', {url:pendingUrl});await until(()=>ev(`!!document.querySelector('.manage-detail-actions') && document.readyState==='complete'`), 'pending detail');
      assert.ok(await ev(`document.querySelector('.manage-primary').textContent.includes('Lanjutkan pembayaran') && document.querySelector('.manage-primary').pathname.includes('midtrans-bank')`));
      await send('Page.navigate', {url:base+'/dashboard'});
      await until(()=>ev(`location.pathname==='/dashboard' && document.readyState==='complete' && !!document.querySelector('#subscriptionManageLink')`), 'dashboard');
      await ev(`document.querySelector('[data-view=settings]').click()`);
      await until(()=>ev(`document.querySelector('#view-settings').classList.contains('active')`), 'settings');
      await ev(`document.querySelector('#subscriptionManageLink').click()`);
      await until(()=>ev(`location.pathname==='/subscription' && !!document.querySelector('.manage-card')`), 'subscription link');
      const url=await ev(`document.querySelector('.manage-actions a').getAttribute('href')`);
      await send('Page.navigate', {url});await until(()=>ev(`!!document.querySelector('.manage-detail-actions') && document.readyState==='complete'`), 'detail');
      assert.ok(await ev(`document.body.textContent.includes('Rincian pembayaran')`));
      await login('active');
      assert.equal(await ev(`fetch(${JSON.stringify(url)},{redirect:'manual'}).then(r=>r.status)`), 404);
      console.log('PASS sidebar, pending continuation, detail and cross-account denial');
    }
  }
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{if(ws)ws.close();if(chrome)chrome.kill();});
