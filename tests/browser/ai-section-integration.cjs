// Menguji alur integrasi dengan lingkungan terisolasi.
// Run only with the guarded Laravel/MySQL browser router and synthetic account.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const base = process.env.DRAFT_BROWSER_URL, token = process.env.DRAFT_BROWSER_TOKEN, dir = process.env.DRAFT_TEST_DIR;
if (!dir || !token || process.env.SECTION_TEST_SIMULATION !== '1' || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base || ''))
  throw Error('Guarded isolated environment required.');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, label, timeout = 25000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { try { const value = await fn(); if (value) return value; } catch (_) {} await sleep(100); }
  throw Error('Timeout: ' + label);
}
let chrome, ws;
(async () => {
  const probe = await fetch(base + '/__draft_test/login', { headers: { 'X-Draft-Test-Token': token }, redirect: 'manual', signal: AbortSignal.timeout(15000) });
  if (probe.status !== 302) throw Error('Isolated login preflight HTTP ' + probe.status);
  const profile = path.join(dir, process.env.DRAFT_SECTION_STORAGE, 'chrome-profile');
  chrome = spawn(process.env.DRAFT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking', '--no-proxy-server',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1',
      '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(), 'Chrome');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let sequence = 0; const pending = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data), item = pending.get(message.id);
    if (message.method === 'Runtime.exceptionThrown') {
      const detail = message.params.exceptionDetails;
      console.error('Browser exception:', detail.exception?.description || detail.text);
    }
    if (item) { pending.delete(message.id); clearTimeout(item.timer); message.error ? item.reject(Error(message.error.message)) : item.resolve(message.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence, timer = setTimeout(() => { pending.delete(id); reject(Error('CDP timeout: ' + method)); }, 30000);
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
  });
  const ev = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const click = selector => ev('document.querySelector(' + JSON.stringify(selector) + ').click()');
  const nav = route => send('Page.navigate', { url: base + route });
  const canvas = expression => ev(`(()=>{const d=document.querySelector('#mockup iframe[data-ai-code-page]')?.contentDocument;return d && (${expression});})()`);
  const select = selector => canvas(`d.querySelector(${JSON.stringify(selector)}).dispatchEvent(new d.defaultView.MouseEvent('click',{bubbles:true,cancelable:true}))`);
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Network.setExtraHTTPHeaders', { headers: { 'X-Draft-Test-Token': token } });
  await nav('/__draft_test/login');
  try { await until(() => ev('document.readyState==="complete" && !!window.UIGDraftSync'), 'login'); }
  catch (error) {
    console.error('Login diagnostics:', await ev('({url:location.href,ready:document.readyState,sync:!!window.UIGDraftSync,title:document.title,body:document.body?.innerText.slice(0,120)})'));
    throw error;
  }
  await nav('/dashboard#projects');
  await until(() => ev('document.querySelector("#projGrid")?.textContent.includes("Section fixture")'), 'fixture listed');
  const draftId = await ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Section fixture")).dataset.id');
  await ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Section fixture")).click()');
  try { await until(() => canvas('!!d.querySelector(".hero h1")'), 'preview'); }
  catch (error) {
    console.error('Fixture preview diagnostics:', await ev('({hash:location.hash,flow:document.querySelector("#generatorFlow")?.className,frames:[...document.querySelectorAll("#mockup iframe")].map(f=>({name:f.dataset.aiCodePage,ready:f.contentDocument?.readyState,body:f.contentDocument?.body?.innerText?.slice(0,100)})),mockup:document.querySelector("#mockup")?.innerText.slice(0,100)})'));
    throw error;
  }
  await click('#previewEdit');
  await until(() => ev('document.querySelector("#generatorFlow").classList.contains("stage-edit") && !document.querySelector("#aiElementPanel").hidden'), 'workspace');
  await until(() => canvas('!!d.querySelector(".hero h1[data-uig-editor-id]")'), 'picker');
  assert.ok(await ev('document.querySelector("#aiScopeControls").hidden'));
  await select('.hero button span');
  assert.ok(await ev('document.querySelector("#aiElementTarget").textContent.includes("Tombol")'));
  await select('.hero button');
  await ev('(()=>{const p=document.querySelector("#aiElementPrompt");p.value="Ubah warna tombol";p.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await click('#aiElementGenerate');
  try { await until(() => ev('!document.querySelector("#aiElementReview").hidden && !!document.querySelector("#aiElementPreview iframe")'), 'container style preview'); }
  catch (error) {
    console.error('Fixture edit diagnostics:', await ev('({target:document.querySelector("#aiElementTarget")?.textContent,status:document.querySelector("#aiElementStatus")?.textContent,disabled:document.querySelector("#aiElementGenerate")?.disabled,prompt:!!document.querySelector("#aiElementPrompt")?.value,review:document.querySelector("#aiElementReview")?.hidden})'));
    throw error;
  }
  await select('.hero p');
  assert.ok(await ev('document.querySelector("#aiElementReview").hidden'), 'changing target clears old review');
  assert.equal(await canvas('d.querySelector(".hero button span").textContent'), 'Mulai');
  await select('.hero img');
  assert.ok(await ev('document.querySelector("#aiElementTarget").textContent.includes("Gambar")'));
  await select('.outside');
  assert.ok(await ev('document.querySelector("#aiScopeSection").disabled'));
  await select('.hero h1');
  assert.ok(await ev('document.querySelector("#aiScopeElement").getAttribute("aria-pressed")==="true" && document.querySelector("#aiElementTarget").textContent.includes("Judul")'));
  assert.ok(await canvas('d.querySelector(".hero h1").dataset.uigTargetKind==="element"'));
  await ev('(()=>{const p=document.querySelector("#aiElementPrompt");p.value="Ringkas judul";p.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await click('#aiScopeSection');
  assert.ok(await canvas('d.querySelector(".hero").dataset.uigTargetKind==="section"'));
  assert.ok(await ev('document.querySelector("#aiElementTarget").textContent.includes("Bagian Hero")'));
  await click('#aiElementGenerate');
  await until(() => ev('!document.querySelector("#aiElementReview").hidden'), 'section review');
  assert.equal(await canvas('d.querySelector(".hero h1").textContent'), 'Judul awal');
  await click('#aiElementCancel');
  assert.equal(await canvas('d.querySelector(".hero h1").textContent'), 'Judul awal');
  await click('#aiElementGenerate');
  await until(() => ev('!document.querySelector("#aiElementReview").hidden'), 'second review');
  await click('#aiElementApply');
  await until(() => canvas('d.querySelector(".hero h1")?.textContent==="Judul hasil AI uji"'), 'apply');
  assert.equal(await canvas('d.querySelector(".pricing h2").textContent'), 'Harga');
  await click('#editorUndoBtn');
  await until(() => canvas('d.querySelector(".hero h1")?.textContent==="Judul awal"'), 'undo');
  await click('#editorRedoBtn');
  await until(() => canvas('d.querySelector(".hero h1")?.textContent==="Judul hasil AI uji"'), 'redo');
  assert.equal(await canvas('d.querySelector(".hero p").textContent'), 'Isi hasil AI uji');
  for (const [selector, expected] of [['.product-grid h2', 'Produk hasil AI uji'], ['.pricing h2', 'Harga hasil AI uji']]) {
    await select(selector);
    assert.ok(await ev('document.querySelector("#aiScopeElement").getAttribute("aria-pressed")==="true"'));
    await click('#aiScopeSection');
    await click('#aiElementGenerate');
    await until(() => ev('!document.querySelector("#aiElementReview").hidden'), 'section review ' + selector);
    await click('#aiElementApply');
    await until(() => canvas('d.querySelector(' + JSON.stringify(selector) + ')?.textContent===' + JSON.stringify(expected)), 'section apply ' + selector);
  }
  assert.equal(await canvas('d.querySelector(".hero h1").textContent'), 'Judul hasil AI uji');
  await select('.outside');
  await click('#aiElementGenerate');
  await until(() => ev('!document.querySelector("#aiElementReview").hidden'), 'standalone element review');
  await click('#aiElementApply');
  await until(() => canvas('d.querySelector(".outside")?.textContent==="Teks elemen uji"'), 'standalone element apply');
  assert.equal(await canvas('d.querySelector(".hero h1").textContent'), 'Judul hasil AI uji');
  await until(() => ev('fetch("/user-drafts/' + draftId + '",{headers:{Accept:"application/json"}}).then(r=>r.json()).then(j=>JSON.stringify(j).includes("Harga hasil AI uji"))'), 'autosave');
  await nav('/dashboard#projects');
  await until(() => ev('document.querySelector("#projGrid")?.textContent.includes("Section fixture")'), 'reopen list');
  await ev('Array.from(document.querySelectorAll("[data-workspace-action=continue]")).find(b=>b.closest(".workspace-card").textContent.includes("Section fixture")).click()');
  await until(() => canvas('d.querySelector(".hero h1")?.textContent==="Judul hasil AI uji"'), 'reopened edit');
  assert.equal(await canvas('d.querySelector(".product-grid h2").textContent'), 'Produk hasil AI uji');
  assert.equal(await canvas('d.querySelector(".pricing h2").textContent'), 'Harga hasil AI uji');
  assert.equal(await canvas('d.querySelector(".outside").textContent'), 'Teks elemen uji');
  // Kegagalan regenerasi tidak boleh mengganti desain yang sudah valid.
  await ev(`(()=>{window.__originalFetch=window.fetch;window.__originalConfirm=window.confirm;window.confirm=()=>true;
    window.__mockFailure=1;window.__mockCalls=0;window.fetch=async function(url,options){
      if(String(url).endsWith('/ai/mockup')){window.__mockCalls++;
        if(window.__mockFailure===1)return new Response(JSON.stringify({message:'Uji layanan tidak tersedia'}),{status:503,headers:{'Content-Type':'application/json'}});
        const events=[{type:'image',page:{name:'Home',html:'<h1>Hasil sementara</h1>',css:''}},{type:'error',message:'Uji koneksi terputus'}];
        return new Response(events.map(e=>JSON.stringify(e)).join('\\n')+'\\n',{headers:{'Content-Type':'application/x-ndjson'}});
      }return window.__originalFetch.call(this,url,options);};})()`);
  try {
    for (const failure of [1, 2]) {
      await ev('window.__mockFailure=' + failure + ';document.querySelector("#regenerateAiPageBtn").click()');
      await until(() => ev('window.__mockCalls===' + failure + ' && !document.querySelector("#regenerateAiPageBtn").disabled'), 'failed regeneration');
      await until(() => canvas('d.querySelector(".hero h1")?.textContent==="Judul hasil AI uji"'), 'previous design restored');
      assert.equal(await canvas('d.querySelector(".hero h1")?.textContent'), 'Judul hasil AI uji');
    }
  } finally { await ev('window.fetch=window.__originalFetch;window.confirm=window.__originalConfirm'); }
  console.log('PASS Laravel/MySQL browser: hero, products, pricing, multi-element preview, cancel, apply, undo/redo, autosave, reopen.');
  console.log('PASS failed and interrupted regeneration preserves the previous design.');
})().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => { ws?.close(); chrome?.kill(); });
