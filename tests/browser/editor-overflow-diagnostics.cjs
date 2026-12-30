// Menguji pengeditan dan pratinjau desain.
const fs=require('node:fs'), path=require('node:path'), net=require('node:net');
const {spawn}=require('node:child_process');
const out=path.resolve(process.env.UIG_OVERFLOW_REPORT_DIR||'docs/design-editor-refinement/final-verification/rechecks/overflow');
const tmp=process.env.DRAFT_TEST_DIR;
if(!tmp)throw Error('Isolated test directory required');
fs.mkdirSync(out, {recursive:true});
const sleep=n=>new Promise(r=>setTimeout(r, n));
async function until(fn){for(let i=0;i<200;i++){try{const x=await fn();if(x)return x;}catch{}await sleep(100);}throw Error('Timeout');}
async function port(){const s=net.createServer();await new Promise(r=>s.listen(0, '127.0.0.1', r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
let server, chrome, ws;
(async()=>{
  const p=await port(), base='http://127.0.0.1:'+p;
  server=spawn('php', ['-S', '127.0.0.1:'+p, '-t', 'public'], {windowsHide:true, stdio:'ignore'});
  await until(async()=>(await fetch(base+'/assets/template-sites/fitness/membership.html')).ok);
  const profile=path.join(tmp, 'overflow-browser-'+Date.now());
  chrome=spawn(process.env.DRAFT_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const debug=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0]);
  const pages=await(await fetch('http://127.0.0.1:'+debug+'/json/list')).json();
  ws=new WebSocket(pages.find(x=>x.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{pending.set(++id, {resolve, reject});ws.send(JSON.stringify({id, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  await send('Page.enable');await send('Network.enable');await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Emulation.setDeviceMetricsOverride', {width:320, height:700, deviceScaleFactor:1, mobile:false});
  const rows=[];
  for(const [key, url] of Object.entries({fitness:'/assets/template-sites/fitness/membership.html',
    hollr:'/assets/template-sites/hollr/dist/index.html#/services', lantera:'/assets/template-sites/lantera/lantera/index.html#tip',
    maribertemu:'/assets/template-sites/maribertemu/dist/about.html'})){
    await send('Page.navigate', {url:base+url});
    await until(()=>ev('location.href==='+JSON.stringify(base+url)+' && document.readyState==="complete" && !!document.body?.innerText.trim()'));
    await sleep(700);
    const data=await ev(`(()=>{const d=document.documentElement;return {client:d.clientWidth,scroll:d.scrollWidth,
      offenders:[...document.body.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);
        return !e.closest('svg,[aria-hidden=true]')&&r.width&&r.height&&r.right>d.clientWidth+2&&s.display!=='none'&&s.visibility!=='hidden';
      }).slice(0,12).map(e=>{let n=e,a=[];for(let i=0;n&&i<5;i++,n=n.parentElement)a.push(n.tagName+'.'+String(n.className).slice(0,110));
        return {ancestors:a,text:e.textContent.trim().slice(0,60),right:Math.round(e.getBoundingClientRect().right)};})};})()`);
    rows.push({key, ...data});
    const shot=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(out, key+'.png'), Buffer.from(shot.data, 'base64'));
  }
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(rows, null, 2));
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{ws?.close();chrome?.kill();server?.kill();});
