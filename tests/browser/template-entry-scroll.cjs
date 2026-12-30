// Menguji tampilan dan penggunaan template.
// Browser check using the real dashboard view with all writes intercepted.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const temp = fs.mkdtempSync(path.join(root, 'storage/app/private/uig-entry-scroll-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, label) {
  for (let i = 0; i < 200; i++) {
    try { const value = await fn(); if (value) return value; } catch {}
    await sleep(100);
  }
  throw Error('Timeout: ' + label);
}
const rendered = spawnSync(process.env.STAGE4B_PHP || 'C:/laragon/bin/php/php-8.4.28-Win32-vs17-x64/php.exe',
  ['-d', 'display_errors=0', '-d', 'error_reporting=0', 'tests/browser/stage-4b-render.php'],
  { cwd: root, env: { ...process.env, STAGE4B_VIEW_CACHE: temp }, encoding: 'utf8', maxBuffer: 16000000 });
if (rendered.status !== 0 || !rendered.stdout.includes('<!doctype html>')) throw Error('Dashboard render failed');
const mock = '<script>window.fetch=async()=>new Response(JSON.stringify({ok:true}),{headers:{"Content-Type":"application/json"}});</script>';
const html = rendered.stdout.replace(/http:(?:\\\\\/|\/){2}127\.0\.0\.1(?:\\\\\/|\/)/g, '/')
  .replace(/<link[^>]+(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/g, '')
  .replace('</head>', mock + '</head>');
const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml',
  '.jpg':'image/jpeg', '.png':'image/png', '.webp':'image/webp' };
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/dashboard') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
  const file = path.resolve(root, 'public', '.' + pathname);
  if (!file.startsWith(path.join(root, 'public') + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end();
  }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
let browser, ws;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const profile = path.join(temp, 'chrome');
  browser = spawn(process.env.STAGE4B_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-background-networking', '--no-first-run',
      '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide:true, stdio:'ignore' });
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0], 'Chrome');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen=r; ws.onerror=j; });
  let id=0; const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id); if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id;pending.set(n, {resolve, reject});ws.send(JSON.stringify({id:n, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const click=async s=>{
    const point=await ev('(()=>{const e=document.querySelector(' + JSON.stringify(s) + ');if(!e)throw Error("missing");e.scrollIntoView({block:"center",behavior:"instant"});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
    await send('Input.dispatchMouseEvent', {type:'mouseMoved', ...point});
    await send('Input.dispatchMouseEvent', {type:'mousePressed', button:'left', clickCount:1, ...point});
    await send('Input.dispatchMouseEvent', {type:'mouseReleased', button:'left', clickCount:1, ...point});
  };
  const size=width=>send('Emulation.setDeviceMetricsOverride', {width, height:850, deviceScaleFactor:1, mobile:false});
  const scrollState=()=>ev('(()=>{const p=document.querySelector("#generatorFlow");const a=[];for(let e=p;e;e=e.parentElement){const s=getComputedStyle(e);a.push({node:e.id||e.className||e.tagName,top:e.scrollTop,overflow:s.overflowY,height:e.clientHeight,scrollHeight:e.scrollHeight})}return {window:scrollY,panel:document.querySelector(".gen-panel").scrollTop,ancestors:a}})()');
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  if (process.env.ENTRY_SCROLL_GALLERY_ONLY) {
    await send('Page.addScriptToEvaluateOnNewDocument', {source:`{
      const NativeObserver = window.IntersectionObserver;
      window.__galleryObservers = [];
      window.IntersectionObserver = class extends NativeObserver {
        constructor(callback, options) {
          super(callback, options);
          this.galleryCallback = callback;
        }
        observe(target) {
          if (target.classList.contains('template-preview-viewport'))
            window.__galleryObservers.push(() => this.galleryCallback([{ target, isIntersecting: true }], this));
          super.observe(target);
        }
      };
    }`});
  }
  await size(1280);
  await send('Page.navigate', {url:'http://127.0.0.1:' + server.address().port + '/dashboard#generator'});
  await until(()=>ev('document.readyState==="complete" && !!document.querySelector("[data-generation-mode=template]")'), 'dashboard');
  const keys=await ev('Object.keys(TEMPLATES)');
  if (process.env.ENTRY_SCROLL_GALLERY_ONLY) {
    await ev(`(()=>{
      window.entryTrace=[];
      const mark=(event,detail)=>entryTrace.push({event,detail,y:scrollY,panel:document.querySelector('.gen-panel').scrollTop,
        active:document.activeElement?.tagName+':'+(document.activeElement?.id||''),loaded:document.querySelectorAll('[data-preview-rendered=true]').length});
      const scroll=window.scrollTo.bind(window);
      window.scrollTo=(...args)=>{mark('scrollTo',JSON.stringify(args));return scroll(...args)};
      window.addEventListener('scroll',()=>mark('scroll'),true);
      document.addEventListener('click',e=>{
        if (e.target.closest('[data-generation-mode=template]')) entryTrace.length=0;
      },true);
      document.addEventListener('focusin',e=>mark('focus',e.target.outerHTML.slice(0,100)),true);
      document.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')mark('frame load',e.target.src)},true);
    })()`);
    await click('[data-generation-mode=template]');
    await sleep(500);
    await ev('window.__galleryObservers.forEach(run=>run()); document.querySelectorAll(".template-preview-viewport iframe").forEach(f=>f.loading="eager")');
    await until(()=>ev(`document.querySelectorAll('[data-preview-rendered=true]').length === ${keys.length}
      && [...document.querySelectorAll('.template-preview-viewport iframe')].every(f=>f.contentDocument?.readyState==='complete' && f.contentDocument.URL!=='about:blank')`), 'all thumbnails loaded');
    await sleep(1500);
    const trace=await ev('({trace:entryTrace, y:scrollY, panel:document.querySelector(".gen-panel").scrollTop, rendered:document.querySelectorAll("[data-preview-rendered=true]").length, frames:document.querySelectorAll(".template-preview-viewport iframe").length})');
    assert.equal(trace.rendered, keys.length);
    assert.ok(trace.y<=1 && trace.panel<=1 && trace.trace.every(e=>e.y<=1), 'gallery shifted: '+JSON.stringify(trace));
    const evidence=path.join(root, 'docs/design-creation-refinement/gallery-scroll-fix');
    fs.mkdirSync(evidence, {recursive:true});
    const topShot=await send('Page.captureScreenshot', {format:'png'});
    fs.writeFileSync(path.join(evidence, 'gallery-top.png'), Buffer.from(topShot.data, 'base64'));
    await send('Input.dispatchMouseEvent', {type:'mouseWheel', x:900, y:600, deltaX:0, deltaY:700});
    await sleep(1200);
    const manual=await ev('scrollY');
    await sleep(1200);
    const retained=await ev('scrollY');
    assert.ok(manual>100 && Math.abs(retained-manual)<=2, 'manual scroll reset');
    const result={status:'PASS', templates:keys.length, rendered:trace.rendered, frames:trace.frames,
      maxScrollAfterLoading:Math.max(0, ...trace.trace.map(e=>e.y)), finalScroll:trace.y,
      manualScroll:manual, retainedScroll:retained, trace:trace.trace.map(({event, y, loaded})=>({event, y, loaded}))};
    fs.writeFileSync(path.join(evidence, 'results.json'), JSON.stringify(result, null, 2)+'\n');
    console.log(JSON.stringify({...result, trace:undefined}, null, 2));
    return;
  }
  const results=[];
  for (const key of keys.filter(key => !process.env.ENTRY_SCROLL_KEY || key === process.env.ENTRY_SCROLL_KEY)) {
    await ev('window.scrollTo({top:1500,behavior:"instant"})');
    await click('[data-generation-mode=template]');
    await sleep(500);
    const gallery=await scrollState();
    assert.ok(gallery.window <= 1 && gallery.ancestors.every(a=>a.top<=1), 'gallery top ' + key + ' ' + JSON.stringify(gallery));
    await ev('window.scrollTo({top:1500,behavior:"instant"})');
    await click('[data-view-template=' + key + ']');
    await until(()=>ev('!!document.querySelector(".template-dialog-panel")'), 'dialog ' + key);
    await sleep(300);
    assert.ok(await ev('document.querySelector(".template-dialog-panel").scrollTop <= 1'), 'dialog top ' + key);
    await click('[data-template-dialog-close]');
    await click('[data-use-template=' + key + ']');
    await sleep(500);
    const name=await scrollState();
    assert.ok(name.window <= 1 && name.ancestors.every(a=>a.top<=1), 'name top ' + key + ' ' + JSON.stringify(name));
    await ev('(()=>{const e=document.querySelector("#appNameInput");e.value="Uji";e.dispatchEvent(new Event("input",{bubbles:true}));})()');
    await ev('window.scrollTo({top:500,behavior:"instant"})');
    await click('#recommendBtn');
    await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'mockup ' + key);
    await sleep(800);
    const position = await ev('({window:scrollY,panel:document.querySelector(".gen-panel").scrollTop,frame:document.querySelector("#mockup iframe")?.contentWindow?.scrollY || 0})');
    assert.ok(position.window <= 1 && position.panel <= 1 && position.frame <= 1, 'mockup top ' + key + ' ' + JSON.stringify(position));
    for (const device of ['desktop', 'tablet', 'mobile']) {
      await click('[data-device=' + device + ']');
      await sleep(100);
      const position = await ev('({window:scrollY,panel:document.querySelector(".gen-panel").scrollTop,frame:document.querySelector("#mockup iframe")?.contentWindow?.scrollY || 0})');
      assert.ok(position.window <= 1, 'device top ' + key + ' ' + device + ' ' + JSON.stringify(position));
      results.push({template:key, device, status:'PASS'});
    }
    await click('#chooseAnotherTemplateBtn');
  }
  console.log(JSON.stringify({templates:keys.length, checks:results.length, status:'PASS', results}, null, 2));
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(async()=>{
  ws?.close();browser?.kill();server.close();await sleep(500);
  try { fs.rmSync(temp, {recursive:true, force:true, maxRetries:3}); } catch {}
});
