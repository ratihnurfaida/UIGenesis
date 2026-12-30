// Menguji prototype dan ekspor desain.
const fs=require('node:fs'), path=require('node:path'), net=require('node:net');
const {spawn}=require('node:child_process'), assert=require('node:assert/strict');
const instance=process.env.DRAFT_TEST_DIR, exported=process.env.UIG_LARAVEL_EXPORT_DIR;
const out=process.env.UIG_LARAVEL_REPORT_DIR;
if(!instance||!exported||!out||path.dirname(fs.realpathSync(exported))!==fs.realpathSync(instance)
  ||!/^final-export-\d+$/.test(path.basename(exported)))throw Error('Isolated export required');
fs.mkdirSync(out, {recursive:true});
const sleep=n=>new Promise(r=>setTimeout(r, n));
async function until(fn, label, ms=30000){const end=Date.now()+ms;while(Date.now()<end){try{const x=await fn();if(x)return x;}catch{}await sleep(100);}throw Error('Timeout '+label);}
async function freePort(){const s=net.createServer();await new Promise(r=>s.listen(0, '127.0.0.1', r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
let server, chrome, ws;
(async()=>{
  const port=await freePort(), url='http://127.0.0.1:'+port;
  server=spawn('php', ['-S', '127.0.0.1:'+port, '-t', path.join(exported, 'laravel/public'), 'tests/browser/export-laravel-router.php'], {windowsHide:true, stdio:'ignore'});
  await until(async()=>(await fetch(url+'/uigenesis')).ok, 'Laravel');
  const profile=path.join(instance, 'export-blade-browser-'+Date.now());
  chrome=spawn(process.env.DRAFT_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const debug=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const pages=await(await fetch('http://127.0.0.1:'+debug+'/json/list')).json();
  ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{pending.set(++id, {resolve, reject});ws.send(JSON.stringify({id, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  await send('Page.enable');await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Page.navigate', {url:url+'/uigenesis'});
  await until(()=>ev('location.pathname==="/uigenesis" && document.readyState==="complete" && document.querySelectorAll("iframe[data-bundled-template]").length>0'), 'Blade render');
  await until(()=>ev('[...document.querySelectorAll("iframe[data-bundled-template]")].every(f=>f.contentDocument?.__uigExportReady)'), 'frames');
  const result=await ev(`(()=>({frames:document.querySelectorAll('iframe[data-bundled-template]').length,
    edited:[...document.querySelectorAll('iframe[data-bundled-template]')].some(f=>f.contentDocument.body.innerText.includes('Judul ekspor pengujian')),
    removed:!!document.querySelector('[data-export-page="Menu"]')}))()`);
  assert.ok(result.frames>0&&result.edited&&!result.removed, JSON.stringify(result));
  await ev('document.querySelector("[data-export-page=Tentang]").click()');
  assert.equal(await ev('document.querySelector("[data-export-page-content=Tentang]").hidden'), false);
  const shot=await send('Page.captureScreenshot', {format:'png'});
  fs.writeFileSync(path.join(out, 'laravel-blade.png'), Buffer.from(shot.data, 'base64'));
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({status:'PASS', environment:'Laravel Blade route + local Chrome; database disabled', ...result, navigation:true}, null, 2));
})().catch(e=>{fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({status:'FAIL', error:e.message}, null, 2));console.error(e.message);process.exitCode=1;})
  .finally(()=>{ws?.close();chrome?.kill();server?.kill();});
