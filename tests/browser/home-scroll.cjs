// Menguji tampilan dan akses pengguna.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {spawn, spawnSync} = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const temp = fs.mkdtempSync(path.join(root, 'storage/app/private/uig-home-scroll-'));
const output = path.join(root, 'docs/landing-scroll-fix');
const sleep = ms => new Promise(r=>setTimeout(r, ms));
async function until(fn, label) {
  for(let i=0;i<200;i++){try{const v=await fn();if(v)return v;}catch{}await sleep(100);}
  throw Error('Timeout '+label);
}
const render=spawnSync(process.env.STAGE4B_PHP || 'C:/laragon/bin/php/php-8.4.28-Win32-vs17-x64/php.exe',
  ['-d', 'display_errors=0', '-d', 'error_reporting=0', 'tests/browser/home-scroll-render.php'],
  {cwd:root, env:{...process.env, HOME_SCROLL_VIEW_CACHE:temp}, encoding:'utf8', maxBuffer:16000000});
if(render.status!==0 || !render.stdout.includes('<!doctype html>')) throw Error('Landing render failed');
const html=render.stdout.replace(/http:(?:\\\\\/|\/){2}127\.0\.0\.1(?:\\\\\/|\/)/g, '/')
  .replace(/<link[^>]+(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/g, '');
const mime={'.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.png':'image/png', '.webp':'image/webp'};
const server=http.createServer((req, res)=>{
  const pathname=new URL(req.url, 'http://localhost').pathname;
  if(pathname==='/'){res.setHeader('Content-Type', 'text/html');return res.end(html);}
  let file=path.resolve(root, 'public', '.'+pathname);
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file, 'index.html');
  if(!file.startsWith(path.join(root, 'public')+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type', mime[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
let browser, ws;
(async()=>{
  await new Promise(r=>server.listen(0, '127.0.0.1', r));
  const profile=path.join(temp, 'chrome');
  browser=spawn(process.env.STAGE4B_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-background-networking', '--no-first-run',
      '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0, loads=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);
    if(m.method==='Page.loadEventFired')loads++;
    if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id;
    const timer=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout '+method));}, 20000);
    pending.set(n, {resolve:v=>{clearTimeout(timer);resolve(v);}, reject:e=>{clearTimeout(timer);reject(e);}});
    ws.send(JSON.stringify({id:n, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const click=async selector=>{
    const point=await ev('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');e.scrollIntoView({block:"nearest",behavior:"instant"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    await send('Input.dispatchMouseEvent', {type:'mouseMoved', ...point});
    await send('Input.dispatchMouseEvent', {type:'mousePressed', button:'left', clickCount:1, ...point});
    await send('Input.dispatchMouseEvent', {type:'mouseReleased', button:'left', clickCount:1, ...point});
  };
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Page.addScriptToEvaluateOnNewDocument', {source:`{
    if (window === window.top) {
      ${process.env.HOME_SCROLL_NO_ROTATION ? 'const interval=window.setInterval.bind(window); window.setInterval=(fn,delay,...args)=>delay===3500?0:interval(fn,delay,...args);' : ''}
      window.homeScrollTrace=[];
      window.homeActions=[];
      window.addEventListener('scroll',()=>homeScrollTrace.push({y:scrollY,time:performance.now(),active:document.activeElement?.tagName,src:document.activeElement?.src}),true);
      const originalScroll=window.scrollTo.bind(window);
      window.scrollTo=(...args)=>{homeActions.push({event:'top-scrollTo',args,y:scrollY,stack:new Error().stack});return originalScroll(...args);};
      document.addEventListener('focusin',e=>homeActions.push({event:'focus',tag:e.target.tagName,y:scrollY}),true);
      document.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')homeActions.push({event:'load',src:e.target.src,y:scrollY});},true);
    } else {
      document.addEventListener('focusin',e=>{try{window.top.homeActions.push({event:'child-focus',src:location.href,tag:e.target.tagName,id:e.target.id,y:window.top.scrollY});}catch{}},true);
      for(const method of ['scrollTo','scroll','scrollBy']) {
        const original=window[method].bind(window);
        window[method]=(...args)=>{
          try{window.top.homeActions.push({event:method,src:location.href,args,y:window.top.scrollY});}catch{}
          return original(...args);
        };
      }
      for(const method of ['scrollIntoView','focus']) {
        const original=Element.prototype[method];
        if(original)Element.prototype[method]=function(...args){
          try{window.top.homeActions.push({event:method,src:location.href,tag:this.tagName,id:this.id,y:window.top.scrollY});}catch{}
          return original.apply(this,args);
        };
      }
    }
  }`});
  const base='http://127.0.0.1:'+server.address().port+'/';
  const results=[];
  for(const width of (process.env.HOME_SCROLL_WIDTHS || '1440,768,390').split(',').map(Number)){
    await send('Emulation.setDeviceMetricsOverride', {width, height:850, deviceScaleFactor:1, mobile:false});
    for(const mode of ['first', 'refresh']){
      console.error('Checking', width, mode);
      const previousLoads=loads;
      if(mode==='first')await send('Page.navigate', {url:base+'?viewport='+width});
      else await send('Page.reload', {ignoreCache:true});
      await until(()=>loads>previousLoads, 'navigation load');
      await until(()=>ev('document.readyState==="complete" && !!document.querySelector("#paletteGrid .pal")'), 'landing');
      await until(()=>ev('[...document.querySelectorAll("[data-template-preview] iframe")].every(f=>f.contentDocument?.readyState==="complete" && f.contentDocument.URL!=="about:blank")'), 'previews');
      await sleep(3900);
      const state=await ev('({y:scrollY,max:Math.max(0,...homeScrollTrace.map(e=>e.y)),frames:document.querySelectorAll("[data-template-preview] iframe").length})');
      assert.equal(state.frames, 3);
      if(state.y>1 || state.max>1)console.error(JSON.stringify(await ev('({trace:homeScrollTrace,actions:homeActions,url:location.href})')));
      assert.ok(state.y<=1 && state.max<=1, width+' '+mode+' shifted '+JSON.stringify(state));
      results.push({width, mode, status:'PASS', ...state});
      if(mode==='first'){
        fs.mkdirSync(output, {recursive:true});
        const shot=await send('Page.captureScreenshot', {format:'png'});
        fs.writeFileSync(path.join(output, 'landing-'+width+'.png'), Buffer.from(shot.data, 'base64'));
      }
    }
    await send('Input.dispatchMouseEvent', {type:'mouseWheel', x:Math.floor(width/2), y:550, deltaX:0, deltaY:700});
    await sleep(1000);
    const manual=await ev('scrollY');
    await sleep(3900);
    const retained=await ev('scrollY');
    assert.ok(manual>100 && Math.abs(manual-retained)<=2, 'manual scroll '+width);
    results.push({width, mode:'manual', status:'PASS', manual, retained});
    if(width<=760){
      await click('.mobile-site-menu summary');
      await click('.mobile-site-menu nav a[href="#fitur"]');
    } else {
      await click('.nav-links a[href="#fitur"]');
    }
    await sleep(1200);
    const nav=await ev('({hash:location.hash,y:scrollY,target:document.querySelector("#fitur").getBoundingClientRect().top})');
    assert.ok(nav.hash==='#fitur' && nav.y>100 && Math.abs(nav.target)<160, 'navigation '+width+' '+JSON.stringify(nav));
    results.push({width, mode:'navigation', status:'PASS', ...nav});
  }
  fs.mkdirSync(output, {recursive:true});
  fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2)+'\n');
  console.log(JSON.stringify({status:'PASS', checks:results.length, results}, null, 2));
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(async()=>{
  ws?.close();browser?.kill();server.close();await sleep(500);
  try{fs.rmSync(temp, {recursive:true, force:true, maxRetries:3});}catch{}
});
