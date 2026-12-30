// Menguji prototype dan ekspor desain.
// Browser regression test. Requires the guarded isolated MySQL browser harness.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL, token = process.env.DRAFT_BROWSER_TOKEN;
if (!process.env.DRAFT_TEST_DIR || !token || process.env.SECTION_TEST_SIMULATION !== '1' || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base || '')) throw Error('Isolated harness required.');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, label, timeout = 25000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { try { const value = await fn(); if (value) return value; } catch {} await sleep(100); }
  throw Error('Timeout: ' + label);
}
let chrome, ws;
(async () => {
  const profile = path.join(process.env.DRAFT_TEST_DIR, process.env.DRAFT_SECTION_STORAGE, 'prototype-chrome');
  chrome = spawn(process.env.DRAFT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-sandbox', '--disable-background-networking', '--no-first-run', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(), 'Chrome');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let seq = 0; const pending = new Map(), requests = new Map();
  const errors = [];
  ws.onmessage = e => { const m = JSON.parse(e.data), p = pending.get(m.id);
    if (m.method === 'Network.requestWillBeSent' && m.params.request.url.startsWith(base))
      requests.set(m.params.requestId, { path: new URL(m.params.request.url).pathname, started: Date.now() });
    if (m.method === 'Network.loadingFinished' || m.method === 'Network.loadingFailed') requests.delete(m.params.requestId);
    if (m.method === 'Page.javascriptDialogOpening') {
      ws.send(JSON.stringify({ id: ++seq, method: 'Page.handleJavaScriptDialog', params: { accept: false } }));
    }
    if (m.method === 'Fetch.requestPaused') {
      const id = ++seq, requestId = m.params.requestId;
      ws.send(JSON.stringify(m.params.resourceType === 'Stylesheet'
        ? { id, method: 'Fetch.fulfillRequest', params: { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/css' }], body: '' } }
        : { id, method: 'Fetch.failRequest', params: { requestId, errorReason: 'BlockedByClient' } }));
    }
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && m.params.response.url.includes('/assets/')) errors.push('HTTP ' + m.params.response.status + ' ' + new URL(m.params.response.url).pathname);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'warning')
      errors.push(m.params.args.map(a => a.description || a.value).join(' ').slice(0, 400));
    if (p) { pending.delete(m.id); clearTimeout(p.timer); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); } };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq, timer = setTimeout(() => {
      pending.delete(id);
      reject(Error('CDP timeout ' + method + '; pending requests: ' + JSON.stringify(
        [...requests.values()].map(r => ({ path: r.path, ageMs: Date.now() - r.started }))
      )));
    }, 30000);
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
  });
  const ev = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.text); return r.result.value; };
  const click = selector => ev('document.querySelector(' + JSON.stringify(selector) + ').click()');
  const frame = expression => ev(`(()=>{const d=document.querySelector('.uig-prototype-dialog iframe')?.contentDocument;return d && (${expression});})()`);
  const fclick = async selector => {
    await until(() => frame('d.__uigInteractiveAttached && !!d.querySelector(' + JSON.stringify(selector) + ')'), 'prototype interaction ready');
    return frame('d.querySelector(' + JSON.stringify(selector) + ').click(),true');
  };
  await send('Page.enable'); await send('Network.enable'); await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { if(window===top) window.__frameErrors=[]; else window.addEventListener('error',e=>{try{top.__frameErrors.push(String(e.message||e.target?.src||e.target?.href||'resource error').slice(0,180))}catch{}} ,true); } catch {}` });
  await send('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });
  await send('Network.setExtraHTTPHeaders', { headers: { 'X-Draft-Test-Token': token } });
  await send('Page.navigate', { url: base + '/__draft_test/login' });
  // Login redirects to the dashboard. Wait for that navigation to finish before
  // changing tabs, avoiding a competing full navigation during page startup.
  await until(() => ev('location.pathname==="/dashboard" && document.readyState==="complete" && !!window.UIGDraftSync'), 'login redirect');
  await ev('location.hash="projects"');
  if (process.env.UIG_BUNDLE_ONLY !== '1') {
  await until(() => ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).some(b=>b.closest(".workspace-card").textContent.includes("Prototype fixture"))'), 'fixture');
  await ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Prototype fixture")).click()');
  try { await until(() => ev('!document.querySelector("#previewPlay").closest("[hidden]") && document.querySelector("#generatorFlow").classList.contains("is-final-preview")'), 'preview'); }
  catch (error) { console.error('Preview diagnostics:', await ev('({flow:document.querySelector("#generatorFlow")?.className, hidden:document.querySelector("#previewPlay")?.closest("[hidden]")?.id, dialog:document.querySelector("dialog[open]")?.id})')); throw error; }
  await sleep(1200);
  await ev('(()=>{window.__protoWrites=[];const f=window.fetch;window.fetch=(...a)=>{if(a[1]?.method && a[1].method!=="GET") __protoWrites.push(String(a[0]));return f(...a)};})()');
  await click('#previewPlay');
  await until(() => frame('!!d.querySelector("h1")'), 'prototype');
  assert.equal(await frame('d.querySelector("h1").textContent'), 'Home fixture');
  assert.equal(await ev('!!window.__prototypeUnsafe'), false);
  await fclick('summary'); assert.equal(await frame('d.querySelector("details").open'), true);
  await fclick('[aria-controls=menu]'); assert.equal(await frame('d.querySelector("#menu").hidden'), false);
  await fclick('[aria-controls=two]'); assert.equal(await frame('d.querySelector("#two").hidden'), false);
  await fclick('[data-bs-toggle=modal]'); assert.equal(await frame('d.querySelector("dialog").open'), true);
  await fclick('[data-bs-dismiss=modal]'); assert.equal(await frame('d.querySelector("dialog").open'), false);
  await fclick('[data-bs-slide=next]'); assert.equal(await frame('d.querySelectorAll(".carousel-item")[1].hidden'), false);
  await fclick('a[href="#target"]');
  await frame('d.querySelector("form").dispatchEvent(new d.defaultView.Event("submit",{bubbles:true,cancelable:true}))');
  await fclick('[data-prototype-page=Product]');
  await until(() => frame('d.querySelector("h1")?.textContent==="Product fixture"'), 'navigation');
  await click('[data-proto-back]'); await until(() => frame('d.querySelector("h1")?.textContent==="Home fixture"'), 'back');
  for (const size of ['desktop', 'tablet', 'mobile']) {
    await click('[data-size=' + size + ']');
    assert.equal(await ev('document.querySelector(".uig-prototype-dialog").dataset.device'), size);
    if (size !== 'desktop') assert.ok(await ev('document.querySelector(".uig-prototype-dialog iframe").clientWidth <= ' + (size === 'tablet' ? 768 : 390)));
  }
  await click('[data-proto-close]');
  assert.equal(await ev('document.querySelector("#previewPageNav [aria-current=page]").dataset.previewPage'), 'Home');
  await sleep(1000); assert.deepEqual(await ev('window.__protoWrites'), []);
  console.log('PASS AI browser: navigation, back, FAQ, menu, tabs, form, script isolation, devices, no writes, editor position');
  await click('#previewEdit');
  const editorFrame = 'document.querySelector("#mockup iframe[data-ai-code-page]")?.contentDocument';
  const pickAi = async selector => {
    await until(() => ev('!!(' + editorFrame + ')?.querySelector(' + JSON.stringify(selector) + ')?.getAttribute("data-uig-editor-id") && document.querySelector("#targetPickerToggle")?.getAttribute("aria-pressed")==="true"'), 'AI target ready');
    try { await until(async () => {
      await ev('(' + editorFrame + ')?.querySelector(' + JSON.stringify(selector) + ')?.click()');
      return ev('!document.querySelector("#prototypeInteractionPanel").hidden && (' + editorFrame + ')?.querySelector(' + JSON.stringify(selector) + ')?.getAttribute("data-uig-target-selected")==="true"');
    }, 'interaction panel', 8000); }
    catch (error) {
      console.error('Interaction diagnostics:', await ev('({flow:document.querySelector("#generatorFlow").className,panel:document.querySelector("#prototypeInteractionPanel")?.outerHTML.slice(0,250),parent:document.querySelector("#prototypeInteractionPanel")?.parentElement.id,picker:document.querySelector("#targetPickerStatus")?.textContent,loaded:!!window.UIGPrototypeInteractions})'), errors.slice(-8));
      throw error;
    }
  };
  const configure = async (action, target) => {
    await ev(`(()=>{const a=document.querySelector('#prototypeInteractionAction');a.value=${JSON.stringify(action)};a.dispatchEvent(new Event('change'));})()`);
    if (target !== undefined) await ev(`(()=>{const t=document.querySelector('#prototypeInteractionTarget');t.value=${JSON.stringify(target)};t.dispatchEvent(new Event('change'));})()`);
    await click('#prototypeInteractionApply');
  };
  await pickAi('button[aria-controls=menu]');
  await configure('page', 'Product');
  await until(() => ev('!!(' + editorFrame + ')?.querySelector("[data-uig-interaction]")'), 'AI interaction saved');
  await click('#editorUndoBtn');
  await until(() => ev('!!(' + editorFrame + ') && !(' + editorFrame + ').querySelector("[data-uig-interaction]")'), 'interaction undo');
  await click('#editorRedoBtn');
  await until(() => ev('!!(' + editorFrame + ')?.querySelector("[data-uig-interaction]")'), 'interaction redo');
  await pickAi('button[data-bs-toggle=modal]');
  await configure('modal', '0');
  await until(() => ev('!!(' + editorFrame + ')?.querySelector("[data-uig-interaction-id]")'), 'modal target saved');
  await pickAi('a[href="#target"]');
  await configure('scroll', '0');
  await until(() => ev('!!(' + editorFrame + ')?.querySelector("a[data-uig-interaction]")'), 'scroll saved');
  await pickAi('a[href="#target"]');
  await click('#prototypeInteractionRemove');
  await until(() => ev('!!(' + editorFrame + ') && !(' + editorFrame + ').querySelector("a[data-uig-interaction]")'), 'interaction removed');
  await pickAi('a[href="#target"]');
  await configure('none');
  await until(() => ev('!!(' + editorFrame + ')?.querySelector("a[data-uig-interaction]")'), 'built-in action disabled');
  assert.equal(await ev('JSON.parse((' + editorFrame + ').querySelector("a[data-uig-interaction]").getAttribute("data-uig-interaction")).action'), 'none');
  await pickAi('a[href="#target"]');
  await configure('scroll', '0');
  await until(() => ev('!!(' + editorFrame + ')?.querySelector("a[data-uig-interaction]")'), 'scroll restored');
  await ev('window.prompt=()=> "Produk baru"; document.querySelector("[data-rename-page=Product]").click()');
  await until(() => ev('document.querySelector("[data-prototype-page=Product]").textContent==="Produk baru"'), 'page renamed');
  await click('[data-prototype-page=Product]');
  await until(() => ev('!!(' + editorFrame + ')?.querySelector("a[data-prototype-page=Home]")'), 'product editor');
  await pickAi('a[data-prototype-page=Home]');
  await configure('back');
  await until(() => ev('!!(' + editorFrame + ')?.querySelector("[data-uig-interaction]")'), 'back saved');
  await click('[data-prototype-page=Home]');
  await until(() => ev('!!(' + editorFrame + ')?.querySelector("button[aria-controls=menu]")'), 'home editor');
  await sleep(1800);
  await click('#workspaceSave');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("is-final-preview")'), 'AI finished');
  await click('#previewPlay');
  await until(() => frame('!!d.querySelector("button[data-uig-interaction]")'), 'configured prototype');
  await fclick('button[aria-controls=menu]');
  await until(() => frame('d.querySelector("h1")?.textContent==="Product fixture"'), 'configured page');
  assert.equal(await ev('document.querySelector("[data-proto-page-select] option[value=Product]").textContent'), 'Produk baru');
  await fclick('a[data-uig-interaction]');
  await until(() => frame('d.querySelector("h1")?.textContent==="Home fixture"'), 'configured back');
  await fclick('button[data-bs-toggle=modal]');
  assert.equal(await frame('d.querySelector("dialog").open'), true);
  await fclick('[data-bs-dismiss=modal]');
  await fclick('a[data-uig-interaction]');
  await click('[data-proto-close]');
  console.log('PASS AI interaction creation, removal, undo/redo, rename, navigation, modal and scroll');
  // Reopen the autosaved draft through the dashboard.
  await sleep(1800);
  await send('Page.navigate', { url: base + '/dashboard#projects' });
  await until(() => ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).some(b=>b.closest(".workspace-card").textContent.includes("Prototype fixture"))'), 'saved draft');
  await ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Prototype fixture")).click()');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("is-final-preview") || document.querySelector("#generatorFlow").classList.contains("stage-edit")'), 'reopened design');
  if (await ev('document.querySelector("#generatorFlow").classList.contains("stage-edit")')) await click('#workspaceSave');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("is-final-preview")'), 'reopened preview');
  await click('#previewPlay');
  await until(() => frame('!!d.querySelector("[data-uig-interaction]")'), 'restored interaction');
  await click('[data-proto-close]');
  console.log('PASS autosave and reopen configured AI draft');
  await send('Page.navigate', { url: base + '/dashboard#generator' });
  await until(() => ev('!!document.querySelector("[data-generation-mode=template]")'), 'template method');
  await click('[data-generation-mode=template]');
  await until(() => ev('!!document.querySelector("[data-use-template=kindergarten]")'), 'template gallery');
  await click('[data-use-template=kindergarten]');
  await until(() => ev('!document.querySelector("#briefSection").hidden'), 'template name');
  await ev('(()=>{const e=document.querySelector("#appNameInput");e.value="Template prototype fixture";e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await click('#recommendBtn');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("is-final-preview")'), 'template preview');
  await click('#previewPlay');
  await until(() => frame('!!d.querySelector("h1")'), 'template prototype');
  await fclick('nav a');
  await click('[data-proto-close]');
  assert.ok(await ev('document.querySelector("#generatorFlow").classList.contains("is-final-preview")'));
  console.log('PASS Template browser: prototype opens and closes without leaving preview');
  await click('#previewEdit');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("stage-edit") && !!document.querySelector("#mockup h1[contenteditable=true]")'), 'manual editor');
  const originalTitle = await ev('document.querySelector("#mockup h1").textContent');
  await ev('(()=>{const e=document.querySelector("#mockup h1");e.click();e.textContent="Judul prototype uji";e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await until(() => ev('!document.querySelector("#editorUndoBtn").disabled'), 'undo ready');
  await click('#editorUndoBtn');
  await until(() => ev('document.querySelector("#mockup h1")?.textContent===' + JSON.stringify(originalTitle)), 'undo');
  await click('#editorRedoBtn');
  await until(() => ev('document.querySelector("#mockup h1")?.textContent==="Judul prototype uji"'), 'redo');
  await ev('document.querySelector("#mockup a, #mockup button").click()');
  await until(() => ev('!document.querySelector("#prototypeInteractionPanel").hidden'), 'template interaction');
  const targetPage = await ev('document.querySelector("#prototypeInteractionTarget") && Array.from(document.querySelectorAll("#prototypePages [data-prototype-page]"))[1].dataset.prototypePage');
  await configure('page', targetPage);
  await until(() => ev('!!document.querySelector("#mockup [data-uig-interaction]")'), 'template saved');
  await sleep(1500);
  await click('#workspaceSave');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("is-final-preview")'), 'edited preview');
  await click('#previewPlay');
  await until(() => frame('d.querySelector("h1")?.textContent==="Judul prototype uji"'), 'edited prototype');
  await fclick('[data-uig-interaction]');
  await until(() => ev('document.querySelector("[data-proto-page-select]").value===' + JSON.stringify(targetPage)), 'template navigation');
  await click('[data-proto-back]');
  await until(() => frame('d.querySelector("h1")?.textContent==="Judul prototype uji"'), 'template back');
  await click('[data-proto-close]');
  assert.equal(await ev('document.querySelector("#mockup h1").textContent'), 'Judul prototype uji');
  console.log('PASS manual editor undo/redo and prototype preserves edited content');
  await click('#previewEdit');
  await until(() => ev('!!document.querySelector("#prototypePages [data-delete-page]")'), 'page deletion menu');
  await ev('Array.from(document.querySelectorAll("#prototypePages [data-delete-page]")).find(b=>b.dataset.deletePage===' + JSON.stringify(targetPage) + ').click()');
  await until(() => ev('document.querySelector("#editorDeleteDialog").open'), 'delete confirmation');
  await click('#editorDeleteConfirmBtn');
  await until(() => ev('!Array.from(document.querySelectorAll("#prototypePages [data-prototype-page]")).some(b=>b.dataset.prototypePage===' + JSON.stringify(targetPage) + ')'), 'page deleted');
  await click('#workspaceSave');
  await click('#previewPlay');
  await until(() => frame('!!d.querySelector("[data-uig-interaction]")'), 'orphan interaction');
  await fclick('[data-uig-interaction]');
  assert.equal(await ev('document.querySelector("[data-proto-current]").textContent'), 'Home');
  await click('[data-proto-close]');
  console.log('PASS deleted target does not navigate or crash');
  }
  await sleep(1800);
  await send('Page.navigate', { url: base + '/dashboard#generator' });
  await until(() => ev('!!document.querySelector("[data-generation-mode=template]")'), 'bundle method');
  await click('[data-generation-mode=template]');
  await until(() => ev('!!document.querySelector("[data-use-template=velora]")'), 'bundle gallery');
  await click('[data-use-template=velora]');
  await until(() => ev('!document.querySelector("#briefSection").hidden'), 'bundle name');
  await ev('(()=>{const e=document.querySelector("#appNameInput");e.value="Bundle prototype fixture";e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await click('#recommendBtn');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("is-final-preview")'), 'bundle preview');
  await ev('(()=>{window.__bundleFetch=[];const f=window.fetch;window.fetch=async(...a)=>{const row={url:String(a[0]).split("?")[0]};__bundleFetch.push(row);try{const r=await f(...a);row.status=r.status;const text=r.text.bind(r);r.text=async()=>{const t=await text();row.textLength=t.length;return t};return r;}catch(e){row.error=e.name;throw e;}}})()');
  await click('#previewPlay');
  try { await until(() => frame('!!d.body.children.length && d.body.innerText.trim().length>20'), 'bundle snapshot', 40000); }
  catch (error) { console.error('Bundle diagnostics:', await ev('(()=>{const f=document.querySelector(".uig-prototype-dialog iframe"),d=f?.contentDocument;return {status:document.querySelector("[data-proto-current]")?.textContent,frame:d?.URL,source:f?.srcdoc.length,loaders:[...document.querySelectorAll("body > iframe")].map(x=>({src:x.src,url:x.contentDocument?.URL,root:x.contentDocument?.querySelector("#root")?.children.length})),fetch:window.__bundleFetch,errors:window.__frameErrors?.slice(-8)}})()'), errors.slice(-12)); throw error; }
  const firstSnapshot = await frame('d.body.innerHTML');
  await ev('(()=>{const s=document.querySelector("[data-proto-page-select]");s.value=s.options[1].value;s.dispatchEvent(new Event("change"));})()');
  try { await until(async () => { const html = await frame('d.body.innerHTML'); return html && html !== firstSnapshot; }, 'bundle second page'); }
  catch (error) { console.error('Second page diagnostics:', await ev('({status:document.querySelector("[data-proto-current]")?.textContent, frame:document.querySelector(".uig-prototype-dialog iframe")?.contentDocument?.URL, title:document.querySelector(".uig-prototype-dialog iframe")?.contentDocument?.title})'), errors.slice(-8)); throw error; }
  await click('[data-proto-close]');
  console.log('PASS bundled Template browser: first and second page snapshots');
  // A single-page design navigates to sections without creating a new project.
  await ev(`UIGInteractivePrototype.open({pages:['Home','About'],initialPage:'Home',device:'desktop',files:{},singlePage:true,
    render:async()=>({base:location.href,html:'<!doctype html><html><body><a href="#about" data-proto-goto="About">About</a><section data-generated-page="Home" style="height:1200px">Home</section><section id="about" data-generated-page="About">About section</section></body></html>'})});`);
  await until(() => frame('!!d.querySelector("[data-proto-goto]")'), 'single page');
  await fclick('[data-proto-goto]');
  await until(() => frame('d.defaultView.scrollY > 0 && !!d.querySelector("#about")'), 'single page section');
  await click('[data-proto-back]');
  await until(() => frame('Math.abs(d.querySelector(\'[data-generated-page="Home"]\').getBoundingClientRect().top) < 3'), 'single page back');
  await click('[data-proto-close]');
  console.log('PASS single-page section navigation and back');
  // Exercise the standalone HTML runtime with the same generator used by ZIP exports.
  await ev(`(()=>{const s={brand:'Export fixture',type:'kindergarten',font:'Inter',radius:'rounded',colors:{primary:'#3344aa',secondary:'#aabbcc',accent:'#cc7744',background:'#ffffff',text:'#222222'},application:{generationMode:'ai',site_structure:'multi_page',pages:['Home','Product']},currentPage:'Home',customPages:{Home:'<button data-uig-interaction="{&quot;action&quot;:&quot;page&quot;,&quot;target&quot;:&quot;Product&quot;}">Product</button><details><summary>FAQ</summary>Answer</details>',Product:'<h1>Export product</h1><button data-uig-interaction="{&quot;action&quot;:&quot;back&quot;}">Back</button>'}};const f=document.createElement('iframe');f.id='export-test';f.sandbox='allow-same-origin allow-scripts';f.srcdoc=buildMockupHtml(s);document.body.appendChild(f);})()`);
  await until(() => ev('!!document.querySelector("#export-test")?.contentDocument?.__uigInteractiveAttached'), 'export runtime');
  await ev('document.querySelector("#export-test").contentDocument.querySelector("button[data-uig-interaction]").click()');
  assert.ok(await ev('document.querySelector("#export-test").contentDocument.querySelector("[data-export-page-content=Product]").hidden===false'));
  await ev('document.querySelector("#export-test").contentDocument.querySelector("[data-export-page-content=Product] button").click()');
  assert.ok(await ev('document.querySelector("#export-test").contentDocument.querySelector("[data-export-page-content=Home]").hidden===false'));
  const markup = await ev('document.querySelector("#export-test").srcdoc');
  const testDir = path.join(process.env.DRAFT_TEST_DIR, process.env.DRAFT_SECTION_STORAGE);
  fs.writeFileSync(path.join(testDir, 'prototype-export.html'), markup);
  await ev('document.querySelector("#export-test").remove()');
  console.log('PASS standalone HTML export runtime navigation');
  const result = require('node:child_process').spawnSync('php', ['tests/prototype-export-mysql.php'], { encoding: 'utf8', windowsHide: true });
  if (result.status !== 0 || !['html', 'laravel', 'react', 'next'].every(f => result.stdout.includes('PASS ZIP ' + f)))
    throw Error('Isolated ZIP test failed: ' + (result.stderr || result.stdout).slice(0, 500));
  process.stdout.write(result.stdout);
  for (const format of ['html', 'blade']) {
    const html = fs.readFileSync(path.join(testDir, 'runtime-' + format + '.html'), 'utf8');
    await ev(`(()=>{const f=document.createElement('iframe');f.id='runtime-test';f.sandbox='allow-same-origin allow-scripts';f.srcdoc=${JSON.stringify(html)};document.body.appendChild(f);})()`);
    const doc = 'document.querySelector("#runtime-test")?.contentDocument';
    await until(() => ev('!!(' + doc + ')?.__uigInteractiveAttached'), format + ' runtime');
    await ev('(' + doc + ').querySelector("button[data-uig-interaction]").click()');
    assert.ok(await ev('!(' + doc + ').querySelector("[data-export-page-content=Product]").hidden'));
    await ev('(' + doc + ').querySelector("[data-export-page-content=Product] button").click()');
    assert.ok(await ev('!(' + doc + ').querySelector("[data-export-page-content=Home]").hidden'));
    await ev('document.querySelector("#runtime-test").remove()');
    console.log('PASS exported ' + format + ' browser runtime');
  }
  const quota = require('node:child_process').spawnSync('php', ['tests/browser/interactive-prototype-verify.php'], { encoding: 'utf8', windowsHide: true });
  if (quota.status !== 0 || !quota.stdout.includes('PASS synthetic prototype account')) throw Error('Prototype quota verification failed.');
  process.stdout.write(quota.stdout);
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; }).finally(() => {
  ws?.close();
  if (chrome?.pid && process.platform === 'win32') {
    require('node:child_process').spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
  } else chrome?.kill();
});
