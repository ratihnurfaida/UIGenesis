// Menguji alur integrasi dengan lingkungan terisolasi.
// Requires the guarded Laravel/MySQL server started by run-color-verification.ps1.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const sleep=ms=>new Promise(r=>setTimeout(r, ms));
const base=process.env.DRAFT_BROWSER_URL, token=process.env.DRAFT_BROWSER_TOKEN;
const dir=process.env.DRAFT_TEST_DIR;
if(!dir || !token || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base||'')) throw Error('Isolated server required');
const out=path.resolve(process.env.UIG_FINAL_COLOR_DIR||'docs/design-creation-refinement/mockup-color-consistency/integration-verification/screenshots');
fs.mkdirSync(out, {recursive:true});
async function until(fn, label, ms=20000){const end=Date.now()+ms;while(Date.now()<end){try{const v=await fn();if(v)return v;}catch{}await sleep(100);}throw Error('Timeout '+label);}
let chrome, ws;
(async()=>{
  const profile=path.join(dir, 'color-browser-'+Date.now());
  chrome=spawn(process.env.DRAFT_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(String.fromCharCode(10))[0].trim(), 'Chrome');
  const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{pending.set(++id, {resolve, reject});ws.send(JSON.stringify({id, method, params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const click=s=>ev('document.querySelector('+JSON.stringify(s)+').click()');
  const input=(s, v)=>ev('(()=>{const e=document.querySelector('+JSON.stringify(s)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));})()');
  const shot=async name=>{await sleep(300);const r=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(out, name+'.png'), Buffer.from(r.data, 'base64'));};
  await send('Page.enable');await send('Network.enable');
  await send('Network.setBlockedURLs', {urls:['https://*']});
  await send('Network.setExtraHTTPHeaders', {headers:{'X-Draft-Test-Token':token}});
  await send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
  const nav=async url=>send('Page.navigate', {url:base+url});
  const has=selector=>ev('!!document.querySelector('+JSON.stringify(selector)+')');
  await nav('/__draft_test/login');
  await until(()=>ev('document.readyState==="complete" && !!window.UIGDraftSync && !!document.querySelector("[data-generation-mode=ai]")'), 'login');
  await ev(`(()=>{const original=window.fetch.bind(window);window.fetch=async(...args)=>{
    const response=await original(...args);
    if(String(args[0]).includes('/user-drafts') && args[1]?.method==='POST' && response.ok){
      const body=await response.clone().json();window.__colorDraftId=body.draft_id;
    }return response;
  };})()`);
  await click('[data-generation-mode=ai]');
  await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-form") && document.querySelector("#appNameInput").getClientRects().length>0'), 'form');
  await input('#appNameInput', 'Integrasi Warna Uji');
  await input('#appCategory', 'commerce');await input('#appStyle', 'modern');
  await ev('document.querySelector("#pageOptions input:not(:checked)")?.click()');
  await shot('01-kebutuhan');
  await click('#recommendBtn');
  try { await until(()=>has('#recommendationList [data-recommendation]'), 'palette', 60000); }
  catch (error) {
    console.error('Palette diagnostics:', await ev(`(()=>({note:document.querySelector('#recommendationNote')?.textContent,category:document.querySelector('#appCategory')?.value,style:document.querySelector('#appStyle')?.value,pages:document.querySelectorAll('#pageOptions input:checked').length,step:document.querySelector('#generatorFlow')?.className}))()`));
    throw error;
  }
  await shot('01b-palet');
  await click('#recommendationList [data-recommendation]');
  await click('#prepareDesignBtn');
  await until(()=>has('#buildAppBtn')&&ev('document.querySelector("#generatorFlow").classList.contains("stage-design")'), 'summary');
  await shot('02-ringkasan');
  await click('#buildAppBtn');
  await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-finished") && !!document.querySelector("#mockup iframe[data-ai-code-page]")'), 'generation', 90000);
  try { await until(()=>ev(`(()=>{const b=document.querySelector('#mockupContrastSuggestions button');return !!b && b.getClientRects().length>0 && getComputedStyle(b).visibility==='visible';})()`), 'visible contrast suggestions'); }
  catch(e) { console.error('Visibility:', await ev(`(()=>{let b=document.querySelector('#mockupContrastSuggestions button'),a=[];while(b){a.push([b.id||b.tagName,b.hidden,getComputedStyle(b).display]);b=b.parentElement;}return a;})()`));throw e; }
  await ev('document.querySelector("#mockupContrastPanel").scrollIntoView({block:"center",behavior:"instant"})');
  await shot('03-koreksi-sebelum');
  const before=await ev('document.querySelector("#mockup iframe[data-ai-code-page]").contentDocument.documentElement.style.cssText + "|" + document.querySelector("#mockup iframe[data-ai-code-page]").contentDocument.querySelector(".low").textContent');
  const accepted = await ev(`(()=>{const row=Array.from(document.querySelectorAll('#mockupContrastSuggestions > div')).find(r=>r.textContent.includes('Teks kontras rendah') && r.querySelector('button'));if(!row) return null;row.querySelector('button').click();return row.textContent;})()`);
  assert.ok(accepted, 'Expected synthetic low-contrast suggestion');
  try { await until(()=>ev('!!document.querySelector("#mockup iframe[data-ai-code-page]").contentDocument.querySelector("[data-ug-contrast-id]")'), 'accept'); }
  catch(e) { console.error('Acceptance diagnostics:', await ev(`(()=>{const f=document.querySelector('#mockup iframe[data-ai-code-page]');return {frame:f?.dataset.aiCodePage,ready:f?.contentDocument?.readyState,sections:[...f.contentDocument.querySelectorAll('[data-generated-page]')].map(s=>s.dataset.generatedPage)};})()`)); throw e; }
  const dismissed = await ev(`(()=>{const row=Array.from(document.querySelectorAll('#mockupContrastSuggestions > div')).find(r=>r.textContent.includes('Teks kedua untuk ditolak'));if(!row)return false;row.querySelectorAll('button')[1].click();return true;})()`);
  assert.ok(dismissed, 'Expected synthetic suggestion to dismiss');
  assert.ok(await ev(`!document.querySelector('#mockup iframe[data-ai-code-page]').contentDocument.querySelector('p[data-ug-contrast-id]')?.textContent.includes('Teks kedua untuk ditolak')`));
  await until(()=>ev('document.querySelector("#draftSaveStatus").textContent.includes("tersimpan otomatis")'), 'autosave');
  const draftId=await until(()=>ev('window.__colorDraftId'), 'draft id');
  const stored=await until(async()=>{
    const value=await ev(`fetch('/user-drafts/${draftId}',{headers:{Accept:'application/json'}}).then(r=>r.json()).then(r=>r.draft)`);
    return value?.payload?.state?.application?.aiMockup?.pages?.some(p=>p.html.includes('data-ug-contrast-id') && p.css.includes('data-ug-contrast-id')) ? value : null;
  }, 'MySQL correction');
  assert.ok(stored.revision>0 && stored.payload.state.colors.primary && stored.payload.state.colors.background);
  assert.ok(await ev(`(()=>{const d=document.querySelector('#mockup iframe[data-ai-code-page]').contentDocument;return d.querySelector('.low[data-ug-contrast-id]')?.textContent==='Teks kontras rendah' && ![...d.querySelectorAll('.low[data-ug-contrast-id]')].some(e=>e.textContent==='Teks kedua untuk ditolak');})()`));
  const correctedColor=await ev(`(()=>{const d=document.querySelector('#mockup iframe[data-ai-code-page]').contentDocument;return d.defaultView.getComputedStyle(d.querySelector('.low[data-ug-contrast-id]')).color;})()`);
  await ev('document.querySelector("#mockupContrastPanel").scrollIntoView({block:"center",behavior:"instant"})');
  await shot('04-koreksi-sesudah');
  await ev('window.__colorReload=true');await send('Page.reload');
  await until(()=>ev('!window.__colorReload && document.readyState==="complete"'), 'refresh');
  const afterRefresh=await ev(`fetch('/user-drafts/${draftId}',{headers:{Accept:'application/json'}}).then(r=>r.json()).then(r=>r.draft)`);
  assert.equal(afterRefresh.revision, stored.revision);
  assert.ok(afterRefresh.payload.state.application.aiMockup.pages.some(p=>p.html.includes('data-ug-contrast-id') && p.css.includes('data-ug-contrast-id')));
  await nav('/dashboard#projects');
  const resume='Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card")?.textContent.includes("Integrasi Warna Uji"))';
  await until(()=>ev('!!('+resume+')'), 'draft list');
  await shot('04b-dashboard-draft');
  await ev('('+resume+').click()');
  await until(()=>ev('!!document.querySelector("#mockup iframe[data-ai-code-page]")?.contentDocument?.querySelector("[data-ug-contrast-id]")'), 'restored correction');
  assert.equal(await ev(`(()=>{const d=document.querySelector('#mockup iframe[data-ai-code-page]').contentDocument;return d.defaultView.getComputedStyle(d.querySelector('.low[data-ug-contrast-id]')).color;})()`), correctedColor);
  await ev('document.querySelector("#mockupContrastPanel").scrollIntoView({block:"center",behavior:"instant"})');
  await shot('05-draft-dipulihkan');
  assert.ok(before.includes('Teks kontras rendah'));
  assert.equal(await ev('document.querySelector("#mockupQuota").dataset.used'), '1', 'Quota after simulated generation and resume');
  const quota=await ev(`(async()=>{const token=document.querySelector('meta[name=csrf-token]').content,results=[];
    for(let i=0;i<5;i++){const r=await fetch('/mockup-usage',{method:'POST',headers:{'Accept':'application/json','X-CSRF-TOKEN':token}});results.push({status:r.status,...await r.json()});}
    return results;})()`);
  assert.deepEqual(quota.map(r=>[r.status, r.used]), [[200, 2], [200, 3], [200, 4], [200, 5], [429, 5]]);
  await send('Page.reload');
  await until(()=>ev('document.readyState==="complete" && document.querySelector("#mockupQuota")?.dataset.used==="5"'), 'quota restored');
  console.log('LULUS alur Laravel/MySQL: kebutuhan, palet AI simulasi, ringkasan, mockup, koreksi, autosave dan pemulihan.');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{ws?.close();chrome?.kill();});
