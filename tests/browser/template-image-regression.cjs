// Menguji tampilan dan penggunaan template.
// Read-only browser fixture. All application writes and AI requests are mocked.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const shots = path.join(root, 'docs/design-creation-refinement/template-image-regression/screenshots');
const temp = fs.mkdtempSync(path.join(root, 'storage/app/private/uig-image-audit-'));
const php = process.env.STAGE4B_PHP || 'C:/laragon/bin/php/php-8.4.28-Win32-vs17-x64/php.exe';
const chrome = process.env.STAGE4B_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, label, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch {} await sleep(100); }
  throw Error('Timeout: ' + label);
}
const render = spawnSync(php, ['-d', 'display_errors=0', '-d', 'error_reporting=0', 'tests/browser/stage-4b-render.php'], {
  cwd: root, env: { ...process.env, STAGE4B_VIEW_CACHE: temp }, encoding: 'utf8', maxBuffer: 16000000
});
if (render.status !== 0 || !render.stdout.includes('<!doctype html>')) throw Error(render.stderr || render.stdout);
const mock = `<script>
window.fixtureRequests = [];
const nativeFetch = window.fetch.bind(window);
const fixtureDrafts = new Map(JSON.parse(sessionStorage.getItem('stage4b-drafts') || '[]'));
let fixtureId = Number(sessionStorage.getItem('stage4b-id') || 0);
const persistFixture = () => {
  sessionStorage.setItem('stage4b-drafts', JSON.stringify([...fixtureDrafts]));
  sessionStorage.setItem('stage4b-id', String(fixtureId));
};
window.fetch = async (input, options = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  const method = options.method || 'GET';
  if (method === 'GET' && url.origin === location.origin && url.pathname.startsWith('/assets/')) return nativeFetch(input, options);
  if (options.body instanceof FormData) {
    window.fixtureRequests.push({ path: url.pathname, method, upload: true });
    const file = options.body.get('image');
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file);
    });
    return new Response(JSON.stringify({ url: dataUrl }), { headers: { 'Content-Type': 'application/json' } });
  }
  const body = options.body ? JSON.parse(options.body) : {};
  window.fixtureRequests.push({ path: url.pathname, method });
  const json = data => new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
  if (url.pathname.startsWith('/user-drafts')) {
    if (method === 'POST') {
      const id = 'DRF-' + (++fixtureId);
      const draft = { draft_id: id, project_id: body.project_id, revision: 1, payload: body.payload };
      fixtureDrafts.set(id, draft); persistFixture(); return json(draft);
    }
    const id = url.pathname.split('/').pop(), draft = fixtureDrafts.get(id);
    if (method === 'PUT' && draft) { draft.payload = body.payload; draft.revision++; persistFixture(); return json(draft); }
    return json({ draft });
  }
  if (url.pathname === '/ai/palette') return json({ palettes: [1,2,3].map(n => ({
    name: 'Palet Uji ' + n, colors: { primary:'#4f46e5', secondary:'#818cf8', accent:'#c084fc', background:'#f8fafc', text:'#1e293b' }
  })) });
  if (url.pathname === '/palettes') return json({ palette_id: 'PAL-1' });
  if (url.pathname.startsWith('/projects') && method === 'POST') return json({ project: { ...body, id:'PRJ-000001', updated:Date.now(), created:Date.now() } });
  return json({ ok:true });
};
</script>`;
let legacyPayload = null;
const missingPendopo = [];
const html = render.stdout.replace(/http:(?:\\\/|\/){2}127\.0\.0\.1(?:\\\/|\/)/g, '/')
  .replace(/<link[^>]+(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/g, '')
  .replace('</head>', mock + '</head>');
const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.png':'image/png', '.webp':'image/webp' };
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname.startsWith('/audit-image/')) {
    const shape=pathname.split('/').pop().split('.')[0];
    const sizes={portrait:[600, 900], landscape:[960, 540], square:[700, 700]};
    const [w, h]=sizes[shape]||sizes.square;
    res.setHeader('Content-Type', 'image/svg+xml');
    return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><rect width="100%" height="100%" fill="#4174a8"/><circle cx="'+w/2+'" cy="'+h/2+'" r="70" fill="#f5ce54"/></svg>');
  }
  if (pathname === '/dashboard' || pathname === '/') {
    res.setHeader('Content-Type', 'text/html');
    const legacy = new URL(req.url, 'http://localhost').searchParams.has('legacy');
    const seed = legacy && legacyPayload ? `<script>
      const seedDraft = ${JSON.stringify(legacyPayload).replace(/</g, '\\u003c')};
      const savedDraft = fixtureDrafts.get(seedDraft.draft_id);
      const legacyDraft = savedDraft ? { ...savedDraft.payload, draft_id: savedDraft.draft_id, revision: savedDraft.revision } : seedDraft;
      window.UIGENESIS_DRAFTS = [legacyDraft];
      if (!savedDraft) fixtureDrafts.set(legacyDraft.draft_id, { draft_id: legacyDraft.draft_id, revision: 2, project_id: null, payload: legacyDraft });
    </script>` : '';
    let page = seed ? html.replace('<script src="/assets/js/dashboard.js', seed + '<script src="/assets/js/dashboard.js') : html;
    if (new URL(req.url, 'http://localhost').searchParams.has('legacy-preview')) {
      page = page.replace('/assets/js/mockups.js?', '/assets/js/mockups.js?legacy=1&');
    }
    if (process.env.AUDIT_ORIGINAL_HIT==='1') {
      page=page.replace('/assets/js/dashboard.js?', '/assets/js/dashboard.js?original-hit=1&');
    }
    return res.end(page);
  }
  const file = path.resolve(root, 'public', '.' + decodeURIComponent(pathname));
  if (!file.startsWith(path.join(root, 'public') + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    if (pathname.includes('pendoporasa')) missingPendopo.push(pathname);
    res.writeHead(404); return res.end();
  }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  if (pathname==='/assets/js/dashboard.js' && new URL(req.url, 'http://localhost').searchParams.has('original-hit')) {
    const original=fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const source=original.replace(
      'const photo = (event.detail ? canvasImageAt(target, root, event.clientX, event.clientY) : null) || canvasPhotoAt(target, root);\n      const element = photo ||',
      `const photo = target.ownerDocument.querySelector('#root[data-uigenesis-canvas]') ? target.closest('[role="img"],[style*="background-image"]') : null;
      const element = photo && isCanvasPhotoBlock(photo) ? photo :`);
    if(source===original) throw Error('Original selection branch was not reconstructed.');
    return res.end(source);
  }
  if (pathname === '/assets/js/dashboard.js' && process.env.LAYOUT_BASELINE === '1') {
    return res.end(fs.readFileSync(file, 'utf8').replace('          preservePendopoMenuPhotoFrames(doc);', ''));
  }
  if (pathname === '/assets/js/mockups.js' && new URL(req.url, 'http://localhost').searchParams.has('legacy')) {
    return res.end(fs.readFileSync(file, 'utf8').replace('const directory = template?.bundle || bundle;', 'const directory = bundle;'));
  }
  fs.createReadStream(file).pipe(res);
});
class CDP {
  constructor(url) {
    this.ws = new WebSocket(url); this.id = 0; this.pending = new Map(); this.errors = [];
    this.ready = new Promise((r, j) => { this.ws.onopen=r; this.ws.onerror=j; });
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id) { const p=this.pending.get(m.id); if (p) { this.pending.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); } }
      else if (m.method === 'Runtime.exceptionThrown') this.errors.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
      else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') this.errors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
    };
  }
  async send(method, params={}) {
    await this.ready; const id=++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, {resolve, reject}); this.ws.send(JSON.stringify({id, method, params}));
    });
  }
  async eval(expression) {
    const r=await this.send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});
    if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  click(s) { return this.eval(`document.querySelector(${JSON.stringify(s)}).click()`); }
  input(s, v) { return this.eval(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`); }
  async shot(name) {
    await sleep(250); const r=await this.send('Page.captureScreenshot', {format:'png'});
    fs.writeFileSync(path.join(shots, name+'.png'), Buffer.from(r.data, 'base64'));
  }
  async elementShot(name, selector) {
    const clip = await this.eval(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:1}})()`);
    const r=await this.send('Page.captureScreenshot', {format:'png', captureBeyondViewport:true, clip});
    fs.writeFileSync(path.join(shots, name+'.png'), Buffer.from(r.data, 'base64'));
  }
  async fullShot(name) {
    await sleep(250);
    const { cssContentSize: s } = await this.send('Page.getLayoutMetrics');
    const r=await this.send('Page.captureScreenshot', {format:'png', captureBeyondViewport:true,
      clip:{x:0, y:0, width:s.width, height:Math.min(s.height, 6000), scale:1}});
    fs.writeFileSync(path.join(shots, name+'.png'), Buffer.from(r.data, 'base64'));
  }
}
let browser, client;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  fs.mkdirSync(shots, {recursive:true});
  const profile=path.join(temp, 'chrome-profile');
  browser=spawn(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-proxy-server',
    '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const portFile=path.join(profile, 'DevToolsActivePort');
  await until(()=>fs.existsSync(portFile), 'Chrome startup');
  const port=fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  client=new CDP(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await client.send('Runtime.enable'); await client.send('Page.enable'); await client.send('Log.enable');
  await client.send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
  const base='http://127.0.0.1:'+server.address().port;

  const keys = ['fitness', 'saltbox', 'aurelia_finch', 'discover', 'lexa', 'mend', 'pendoporasa', 'hollr', 'velora', 'sehatprima', 'lantera', 'maribertemu', 'smacendikia', 'kindergarten'];
  const selectedKeys = process.env.AUDIT_KEYS ? process.env.AUDIT_KEYS.split(',') : keys;
  const phase = process.env.AUDIT_PHASE || 'before';
  const baselineResults = phase === 'after'
    ? JSON.parse(fs.readFileSync(path.join(shots, 'measurements-before.json'), 'utf8')) : [];
  const hitBaseline = phase === 'hit-after'
    ? JSON.parse(fs.readFileSync(path.join(shots, 'measurements-hit-before.json'), 'utf8')) : [];
  const results = [];
  function installAudit() {
    const frame = document.querySelector('#mockupSection iframe[data-bundled-template]');
    const doc = frame?.contentDocument || document;
    const root = frame ? doc.body : document.querySelector('#mockup');
    const win = doc.defaultView;
    if (!doc.getElementById('audit-stable-layout')) {
      const sheet=doc.createElement('style');sheet.id='audit-stable-layout';
      sheet.textContent='*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}';
      doc.head.append(sheet);
    }
    if (!doc.__auditPreventNavigation) {
      doc.addEventListener('click', event => event.preventDefault(), true);
      doc.__auditPreventNavigation = true;
    }
    const rect = el => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height].map(n=>Math.round(n*100)/100);
    };
    const style = el => win.getComputedStyle(el);
    const candidates = [...root.querySelectorAll('*')].filter(el => {
      const s=style(el), r=el.getBoundingClientRect();
      return r.width>1 && r.height>1 && s.visibility!=='hidden' && s.display!=='none' &&
        (el.tagName==='IMG' || s.backgroundImage.includes('url('));
    });
    const originals = candidates.map(el=>({src:el.getAttribute('src'), srcset:el.getAttribute('srcset'), style:el.getAttribute('style'),
      sources:el.parentElement?.tagName==='PICTURE' ? [...el.parentElement.querySelectorAll('source')].map(s=>s.getAttribute('srcset')) : []}));
    const restore = i => {
      const el=candidates[i], o=originals[i];
      for(const [attr, value] of [['src', o.src], ['srcset', o.srcset], ['style', o.style]]) {
        if(value===null) el.removeAttribute(attr); else el.setAttribute(attr, value);
      }
      if(el.parentElement?.tagName==='PICTURE') [...el.parentElement.querySelectorAll('source')].forEach((s, n)=>{
        if(o.sources[n]===null) s.removeAttribute('srcset'); else s.setAttribute('srcset', o.sources[n]);
      });
    };
    const describe = el => ({tag:el.tagName, class:el.className?.toString().slice(0, 140), source:el.tagName==='IMG'?'img':'background',
      fit:style(el).objectFit, backgroundSize:style(el).backgroundSize});
    const measure = el => {
      const card=el.closest('article,[data-card],[class*="card"],[class*="Card"]') || el.parentElement;
      const cr=rect(card);
      const relative = node => {const r=rect(node);return r ? [r[0]-cr[0], r[1]-cr[1], r[2], r[3]] : null;};
      const s=style(el);
      return {card:cr?.slice(2), image:relative(el), text:[...card.querySelectorAll('h1,h2,h3,h4,p,button')].slice(0, 12).map(relative),
        radius:s.borderRadius, fit:s.objectFit, backgroundSize:s.backgroundSize, aspect:s.aspectRatio,
        padding:s.padding, margin:s.margin};
    };
    const wait = ms => new Promise(r=>setTimeout(r, ms));
    const select = i => {
      const el=candidates[i];
      el.scrollIntoView({block:'center', behavior:'instant'});
      el.dispatchEvent(new win.MouseEvent('click', {bubbles:true, cancelable:true, view:win}));
      return doc.querySelector('.canvas-selected-element')===el && !document.querySelector('#canvasImageSourceField').hidden;
    };
    const setUrl = value => {
      const input=document.querySelector('#canvasImageSourceInput');
      input.value=value; input.dispatchEvent(new Event('input', {bubbles:true}));
    };
    const upload = async (w, h) => {
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#4174a8';ctx.fillRect(0, 0, w, h);
      const blob=await new Promise(r=>canvas.toBlob(r, 'image/png'));
      const transfer=new DataTransfer();transfer.items.add(new File([blob], 'audit.png', {type:'image/png'}));
      const input=document.querySelector('#canvasImageFileInput');input.files=transfer.files;
      input.dispatchEvent(new Event('change', {bubbles:true}));
    };
    const run = async (i, shape, method) => {
      const el=candidates[i], sizes={portrait:[600, 900], landscape:[960, 540], square:[700, 700]};
      restore(i);
      if(el.tagName==='IMG') {
        try { await el.decode(); } catch {}
      }
      await new Promise(r=>win.requestAnimationFrame(()=>win.requestAnimationFrame(r)));
      if(!select(i)) return {index:i, shape, method, problem:'selection', element:describe(el)};
      const before=measure(el), [w, h]=sizes[shape];
      const old=el.tagName==='IMG'?el.getAttribute('src'):style(el).backgroundImage;
      if(method==='url') setUrl(location.origin+'/audit-image/'+shape+'.svg');
      else await upload(w, h);
      let changed=false;
      for(let n=0;n<100;n++){
        const now=el.tagName==='IMG'?el.getAttribute('src'):style(el).backgroundImage;
        if(now!==old){changed=true;break;} await wait(30);
      }
      if(el.tagName==='IMG') {
        for(let n=0;n<100 && (!el.complete || !el.naturalWidth);n++) await wait(30);
      } else await wait(100);
      await new Promise(r=>win.requestAnimationFrame(()=>win.requestAnimationFrame(r)));
      const after=measure(el);
      const sourceVisible=el.tagName!=='IMG' || el.currentSrc===el.src;
      const same=(a, b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<=1:
        Array.isArray(a)&&Array.isArray(b)?a.length===b.length&&a.every((v, n)=>same(v, b[n])):a===b;
      // CSS aspect-ratio may become explicit and fill may become cover.
      // Compare the measured frame geometry, not those implementation values.
      const differences=Object.keys(before).filter(k=>!['fit', 'aspect'].includes(k) && !same(before[k], after[k]));
      const ratio=after.image[2]/after.image[3];
      const fit=el.tagName==='IMG'?after.fit:after.backgroundSize;
      const distorted=el.tagName==='IMG' ? fit==='fill' && Math.abs(ratio-w/h)>0.03 :
        fit==='100% 100%' && Math.abs(ratio-w/h)>0.03;
      return {index:i, shape, method, viewport:[win.innerWidth, win.innerHeight], element:describe(el), changed, sourceVisible, distorted, differences, before, after,
        problem:!changed||!sourceVisible?'source':differences.length?'geometry':distorted?'distortion':null};
    };
    window.imageAudit={candidates, restore, select, run, describe, measure, frame};
    return candidates.map(describe);
  }
  for(const key of selectedKeys) {
    try { await client.eval('sessionStorage.clear()'); } catch {}
    await client.send('Page.navigate', {url:base+'/dashboard?audit='+key+'#generator'});
    await until(()=>client.eval("location.search==="+JSON.stringify('?audit='+key)+" && document.readyState==='complete' && !!document.querySelector('[data-generation-mode=template]') && !document.querySelector('#methodSection').hidden"), 'dashboard '+key);
    await client.click('[data-generation-mode=template]');
    await until(()=>client.eval('!!document.querySelector("[data-use-template='+key+']")'), 'gallery '+key);
    await client.click('[data-use-template='+key+']');
    await client.input('#appNameInput', 'Audit '+key);
    await client.click('#recommendBtn');
    await until(()=>client.eval("!!document.querySelector('#mockupSection iframe[data-bundled-template],#mockupSection .mk-kindergarten') && (document.querySelector('#mockupSection iframe[data-bundled-template]')?.contentDocument?.body?.innerText.trim().length || document.querySelector('#mockupSection .mk-kindergarten'))"), 'render '+key);
    await client.click('#editMockupBtn');
    await until(()=>client.eval("!!document.querySelector('#mockupSection iframe[data-bundled-template]')?.contentDocument?.body?.__uigenesisCanvasEditor || !!document.querySelector('#mockup')?.__uigenesisCanvasEditor"), 'editor '+key);
    const result={key, modes:[]};
    let shotTaken=false;
    for(const mode of ['desktop', 'tablet', 'mobile']) {
      await client.click('#deviceSeg [data-device='+mode+']');
      await sleep(300);
      const inventory=await client.eval('('+installAudit.toString()+')()');
      const cases=[];
      if(process.env.AUDIT_HITTEST==='1') {
        for(let i=0;i<inventory.length;i++) {
          const hitResult=await client.eval(`(()=>{const a=imageAudit,e=a.candidates[${i}];
            const slide=e.closest('[data-slide]');if(slide) e.ownerDocument.querySelector('[data-slide-dot="'+slide.dataset.slide+'"]')?.click();
            e.scrollIntoView({block:'center',behavior:'instant'});
            const d=e.ownerDocument,r=e.getBoundingClientRect();let hitName='', selected=false;
            for(const [fx,fy] of [[.5,.5],[.15,.15],[.85,.15],[.15,.85],[.85,.85],[.5,.15],[.5,.85],[.15,.5],[.85,.5]]) {
              const x=r.x+r.width*fx,y=r.y+r.height*fy,hit=d.elementFromPoint(x,y);
              if(!hit) continue;
              if(!hitName) hitName=hit.tagName+'.'+(hit.className?.toString().slice(0,100)||'');
              if(hit.tagName==='IMG' && hit!==e) continue;
              const text=hit.closest('h1,h2,h3,h4,h5,h6,p,span,strong,b,button,a');
              if(hit!==e && text) {
                const tr=text.getBoundingClientRect();
                if(x>=tr.left && x<=tr.right && y>=tr.top && y<=tr.bottom) continue;
              }
              hit.dispatchEvent(new d.defaultView.MouseEvent('click',{bubbles:true,cancelable:true,detail:1,clientX:x,clientY:y}));
              if(d.querySelector('.canvas-selected-element')===e){selected=true;break;}
            }
            return {index:${i},element:a.describe(e),hit:hitName,selected,problem:selected?null:'hit-selection'};})()`);
          cases.push(hitResult);
          const priorHit=hitBaseline.find(t=>t.key===key)?.modes[0]?.cases.find(c=>c.problem);
          if(mode==='desktop' && !shotTaken && (phase==='hit-after' ? priorHit?.index===i : hitResult.problem)) {
            shotTaken=true;
            await client.eval("imageAudit.candidates["+i+"].scrollIntoView({block:'center',behavior:'instant'})");
            await client.shot(phase+'-'+key+'-selection');
          }
        }
        result.modes.push({mode, inventory, cases});
        continue;
      }
      for(let i=0;i<inventory.length;i++) {
        for(const shape of ['portrait', 'landscape', 'square']) for(const method of ['url', 'upload']) {
          const item=await client.eval('imageAudit.run('+i+','+JSON.stringify(shape)+','+JSON.stringify(method)+')');
          cases.push(item);
          const prior = baselineResults.find(t=>t.key===key)?.modes[0]?.cases.find(c=>c.problem);
          const capture = phase === 'after'
            ? mode==='desktop' && prior && i===prior.index && shape==='portrait' && method==='url'
            : Boolean(item.problem);
          if(capture && !shotTaken) {
            shotTaken=true;
            await client.eval("(()=>{const a=imageAudit;a.restore("+i+");a.frame?.scrollIntoView({block:'center',behavior:'instant'});a.candidates["+i+"].scrollIntoView({block:'center',behavior:'instant'});})()");
            await client.shot(phase+'-'+key+'-before');
            await client.eval('imageAudit.run('+i+','+JSON.stringify(shape)+','+JSON.stringify(method)+')');
            await client.shot(phase+'-'+key+'-after');
          }
        }
        await client.eval('imageAudit.restore('+i+')');
      }
      result.modes.push({mode, inventory, cases});
    }
    if(phase==='after' && result.modes.some(m=>m.cases.some(c=>c.changed && c.method==='upload'))) {
      try {
        await until(()=>client.eval("Array.from(fixtureDrafts.values()).some(d=>d.payload.state.type==="+JSON.stringify(key)+" && JSON.stringify(d.payload.state.customPages||{}).includes('data:image/png'))"), 'autosave '+key);
        const draft=await client.eval("Array.from(fixtureDrafts.values()).find(d=>d.payload.state.type==="+JSON.stringify(key)+" && JSON.stringify(d.payload.state.customPages||{}).includes('data:image/png'))");
        legacyPayload={...draft.payload, draft_id:draft.draft_id, revision:draft.revision};
        await client.send('Page.navigate', {url:base+'/dashboard?legacy=1#projects'});
        const resume='[data-workspace-action=continue][data-id="'+draft.draft_id+'"]';
        await until(()=>client.eval('!!document.querySelector('+JSON.stringify(resume)+')'), 'draft list '+key);
        const origin=await client.eval('performance.timeOrigin');
        await client.send('Page.reload');
        await until(()=>client.eval('performance.timeOrigin!=='+origin+' && document.readyState==="complete" && !!document.querySelector('+JSON.stringify(resume)+')'), 'refresh '+key);
        await client.click(resume);
        await until(()=>client.eval("(()=>{const m=document.querySelector('#mockup');const d=m?.querySelector('iframe[data-bundled-template]')?.contentDocument;return (d?.body?.innerHTML||m?.innerHTML||'').includes('data:image/png')})()"), 'restore '+key);
        result.draft={status:'LULUS', storage:'mock', refresh:true};
      } catch(error) { result.draft={status:'GAGAL', storage:'mock', error:error.message}; }
    } else result.draft={status:'TIDAK BERLAKU', reason:'Tidak ada gambar yang berhasil diunggah dalam pengujian.'};
    results.push(result);
    fs.writeFileSync(path.join(shots, 'measurements-'+phase+'.json'), JSON.stringify(results, null, 2));
    console.log(key, result.modes.map(m=>m.mode+':'+m.inventory.length+'/'+m.cases.filter(c=>c.problem).length).join(' '));
  }
})().catch(async e=>{console.error(e.stack);try{console.error('State', await client?.eval("JSON.stringify({flow:document.querySelector('#generatorFlow')?.className,frames:[...document.querySelectorAll('iframe')].filter(f=>f.dataset.bundledTemplate==='pendoporasa-preview').map(f=>({src:f.src,ready:f.contentDocument?.readyState,root:f.contentDocument?.querySelector('#root')?.outerHTML.slice(0,200)}))})"));}catch{} console.error('Browser errors', client?.errors?.filter(e=>!e.includes('ERR_NAME_NOT_RESOLVED')));process.exitCode=1;})
  .finally(async()=>{if(client){try{await client.send('Browser.close')}catch{} client.ws.close();} if(browser&&!browser.killed)browser.kill(); server.close(); await sleep(500); try{fs.rmSync(temp, {recursive:true, force:true, maxRetries:3});}catch{}});
