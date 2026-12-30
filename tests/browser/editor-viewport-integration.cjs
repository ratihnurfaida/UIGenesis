// Menguji alur integrasi dengan lingkungan terisolasi.
// Guarded Laravel/MySQL browser verification through run-editor-viewport-verification.ps1.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const base=process.env.DRAFT_BROWSER_URL, token=process.env.DRAFT_BROWSER_TOKEN, dir=process.env.DRAFT_TEST_DIR;
if(!dir||!token||!/^http:\/\/127\.0\.0\.1:\d+$/.test(base||'')||process.env.IMAGE_TEST_INTEGRATION!=='1')throw Error('Guarded environment required');
const baseline=process.env.EDITOR_UI_BASELINE==='1';
const out=path.resolve(process.env.UIG_FINAL_REPORT_DIR||process.env.EDITOR_VIEWPORT_REPORT_DIR||'docs/design-editor-refinement/editor-history/ui-refinement');
fs.mkdirSync(path.join(out, 'screenshots'), {recursive:true});
const report={environment:'Laravel + isolated MySQL, Chrome', cases:[]};
const write=()=>fs.writeFileSync(path.join(out, process.env.EDITOR_SELECTION_BASELINE==='1'?'baseline-selection.json':baseline?'baseline.json':'results.json'), JSON.stringify(report, null, 2));
const sleep=ms=>new Promise(r=>setTimeout(r, ms));
async function until(fn, label, ms=40000){const end=Date.now()+ms;while(Date.now()<end){try{const v=await fn();if(v)return v;}catch{}await sleep(100);}throw Error('Timeout: '+label);}
let chrome, ws;
(async()=>{
  const profile=path.join(dir, 'editor-viewport-'+Date.now());
  let chromeDiagnostic='';
  chrome=spawn(process.env.DRAFT_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking', ...(process.env.UIG_FINAL_MODE==='export'?['--allow-file-access-from-files']:[]), '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:['ignore', 'ignore', 'pipe']});
  chrome.stderr.on('data', chunk=>{chromeDiagnostic=(chromeDiagnostic+chunk.toString()).slice(-2000);});
  chrome.on('error', error=>{chromeDiagnostic=error.message;});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim() ||
    (()=>{throw Error('No port');})(), 'Chrome', 40000).catch(error=>{throw Error(error.message+'; '+chromeDiagnostic+'; exit '+chrome.exitCode);});
  const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();
  const send=(method, params={})=>new Promise((resolve, reject)=>{const n=++id, timer=setTimeout(()=>{pending.delete(n);reject(Error(method));}, method==='Runtime.evaluate'?120000:30000);pending.set(n, {resolve, reject, timer});ws.send(JSON.stringify({id:n, method, params}));});
  const networkRequests=new Map(), networkErrors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);
    if(process.env.UIG_FINAL_MODE==='catalog'){
      if(m.method==='Network.requestWillBeSent')networkRequests.set(m.params.requestId, m.params.request.url);
      if(m.method==='Network.responseReceived'&&m.params.response.status>=400)networkErrors.push({url:m.params.response.url, status:m.params.response.status});
      if(m.method==='Network.loadingFailed'&&!m.params.blockedReason){const url=networkRequests.get(m.params.requestId);if(url)networkErrors.push({url, error:m.params.errorText});}
    }
    if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const click=s=>ev('document.querySelector('+JSON.stringify(s)+').click()');
  const input=(s, v)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  const nav=s=>send('Page.navigate', {url:base+s});
  const size=(width, height)=>send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:1, mobile:false});
  const shot=async name=>{await sleep(200);const r=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(out, 'screenshots', name+'.png'), Buffer.from(r.data, 'base64'));};
  const ready=()=>until(()=>ev(`(()=>{const f=document.querySelector('#mockup iframe[data-bundled-template]');return !!(f?.contentDocument?.body?.__uigenesisCanvasEditor||document.querySelector('#mockup')?.__uigenesisCanvasEditor);})()`), 'editor');
  const test=async(name, fn)=>{try{const details=await fn();report.cases.push({name, status:details?.status||(details?.review?'PARTIAL':'PASS'), details});}catch(e){report.cases.push({name, status:'FAIL', error:e.message});console.error(name, e.message);}write();};
  const canvas=expr=>ev(`(()=>{const f=document.querySelector('#mockup iframe[data-bundled-template]'),d=f?.contentDocument||document,w=d.defaultView,root=f?d.body:document.querySelector('#mockup');return (${expr});})()`);
  const measure=()=>canvas(`({windowY:window.parent.scrollY,screen:document.querySelector('.device-screen').scrollTop,frame:w.scrollY,screenMax:document.querySelector('.device-screen').scrollHeight-document.querySelector('.device-screen').clientHeight})`);
  await send('Page.enable');await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Network.setExtraHTTPHeaders', {headers:{'X-Draft-Test-Token':token}});
  await size(1440, 900);await nav('/__draft_test/login');
  await until(()=>ev('document.readyState==="complete" && !!window.UIGDraftSync'), 'login');
  await nav('/dashboard?viewport-test=1#generator');
  await until(()=>ev('document.readyState==="complete" && !!document.querySelector("[data-generation-mode=template]") && !document.querySelector("#methodSection").hidden'), 'dashboard');
  await ev(`(()=>{const f=window.fetch.bind(window);window.__saved=[];window.fetch=async(...a)=>{const r=await f(...a);if(String(a[0]).includes('/user-drafts')&&a[1]?.method&&r.ok){const j=await r.clone().json().catch(()=>({}));window.__saved.push({id:j.draft_id,body:typeof a[1].body==='string'?a[1].body:''});}return r;};})()`);
  if(process.env.UIG_FINAL_MODE==='catalog'){
    await require('./editor-final-catalog.cjs')({ev, test, until, sleep, assert, networkErrors});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  if(process.env.UIG_FINAL_MODE==='editor'){
    await require('./editor-final-interactions.cjs')({ev, click, input, canvas, test, shot, ready, sleep, assert, nav, until});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  const initialTemplate=process.env.EDITOR_SELECTION_TEST==='1'?'lantera':'pendoporasa';
  await click('[data-generation-mode=template]');await until(()=>ev('!!document.querySelector("[data-use-template='+initialTemplate+']")'), 'gallery');
  await click('[data-use-template='+initialTemplate+']');await input('#appNameInput', 'Uji viewport editor');
  await click('#recommendBtn');await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'preview');
  await click('#editMockupBtn');await ready();
  if(process.env.UIG_FINAL_MODE==='export'){
    await require('./editor-final-export.cjs')({ev, click, input, canvas, test, shot, ready, sleep, assert, send, nav, until, base, dir, out});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  if(process.env.EDITOR_DIALOG_STANDARD_TEST==='1'){
    await require('./editor-dialog-standard-scenarios.cjs')({ev, click, canvas, test, shot, ready, sleep, assert, send, nav, input, until});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  if(process.env.EDITOR_SELECTION_TEST==='1'){
    await require('./editor-selection-scenarios.cjs')({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  if(process.env.EDITOR_CARD_BALANCE_TEST==='1'){
    await require('./editor-card-balance-scenarios.cjs')({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  if(process.env.EDITOR_DELETION_TEST==='1'){
    await require('./editor-deletion-scenarios.cjs')({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  if(process.env.EDITOR_RESPONSIVE_TEST==='1'){
    await require('./editor-responsive-scenarios.cjs')({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send, out});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  if(process.env.EDITOR_AUTOSCROLL_TEST==='1'){
    await require('./editor-autoscroll-scenarios.cjs')({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  if(process.env.EDITOR_HYBRID_TEST==='1'){
    await require('./editor-hybrid-scenarios.cjs')({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send});
    write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;return;
  }
  if(baseline){
    await ev(`(()=>{const s=document.querySelector('.device-screen');s.scrollIntoView({block:'center'});s.scrollTop=(s.scrollHeight-s.clientHeight)*.7;})()`);await sleep(300);
    const before=await measure();await shot('before-toolbar');
    await canvas(`(()=>{const e=[...root.querySelectorAll('h2,p')].find(x=>x.getBoundingClientRect().top>500)||root.querySelector('h1');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return true;})()`);
    await input('#canvasTextInput', 'Teks sebelum perbaikan');await click('#editorUndoBtn');await ready();await sleep(300);
    report.before=before;report.after=await measure();await shot('before-undo-reset');write();return;
  }
  const place=async fraction=>{
    await ev(`(()=>{const s=document.querySelector('.device-screen');s.scrollIntoView({block:'center',behavior:'instant'});s.scrollTop=(s.scrollHeight-s.clientHeight)*${fraction};})()`);
    await sleep(200);
  };
  const selectAt=async(selector, fraction)=>canvas(`(()=>{const all=[...root.querySelectorAll(${JSON.stringify(selector)})].filter(e=>{const r=e.getBoundingClientRect();return r.width>5&&r.height>5;});if(!all.length)throw Error('No element');const height=Math.max(root.scrollHeight,1);const e=all.sort((a,b)=>Math.abs((a.getBoundingClientRect().top+w.scrollY)/height-${fraction})-Math.abs((b.getBoundingClientRect().top+w.scrollY)/height-${fraction}))[0];e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));const chosen=root.querySelector('.canvas-selected-element');return {id:chosen?.getAttribute('data-uig-editor-id'),tag:chosen?.tagName,text:chosen?.textContent};})()`);
  const close=(a, b)=>Math.abs(a-b)<=5;
  const checkViewport=async(before, selected)=>{
    await ready();await sleep(300);const after=await measure();
    assert.ok(close(before.screen, after.screen), 'Preview scroll '+JSON.stringify({before, after}));
    assert.ok(close(before.windowY, after.windowY), 'Window scroll '+JSON.stringify({before, after}));
    assert.ok(close(before.frame, after.frame), 'Frame scroll '+JSON.stringify({before, after}));
    assert.ok(selected?.id, 'Selection identity missing');
    assert.equal(await canvas('root.querySelector(".canvas-selected-element")?.getAttribute("data-uig-editor-id")'), selected.id, 'Selection lost');
    return after;
  };
  for(const [name, fraction, kind] of [['Atas', .02, 'text'], ['Tengah', .5, 'image'], ['Bawah', .9, 'color'], ['Drag', .65, 'drag'], ['Drag ulang', .6, 'drag'], ['Drag ketiga', .7, 'drag']]){
    await test(name+' — posisi dan pilihan saat Undo/Redo', async()=>{
      await place(fraction);
      let selected=kind==='drag'?null:await selectAt(kind==='image'?'img':'h1,h2,h3,p', fraction);
      if(kind==='text')await input('#canvasTextInput', (await ev('document.querySelector("#canvasTextInput").value'))+' uji');
      if(kind==='image')await input('#canvasImageSourceInput', base+'/assets/template-sites/pendoporasa-preview/dist/src/assets/images/hero_pendopo_nusantara_feast_1797255015446.jpg?viewport=1');
      if(kind==='color')await input('#canvasTextColorInput', '#345678');
      if(kind==='drag'){
        selected=await canvas(`(()=>{const all=[...root.querySelectorAll('article')].filter(e=>e.nextElementSibling?.matches('article')&&e.getBoundingClientRect().height>5);
          const e=all.sort((a,b)=>Math.abs((a.getBoundingClientRect().top+w.scrollY)/root.scrollHeight-${fraction})-Math.abs((b.getBoundingClientRect().top+w.scrollY)/root.scrollHeight-${fraction}))[0];
          if(!e)throw Error('No movable card');const next=e.nextElementSibling;
          e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
          root.ownerDocument.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',shiftKey:true,bubbles:true}));
          const chosen=root.querySelector('.canvas-selected-element');return {id:chosen?.getAttribute('data-uig-editor-id'),moved:e.previousElementSibling===next};})()`);
        assert.ok(selected.moved, 'Drag did not move an element');
      }
      await place(fraction);const before=await measure();
      if(name==='Tengah')await shot('after-fix-before-undo');
      await click('#editorUndoBtn');const undone=await checkViewport(before, selected);
      if(name==='Tengah')await shot('after-fix-undo');
      await click('#editorRedoBtn');const redone=await checkViewport(before, selected);
      if(name==='Tengah')await shot('after-middle-redo');
      return {before, undone, redone};
    });
  }
  await test('Klik Undo/Redo berulang tanpa loncatan viewport', async()=>{
    await place(.7);
    await selectAt('h2,h3,p', .7);
    await input('#canvasTextInput', 'Uji posisi scroll berulang');
    await place(.7);
    const result=await ev(`(async()=>{
      const screen=document.querySelector('.device-screen'), frame=document.querySelector('#mockup iframe[data-bundled-template]');
      const measure=()=>({windowY:scrollY,screen:screen.scrollTop,frame:frame?.contentWindow?.scrollY||0,
        sameFrame:document.querySelector('#mockup iframe[data-bundled-template]')===frame});
      const samples=[measure()];
      for(let i=0;i<4;i++){
        document.querySelector('#editorUndoBtn').click();
        await new Promise(requestAnimationFrame);samples.push(measure());
        document.querySelector('#editorRedoBtn').click();
        await new Promise(requestAnimationFrame);samples.push(measure());
      }
      await new Promise(requestAnimationFrame);samples.push(measure());
      return samples;
    })()`);
    for(const sample of result){
      assert.ok(sample.sameFrame, 'Iframe was replaced');
      for(const key of ['windowY', 'screen', 'frame']) assert.ok(close(sample[key], result[0][key]), key+' jumped '+JSON.stringify(result));
    }
    return result;
  });
  await test('Scroll iframe pada viewport terbatas', async()=>{
    await ev(`(()=>{const s=document.createElement('style');s.id='test-frame-height';s.textContent='#mockup iframe[data-bundled-template]{height:450px!important}';document.head.append(s);
      const apply=()=>{const d=document.querySelector('#mockup iframe[data-bundled-template]')?.contentDocument;if(!d)return;d.documentElement.style.setProperty('overflow','auto','important');d.body?.style.setProperty('overflow','visible','important');};
      window.__frameTestLoad=e=>{if(e.target.matches?.('#mockup iframe[data-bundled-template]'))apply();};document.addEventListener('load',window.__frameTestLoad,true);apply();})()`);
    try {
      await place(.5);
      await canvas(`(()=>{w.scrollTo({top:500,behavior:'instant'});return true;})()`);
      const selected=await selectAt('h2,h3,p', .4);
      await input('#canvasTextColorInput', '#6789ab');const before=await measure();
      assert.ok(before.frame>0, 'Iframe must be scrolled');
      await click('#editorUndoBtn');const undone=await checkViewport(before, selected);
      await click('#editorRedoBtn');const redone=await checkViewport(before, selected);
      return {before, undone, redone};
    } finally { await ev('document.querySelector("#test-frame-height").remove();document.removeEventListener("load",window.__frameTestLoad,true);'); }
  });
  await test('Lintas halaman dan posisi tersimpan', async()=>{
    const pages=await ev('[...document.querySelectorAll("#prototypePages button")].map(b=>b.dataset.prototypePage)');
    const go=p=>ev(`[...document.querySelectorAll('#prototypePages button')].find(b=>b.dataset.prototypePage===${JSON.stringify(p)}).click()`);
    await place(.6);const first=await measure();await go(pages[1]);await ready();await place(.4);
    await selectAt('h1,h2,p', .4);await input('#canvasTextInput', 'Halaman kedua viewport');
    await click('#editorUndoBtn');await ready();await sleep(300);const second=await measure();
    await go(pages[0]);await ready();await sleep(300);
    await place(.55);const beforeRedo=await measure();
    await click('#editorRedoBtn');await ready();await sleep(300);
    assert.equal(await ev('document.querySelector("#prototypePages .active").dataset.prototypePage'), pages[1]);
    const restored=await measure();assert.ok(close(Math.min(beforeRedo.screen, restored.screenMax), restored.screen), 'Cross-page preview '+JSON.stringify({beforeRedo, restored}));
    assert.ok(close(beforeRedo.windowY, restored.windowY), 'Cross-page window');
    return {first, second, beforeRedo, restored};
  });
  await test('Toolbar responsif dan tombol', async()=>{
    const widths=[];
    for(const [width, height] of [[1440, 900], [1024, 768], [768, 900], [390, 844], [320, 740]]){
      await size(width, height);await sleep(500);
      const layout=await ev(`(()=>{const t=document.querySelector('.preview-toolbar'),r=t.getBoundingClientRect();return {width:innerWidth,scroll:document.documentElement.scrollWidth,toolbar:r.width,overflow:[...t.querySelectorAll('button,label')].filter(e=>e.getClientRects().length).some(e=>{const q=e.getBoundingClientRect();return q.left<r.left-1||q.right>r.right+1})};})()`);
      assert.equal(layout.overflow, false, 'Toolbar overflow at '+width);assert.ok(layout.scroll<=width+2, 'Page overflow at '+width);widths.push(layout);
      await ev('window.scrollTo({top:Math.max(0,scrollY+document.querySelector(".preview-toolbar").getBoundingClientRect().top-100),behavior:"instant"})');
      if(width===1440||width===390)await shot('after-toolbar-'+width);
      for(const mode of ['desktop', 'tablet', 'mobile']){await click('#deviceSeg [data-device='+mode+']');assert.equal(await ev('document.querySelector("#device").dataset.device'), mode);}
    }
    await size(1440, 900);
    await click('#codeBtn');assert.equal(await ev('document.querySelector("#codeModal").classList.contains("open")'), true);
    await click('#codeModal [data-close]');
    const color=await ev('document.querySelector("#canvasColorInput").value');
    await input('#canvasColorInput', '#456789');await click('#editorUndoBtn');await ready();
    assert.equal(await ev('document.querySelector("#canvasColorInput").value'), color);
    const bg=await ev('document.querySelector("#canvasBackgroundInput").value');
    await input('#canvasBackgroundInput', '#abcdef');await click('#editorUndoBtn');await ready();
    assert.equal(await ev('document.querySelector("#canvasBackgroundInput").value'), bg);
    return widths;
  });
  await test('Autosave dan pemulihan draft', async()=>{
    await until(()=>ev('window.__saved.some(r=>r.id && r.body.includes("Halaman kedua viewport"))'), 'autosave');
    const id=await ev('window.__saved.findLast(r=>r.id).id');
    const saved=await ev(`(async()=>{const r=await fetch('/user-drafts/'+${JSON.stringify(id)},{headers:{Accept:'application/json'}});const d=(await r.json()).draft;return {revision:d.revision,has:JSON.stringify(d.payload).includes('Halaman kedua viewport')};})()`);
    assert.ok(saved.has);
    await nav('/dashboard?viewport-resume=1#projects');
    const selector='[data-workspace-action=continue][data-id="'+id+'"]';
    await until(()=>ev('!!document.querySelector('+JSON.stringify(selector)+')'), 'draft card');
    await click(selector);await ready();
    assert.equal(await ev('document.querySelector("#editorUndoBtn").disabled'), true);
    return saved;
  });
  await test('Navigasi toolbar manual', async()=>{
    await click('#editMockupBtn');
    await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-finished")'), 'selesai edit');
    await click('#editMockupBtn');await ready();
    await click('#editTemplateSettingsBtn');
    await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-form") && document.querySelector("#appNameInput").value.length>0'), 'ubah nama');
    await click('#recommendBtn');await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'pratinjau');
    await click('#editMockupBtn');await ready();await click('#chooseAnotherTemplateBtn');
    await until(()=>ev('!document.querySelector("#templateSection").hidden'), 'pilih template lain');
  });
  await test('Alur AI tetap terpisah', async()=>{
    await nav('/dashboard?viewport-ai=1#generator');
    await until(()=>ev('!!document.querySelector("[data-generation-mode=ai]") && !document.querySelector("#methodSection").hidden'), 'AI method');
    await click('[data-generation-mode=ai]');
    assert.equal(await ev('document.querySelector("#editorHistoryControls").hidden'), true);
    assert.equal(await ev('document.querySelector("#prototypePages").hidden'), true);
  });
  write();if(report.cases.some(c=>c.status==='FAIL'))process.exitCode=1;
})().catch(e=>{report.fatal=e.message;write();console.error(e.message);process.exitCode=1;}).finally(async()=>{
  if(ws?.readyState===WebSocket.OPEN){try{ws.send(JSON.stringify({id:99999999, method:'Browser.close'}));await sleep(500);}catch{}}
  ws?.close();chrome?.kill();
});
