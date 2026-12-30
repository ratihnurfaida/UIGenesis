// Menguji alur integrasi dengan lingkungan terisolasi.
// Real Laravel endpoints and guarded MySQL. Run only via run-image-verification.ps1.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL, token = process.env.DRAFT_BROWSER_TOKEN, dir = process.env.DRAFT_TEST_DIR;
if (!dir || !token || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base || '') || process.env.IMAGE_TEST_INTEGRATION !== '1') throw Error('Guarded image environment required');
const out = path.resolve('docs/design-creation-refinement/image-integration-verification');
fs.mkdirSync(path.join(out, 'screenshots'), {recursive:true});
const fixtureDir = path.join(dir, 'image-fixtures'); fs.mkdirSync(fixtureDir, {recursive:true});
const sleep = ms => new Promise(r=>setTimeout(r, ms));
async function until(fn, label, ms=25000) { const end=Date.now()+ms; while(Date.now()<end){try{const v=await fn();if(v)return v;}catch{} await sleep(100);} throw Error('Timeout '+label); }
let chrome, ws;
const report={environment:'Laravel + isolated MySQL; real upload endpoint; local image URLs; no AI service', templates:[], validation:[]};
const runName=['retest', 'final', 'check', 'restore', 'restore2', 'restore3'].includes(process.env.IMAGE_TEST_RUN)?`results-${process.env.IMAGE_TEST_RUN}.json`:'results.json';
const write=()=>fs.writeFileSync(path.join(out, runName), JSON.stringify(report, null, 2));
(async()=>{
  const profile=path.join(dir, 'image-browser-'+Date.now());
  chrome=spawn(process.env.DRAFT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(), 'Chrome');
  const endpoint='http://127.0.0.1:'+port;
  const targets=await(await fetch(endpoint+'/json/list')).json();
  let target=targets.find(t=>t.type==='page');
  ws=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();
  const onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(m.method==='Page.javascriptDialogOpening'){void send('Page.handleJavaScriptDialog', {accept:true}).catch(()=>{});return;}if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  ws.onmessage=onmessage;
  const send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id;const timer=setTimeout(()=>{pending.delete(n);reject(Error('CDP '+method));}, 30000);pending.set(n, {resolve, reject, timer});ws.send(JSON.stringify({id:n, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const click=s=>ev('document.querySelector('+JSON.stringify(s)+').click()');
  const nav=url=>send('Page.navigate', {url:base+url});
  const shot=async name=>{await sleep(250);const r=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(out, 'screenshots', name+'.png'), Buffer.from(r.data, 'base64'));};
  await send('Page.enable');await send('Network.enable');await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Network.setExtraHTTPHeaders', {headers:{'X-Draft-Test-Token':token}});
  await send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
  await nav('/__draft_test/login');
  await until(()=>ev('document.readyState==="complete" && !!window.UIGDraftSync && !!document.querySelector("[data-generation-mode=template]")'), 'login');
  // Produce genuine encoded images in the browser, then serve only these synthetic files.
  const shapes={portrait:[240, 360], landscape:[480, 270], square:[320, 320]};
  for(const [shape, [w, h]] of Object.entries(shapes)) for(const [ext, mime] of Object.entries({png:'image/png', jpg:'image/jpeg', webp:'image/webp'})) {
    const data=await ev(`(()=>{const c=document.createElement('canvas');c.width=${w};c.height=${h};const x=c.getContext('2d');x.fillStyle='#4174a8';x.fillRect(0,0,c.width,c.height);x.fillStyle='#edb552';x.fillRect(12,12,${Math.round(w/3)},${Math.round(h/3)});return c.toDataURL('${mime}',.85).split(',')[1];})()`);
    fs.writeFileSync(path.join(fixtureDir, shape+'.'+ext), Buffer.from(data, 'base64'));
  }
  // Exercise actual server validation, including files that bypass client checks.
  for(const [name, bytes, mime, expected] of (process.env.IMAGE_TEST_RUN?.startsWith('restore')?[]:[
    ['png', fs.readFileSync(path.join(fixtureDir, 'square.png')), 'image/png', 201],
    ['jpg', fs.readFileSync(path.join(fixtureDir, 'square.jpg')), 'image/jpeg', 201],
    ['webp', fs.readFileSync(path.join(fixtureDir, 'square.webp')), 'image/webp', 201],
    ['oversize', Buffer.concat([fs.readFileSync(path.join(fixtureDir, 'square.png')), Buffer.alloc(4*1024*1024)]), 'image/png', 422],
    ['unsupported', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'), 'image/svg+xml', 422]])) {
    const encoded=(name==='oversize'?fs.readFileSync(path.join(fixtureDir, 'square.png')):bytes).toString('base64');
    const actual=await ev(`(async()=>{const bytes=Uint8Array.from(atob(${JSON.stringify(encoded)}),c=>c.charCodeAt(0));const f=new FormData();f.append('image',new Blob([bytes,${name==='oversize'?'new Uint8Array(4*1024*1024)':'new Uint8Array(0)'}],{type:${JSON.stringify(mime)}}),${JSON.stringify(name+'.'+({jpg:'jpg',webp:'webp',unsupported:'svg'}[name]||'png'))});const r=await fetch('/user-assets/images',{method:'POST',headers:{Accept:'application/json','X-CSRF-TOKEN':document.querySelector('meta[name=csrf-token]').content},body:f});return r.status;})()`);
    report.validation.push({name, expected, actual, status:actual===expected?'PASS':'FAIL'});write();
  }
  const allKeys=['fitness', 'saltbox', 'aurelia_finch', 'discover', 'lexa', 'mend', 'pendoporasa', 'hollr', 'velora', 'sehatprima', 'lantera', 'maribertemu', 'smacendikia', 'kindergarten'];
  const keys=process.env.IMAGE_TEST_KEYS ? process.env.IMAGE_TEST_KEYS.split(',').filter(k=>allKeys.includes(k)) : allKeys;
  const runs=keys.flatMap(key=>process.env.IMAGE_TEST_RUN?.startsWith('restore')
    ? [{key, mode:'desktop', method:'upload'}]
    : process.env.IMAGE_TEST_RUN==='check'
    ? [{key, mode:key==='maribertemu'?'mobile':'desktop', method:'url'}]
    : process.env.IMAGE_TEST_RUN==='final'
    ? ['desktop', 'tablet', 'mobile'].flatMap(mode=>['url', 'upload'].map(method=>({key, mode, method})))
    : [{key}]);
  for(const run of runs) {
    const {key}=run;
    if(report.templates.length) {
      ws.close(); await fetch(endpoint+'/json/close/'+target.id);
      target=await(await fetch(endpoint+'/json/new?about:blank', {method:'PUT'})).json();
      ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});ws.onmessage=onmessage;
      await send('Page.enable');await send('Network.enable');await send('Network.setBlockedURLs', {urls:['https://*']});
      await send('Network.setExtraHTTPHeaders', {headers:{'X-Draft-Test-Token':token}});
      await send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
    }
    const entry={key, ...(run.mode?{independentCase:run.mode+'-'+run.method}:{}), cases:[]};report.templates.push(entry);
    try {
      await nav('/dashboard?image-test='+key+'#generator');
      await until(()=>ev(`location.search==='?image-test=${key}' && document.readyState==='complete' && !!document.querySelector('[data-generation-mode=template]') && !document.querySelector('#methodSection').hidden`), 'dashboard '+key);
      await ev(`(()=>{const original=window.fetch.bind(window);window.__imageRequests=[];window.fetch=async(...args)=>{const r=await original(...args);const p=String(args[0]);if((p.includes('/user-drafts')||p.includes('/user-assets/images')) && args[1]?.method && r.ok){const j=await r.clone().json().catch(()=>({}));window.__imageRequests.push({path:p,method:args[1].method,status:r.status,id:j.draft_id,url:j.url,body:typeof args[1].body==='string'?args[1].body:''});if(j.draft_id)window.__imageDraftId=j.draft_id;}return r;};})()`);
      await click('[data-generation-mode=template]');
      await until(()=>ev(`!!document.querySelector('[data-use-template=${key}]')`), 'gallery');
      await click('[data-use-template='+key+']');
      await ev(`(()=>{const e=document.querySelector('#appNameInput');e.value=${JSON.stringify('Uji gambar '+key)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
      await click('#recommendBtn');
      await until(()=>ev(`document.querySelector('#generatorFlow').classList.contains('stage-mockup') && !!document.querySelector('#mockup')`), 'preview');
      await click('#editMockupBtn');
      await until(()=>ev(`!!document.querySelector('#mockup iframe[data-bundled-template]')?.contentDocument?.body?.__uigenesisCanvasEditor || !!document.querySelector('#mockup').__uigenesisCanvasEditor`), 'editor');
      let baseline;
      if(process.env.IMAGE_TEST_RUN==='check') {
        await until(()=>ev(`window.__imageRequests.some(r=>r.path.includes('/user-drafts') && r.body.includes('"flowStep":"edit"'))`), 'edit autosave', 60000);
        baseline=await ev(`(async()=>{const r=await fetch('/user-drafts/'+window.__imageDraftId,{headers:{Accept:'application/json'}});const p=(await r.json()).draft.payload;return {colors:p.state.colors,type:p.state.type,brand:p.state.brand,template:p.state.selectedTemplateKey,brief:p.appBrief};})()`);
      }
      for(const [mi, mode] of ['desktop', 'tablet', 'mobile'].entries()) {
        if(run.mode && run.mode!==mode)continue;
        await click('#deviceSeg [data-device='+mode+']'); await sleep(900); // fitPreview runs again after the 420 ms transition.
        const inventoryExpression=`(()=>{const f=document.querySelector('#mockup iframe[data-bundled-template]'),d=f?.contentDocument||document,root=f?d.body:document.querySelector('#mockup'),w=d.defaultView;if(!root)return 0;const a=[...root.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect(),s=w.getComputedStyle(e);return r.width>4&&r.height>4&&s.display!=='none'&&s.visibility!=='hidden'&&(e.tagName==='IMG'||s.backgroundImage.includes('url('));});a.sort((x,y)=>Number(!!y.closest('article,[data-card],[class*="card"],[class*="Card"]'))-Number(!!x.closest('article,[data-card],[class*="card"],[class*="Card"]')));window.__imageCandidates=a;return a.length;})()`;
        let inv=await ev(inventoryExpression);
        if(!inv) {
          const pages=await ev(`Array.from(document.querySelectorAll('#prototypePages [data-prototype-page]')).map(b=>b.dataset.prototypePage)`);
          for(const page of pages) {
            await ev(`Array.from(document.querySelectorAll('#prototypePages [data-prototype-page]')).find(b=>b.dataset.prototypePage===${JSON.stringify(page)})?.click()`);
            await sleep(900); inv=await ev(inventoryExpression); if(inv)break;
          }
        }
        if(!inv) {entry.cases.push({mode, status:'NOT TESTED', reason:'No editable image found on scanned template pages'});continue;}
        for(const [method, si] of [['url', mi], ['upload', (mi+1)%3]]) {
          if(run.method && run.method!==method)continue;
          const shape=Object.keys(shapes)[si], ext=['png', 'jpg', 'webp'][(si+(method==='upload'?1:0))%3];
          const result={mode, method, shape, format:ext, expected:'Image changes; frame and card remain stable; URL persists in MySQL draft and reopens', status:'FAIL'};
          entry.cases.push(result);
          try {
            const setup=await ev(`(()=>{const e=window.__imageCandidates[0],d=e.ownerDocument,w=d.defaultView;const root=e.closest('article,[data-card],[class*="card"],[class*="Card"]')||e.parentElement;const rect=n=>{let x=0,y=0;for(let k=n;k;k=k.offsetParent){x+=k.offsetLeft||0;y+=k.offsetTop||0;}return [x,y,n.offsetWidth,n.offsetHeight]};const measure=()=>{const r=rect(root),i=rect(e),s=w.getComputedStyle(e);return {card:r.slice(2),image:[i[0]-r[0],i[1]-r[1],i[2],i[3]],text:[...root.querySelectorAll('h1,h2,h3,h4,p,button')].slice(0,8).map(n=>{const t=rect(n);return [t[0]-r[0],t[1]-r[1],t[2],t[3]]}),radius:s.borderRadius,fit:s.objectFit,backgroundSize:s.backgroundSize,padding:s.padding,margin:s.margin}};window.__imageMeasure=measure;window.__imageTarget=e;e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,view:w}));return {selected:e.classList.contains('canvas-selected-element'),measure:measure(),tag:e.tagName};})()`);
            assert.ok(setup.selected, 'Image selection failed'); result.before=setup.measure;result.element=setup.tag;
            if(mi===0 && method==='url' && ['pendoporasa', 'lantera'].includes(key)) {
              await ev('window.__imageTarget.scrollIntoView({block:"center",behavior:"instant"})'); await shot(key+'-before');
            }
            const url=base+'/__draft_test/images/'+shape+'.'+ext;
            if(method==='url') await ev(`(()=>{const e=document.querySelector('#canvasImageSourceInput');e.value=${JSON.stringify(url)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
            else await ev(`(async()=>{const blob=await(await fetch(${JSON.stringify(url)})).blob();const dt=new DataTransfer();dt.items.add(new File([blob],${JSON.stringify(shape+'.'+ext)},{type:blob.type}));const e=document.querySelector('#canvasImageFileInput');e.files=dt.files;e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
            const source=await until(()=>ev(`(()=>{const e=window.__imageTarget,s=e.ownerDocument.defaultView.getComputedStyle(e);const v=e.tagName==='IMG'?e.getAttribute('src'):s.backgroundImage;return ${method==='url'?`v.includes(${JSON.stringify(url)})`:`window.__imageRequests.some(r=>r.path.includes('/user-assets/images')&&r.url&&v.includes(r.url))`}?${method==='url'?JSON.stringify(url):`window.__imageRequests.filter(r=>r.path.includes('/user-assets/images')&&r.url&&v.includes(r.url)).at(-1).url`}:null;})()`), 'source');
            result.source=source;
            await ev(`(async()=>{const im=new Image();im.src=${JSON.stringify(source)};await im.decode();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));})()`);
            result.after=await ev('window.__imageMeasure()');
            const compare=(a, b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<=2:Array.isArray(a)&&Array.isArray(b)?a.length===b.length&&a.every((v, i)=>compare(v, b[i])):a===b;
            for(const prop of ['card', 'image', 'text', 'radius', 'padding', 'margin']) assert.ok(compare(result.before[prop], result.after[prop]), 'Geometry '+prop);
            assert.ok(setup.tag==='IMG'?result.after.fit!=='fill':!result.after.backgroundSize.startsWith('100% 100%'), 'Image distortion');
            await until(()=>ev(`window.__imageRequests.some(r=>r.path.includes('/user-drafts') && r.body.includes(${JSON.stringify(source)}))`), 'autosave response', 60000);
            const saved=await ev(`(async()=>{const r=await fetch('/user-drafts/'+window.__imageDraftId,{headers:{Accept:'application/json'}});if(!r.ok)throw Error('Draft GET '+r.status);const d=(await r.json()).draft;if(!JSON.stringify(d.payload).includes(${JSON.stringify(source)}))throw Error('Image absent from MySQL draft');return {id:d.draft_id,revision:d.revision};})()`);
            if(baseline) {
              const after=await ev(`(async()=>{const r=await fetch('/user-drafts/'+window.__imageDraftId,{headers:{Accept:'application/json'}});const p=(await r.json()).draft.payload;return {colors:p.state.colors,type:p.state.type,brand:p.state.brand,template:p.state.selectedTemplateKey,brief:p.appBrief};})()`);
              assert.deepEqual(after, baseline, 'Unrelated draft fields changed');result.otherFields='PASS';
            }
            result.draft=saved;result.status='PASS';
            if(mi===0 && method==='url' && ['pendoporasa', 'lantera'].includes(key)) await shot(key+'-after');
          } catch(e) {
            result.error=e.message;
            if(e.message.includes('MySQL autosave')) {
              result.diagnostics=await ev(`(async()=>{const id=window.__imageDraftId;const r=id?await fetch('/user-drafts/'+id,{headers:{Accept:'application/json'}}):null;const d=r?.ok?(await r.json()).draft:null;return {id,status:document.querySelector('#draftSaveStatus')?.textContent,requests:window.__imageRequests.slice(-12),revision:d?.revision,contains:!!d&&JSON.stringify(d.payload).includes(${JSON.stringify(result.source||'__missing__')})};})()` ).catch(()=>null);
            }
          }
          write();
        }
      }
      const last=entry.cases.filter(c=>c.status==='PASS').at(-1);
      if(last) {
        await nav('/dashboard?image-resume='+key+'#projects');
        const selector='[data-workspace-action=continue][data-id="'+last.draft.id+'"]';
        await until(()=>ev('!!document.querySelector('+JSON.stringify(selector)+')'), 'dashboard draft');
        const origin=await ev('performance.timeOrigin'); await send('Page.reload');
        await until(()=>ev('performance.timeOrigin!=='+origin+' && document.readyState==="complete" && !!document.querySelector('+JSON.stringify(selector)+')'), 'dashboard refresh');
        await click(selector);
        const restored=await until(()=>ev(`(()=>{const f=document.querySelector('#mockup iframe[data-bundled-template]'),d=f?.contentDocument||document,root=f?d.body:document.querySelector('#mockup');return !!root&&root.innerHTML.includes(${JSON.stringify(last.source)});})()`), 'restored image');
        entry.restore={status:restored?'PASS':'FAIL'};
        if(process.env.IMAGE_TEST_RUN?.startsWith('restore')) {
          const decoded=await ev(`(async()=>{const f=document.querySelector('#mockup iframe[data-bundled-template]'),d=f?.contentDocument||document,root=f?d.body:document.querySelector('#mockup'),w=d.defaultView;const url=${JSON.stringify(last.source)};const el=[...root.querySelectorAll('*')].find(e=>e.tagName==='IMG'?e.getAttribute('src')===url:w.getComputedStyle(e).backgroundImage.includes(url));if(!el)throw Error('Restored image element missing');el.scrollIntoView({block:'center',behavior:'instant'});const im=el.tagName==='IMG'?el:new w.Image();if(el.tagName==='IMG')im.loading='eager';else im.src=url;await im.decode();return {width:im.naturalWidth,height:im.naturalHeight};})()`);
          assert.ok(decoded.width>0&&decoded.height>0, 'Restored image failed to decode');entry.restore.decoded=decoded;
          await shot(key+'-reopened');
        }
        if(key==='pendoporasa'||key==='lantera')await shot(key+'-restored');
      }
    } catch(e) {entry.error=e.message;}
    write();console.log(key, entry.cases.map(c=>c.status).join(','), entry.restore?.status||entry.error||'');
  }
  const failed=report.validation.some(x=>x.status==='FAIL')||report.templates.some(t=>t.error||t.restore?.status==='FAIL'||t.cases.some(c=>c.status==='FAIL'));
  if(failed)process.exitCode=1;
})().catch(e=>{report.fatal=e.message;write();console.error(e.message);process.exitCode=1;}).finally(()=>{ws?.close();chrome?.kill();});
