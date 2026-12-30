// Menguji pembayaran dan langganan.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL, token = process.env.DRAFT_BROWSER_TOKEN, phase = process.argv[2];
if (!base || !token || !process.env.DRAFT_TEST_DIR || !['before', 'after'].includes(phase)) throw Error('Isolated test required.');
const out = path.resolve('docs/subscription-system/modal-refinement'), shots = path.join(out, 'screenshots');
fs.mkdirSync(shots, {recursive:true});
const sleep = ms => new Promise(r=>setTimeout(r, ms));
async function until(fn, label) {
  for(let i=0;i<200;i++){try{const v=await fn();if(v)return v;}catch{}await sleep(100);}
  throw Error('Timeout: '+label);
}
let chrome, ws;const results=[];
(async()=>{
  const profile=path.join(process.env.DRAFT_TEST_DIR, 'modal-browser-'+Date.now());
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
  const shot=async name=>{await sleep(250);const r=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(shots, name+'.png'), Buffer.from(r.data, 'base64'));};
  await send('Page.enable');await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Network.setExtraHTTPHeaders', {headers:{'X-Draft-Test-Token':token}});
  await size(1440, 900);await send('Page.navigate', {url:base+'/__draft_test/login'});
  await until(()=>ev('document.readyState === "complete" && !!document.querySelector("#subscriptionPlansBtn")'), 'dashboard');
  await ev('document.querySelector("[data-view=settings]").click()');
  await until(()=>ev('document.querySelector("#view-settings").classList.contains("active")'), 'settings');
  await ev('document.querySelector("#subscriptionPlansBtn").click()');
  await until(()=>ev('document.querySelector("#upgradeModal").classList.contains("open")'), 'modal');
  for(const [width, height] of [[1920, 1080], [1440, 900], [1366, 768], [768, 1024], [390, 844], [320, 700]]){
    await size(width, height);await sleep(200);
    const d=await ev(`(()=>{const p=document.querySelector('.subscription-panel'),cs=[...p.querySelectorAll('.subscription-card')],rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height}};return {panel:rect(p),scrollHeight:p.scrollHeight,clientHeight:p.clientHeight,scrollWidth:p.scrollWidth,clientWidth:p.clientWidth,cards:cs.map(rect),actions:cs.map(c=>rect(c.querySelector('.subscription-action')))};})()`);
    results.push({width, height, ...d});
    if(phase==='after'){
      assert.ok(d.scrollWidth<=d.clientWidth+1);
      if(width>=1366){
        assert.ok(d.scrollHeight<=d.clientHeight+1, 'desktop scroll at '+width);
        assert.ok(Math.abs(d.cards[0].height-d.cards[1].height)<2, 'card height');
        assert.ok(Math.abs(d.actions[0].top-d.actions[1].top)<2, 'button alignment');
        assert.ok(d.actions.every(a=>a.bottom<=height), 'button clipped');
      }
    }
    await shot(phase+'-'+width);
  }
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{
  fs.writeFileSync(path.join(out, phase+'-measurements.json'), JSON.stringify(results, null, 2)+'\n');
  if(ws)ws.close();if(chrome)chrome.kill();
});
