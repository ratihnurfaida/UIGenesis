// Menguji prototype dan ekspor desain.
const fs=require('node:fs'), path=require('node:path'), {execFileSync, spawn}=require('node:child_process'), net=require('node:net');
module.exports=async function({ev, click, input, canvas, test, shot, ready, sleep, assert, send, nav, until, base, dir}) {
  let project, htmlState, folder=fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'uig-export-test-'));
  await test('Proyek uji dengan perubahan dan halaman terhapus', async()=>{
    const select=selector=>canvas('(()=>{const e=root.querySelector('+JSON.stringify(selector)+');if(!e)throw Error("Target absent");e.click();return true;})()');
    await select('h1');await input('#canvasTextInput', 'Judul ekspor pengujian');await input('#canvasTextColorInput', '#234567');
    await select('img');await input('#canvasImageSourceInput', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a1cAAAAASUVORK5CYII=');
    const handle=await canvas(`(()=>{const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Ubah ukuran"]');
      const selected=root.querySelector('.canvas-selected-element');if(!b||b.style.display==='none'||!selected)return false;
      const before=root.innerHTML;b.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',shiftKey:true,bubbles:true,cancelable:true}));
      return root.innerHTML!==before;})()`);
    assert.ok(handle, 'Resize harus mengubah desain');
    await select('article');
    const moved=await canvas(`(()=>{const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]');
      const before=[...root.querySelectorAll('article')].map(e=>e.dataset.uigEditorId).join('|');
      b?.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',shiftKey:true,bubbles:true,cancelable:true}));
      const after=[...root.querySelectorAll('article')].map(e=>e.dataset.uigEditorId).join('|');
      return {changed:before!==after,order:after.split('|')};})()`);
    assert.ok(moved.changed, 'Pemindahan kartu harus mengubah urutan');
    await select('article');await click('#canvasDeleteActions [data-delete-target=card]');await click('#editorDeleteConfirmBtn');
    await click('[data-delete-page="Menu"]');await click('#editorDeleteConfirmBtn');await ready();
    await sleep(1800);
    await ev(`(()=>{const f=window.fetch.bind(window);window.fetch=async(...a)=>{const r=await f(...a);
      if(String(a[0]).endsWith('/projects')&&a[1]?.method==='POST'&&r.ok)window.__projectSaved=await r.clone().json();return r;};})()`);
    await click('#editMockupBtn');await click('#saveBtn');await ev("document.querySelector('#saveForm').requestSubmit()");
    await until(()=>ev('!!window.__projectSaved?.project?.id'), 'project save', 40000);
    project=await ev('window.__projectSaved.project.id');
    htmlState=await ev("JSON.parse(window.__saved.findLast(r=>r.id&&r.body&&JSON.parse(r.body).payload?.state?.application?.deletedTemplatePages?.includes('Menu')).body).payload.state");
    const markup=htmlState.customPages?.Beranda||'';
    const positions=moved.order.map(id=>markup.indexOf('data-uig-editor-id="'+id+'"')).filter(i=>i>=0);
    assert.ok(positions.length>=2&&positions.every((v, i)=>i===0||v>positions[i-1]), 'Urutan kartu tersimpan');
    await shot('proyek-ekspor');return {project, resized:handle, moved:true, savedCardOrder:true, removed:htmlState.application.deletedTemplatePages};
  });
  const archives={};
  const cookies=(await send('Network.getCookies', {urls:[base]})).cookies.map(c=>c.name+'='+c.value).join('; ');
  const csrf=await ev('document.querySelector(\'meta[name="csrf-token"]\').content');
  const markup=await ev("buildMockupHtml(JSON.parse(window.__saved.findLast(r=>r.id&&r.body&&JSON.parse(r.body).payload?.state?.application?.deletedTemplatePages?.includes('Menu')).body).payload.state)");
  try {
  if(process.env.UIG_EXPORT_REVIEW_PRO==='1' && project) {
    for(const format of ['react', 'next']) await test('Gratis menolak '+format, async()=>{
      const r=await fetch(base+'/projects/'+project+'/export/'+format, {method:'POST',
        headers:{'Content-Type':'application/json', 'Accept':'application/json', 'X-CSRF-TOKEN':csrf, Cookie:cookies, 'X-Draft-Test-Token':process.env.DRAFT_BROWSER_TOKEN},
        body:JSON.stringify({exportHtml:markup})});
      assert.equal(r.status, 403);
    });
    const setup=require('node:child_process').spawnSync('php', ['tests/browser/export-review-pro.php'], {encoding:'utf8', windowsHide:true});
    if(setup.status!==0)throw Error('Synthetic Pro setup failed: '+setup.stderr);
  }
  for(const format of ['html', 'react', 'next', 'laravel']) await test('Unduh ZIP '+format, async()=>{
    if(!project||!htmlState)throw Error('Proyek uji belum tersimpan');
    // Use the current editor snapshot, as the export UI does.
    const response=await fetch(base+'/projects/'+project+'/export/'+format, {method:'POST',
      headers:{'Content-Type':'application/json', 'Accept':'application/zip', 'X-CSRF-TOKEN':csrf, Cookie:cookies, 'X-Draft-Test-Token':process.env.DRAFT_BROWSER_TOKEN},
      body:JSON.stringify({exportHtml:markup}), signal:AbortSignal.timeout(120000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    const zip=path.join(folder, format+'.zip'), dest=path.join(folder, format);
    fs.writeFileSync(zip, Buffer.from(await response.arrayBuffer()));
    execFileSync('powershell.exe', ['-NoProfile', '-Command', 'Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory($env:UIG_TEST_ZIP,$env:UIG_TEST_DEST)'], {env:{...process.env, UIG_TEST_ZIP:zip, UIG_TEST_DEST:dest}, windowsHide:true});
    archives[format]=dest;
    const files=fs.readdirSync(dest, {recursive:true}).map(String);
    const entry={html:'index.html', react:'src/App.jsx', next:'app/page.jsx', laravel:'resources/views/uigenesis-preview.blade.php'}[format];
    assert.ok(files.some(f=>f.replace(/\\/g, '/')===entry), 'Entry missing');
    return {bytes:fs.statSync(zip).size, files};
  });
  if(archives.html)await test('HTML hasil ekspor melalui server lokal terisolasi', async()=>{
    const listener=net.createServer();
    await new Promise(r=>listener.listen(0, '127.0.0.1', r));const port=listener.address().port;
    await new Promise(r=>listener.close(r));
    const server=spawn('php', ['-S', '127.0.0.1:'+port, '-t', archives.html], {windowsHide:true, stdio:'ignore'});
    try {
      const url='http://127.0.0.1:'+port;
      await until(async()=>{try{return (await fetch(url)).ok;}catch{return false;}}, 'server ekspor lokal', 10000);
      await send('Page.navigate', {url});
      await until(()=>ev('document.readyState==="complete" && location.origin==='+JSON.stringify(url)), 'HTML lokal', 20000);
      await until(()=>ev(`[...document.querySelectorAll('iframe[data-bundled-template]')].every(f=>f.contentDocument?.__uigExportReady)`), 'frame ekspor', 30000);
      const actual=await ev(`(()=>{const frames=[...document.querySelectorAll('iframe[data-bundled-template]')];
        return {frames:frames.length,ready:frames.filter(f=>f.contentDocument?.__uigExportReady).length,
          content:frames.filter(f=>f.contentDocument?.body?.innerText?.trim()).length,
          hasEdited:frames.some(f=>f.contentDocument?.body?.innerText.includes('Judul ekspor pengujian')),
          hasColor:frames.some(f=>[...f.contentDocument.querySelectorAll('h1')].some(e=>e.textContent.includes('Judul ekspor pengujian')&&f.contentWindow.getComputedStyle(e).color==='rgb(35, 69, 103)')),
          hasImage:frames.some(f=>!!f.contentDocument.querySelector('img[src^="data:image/png"]')),
          removedTab:!!document.querySelector('[data-export-page="Menu"]')};})()`);
      await shot('html-lokal');assert.equal(actual.removedTab, false);
      assert.ok(actual.content===actual.frames&&actual.frames>0&&actual.hasEdited&&actual.hasColor&&actual.hasImage, 'Frame lokal gagal: '+JSON.stringify(actual));
      return actual;
    } finally {server.kill();}
  });
  for(const format of ['react', 'next'])await test('Eksekusi lokal '+format, async()=>{
    const deps=process.env.UIG_EXPORT_DEPS_ROOT && path.join(process.env.UIG_EXPORT_DEPS_ROOT, format, 'node_modules');
    if(!archives[format]||!deps||!fs.existsSync(deps))return {status:'NOT TESTED', reason:'Dependensi runtime lokal belum tersedia.'};
    fs.symlinkSync(deps, path.join(archives[format], 'node_modules'), 'junction');
    const listener=net.createServer();await new Promise(r=>listener.listen(0, '127.0.0.1', r));
    const port=listener.address().port;await new Promise(r=>listener.close(r));
    const binary=format==='react'?'node_modules/vite/bin/vite.js':'node_modules/next/dist/bin/next';
    const args=format==='react'?[binary, '--host', '127.0.0.1', '--port', String(port), '--strictPort']:[binary, 'dev', '--hostname', '127.0.0.1', '--port', String(port)];
    const server=spawn(process.execPath, args, {cwd:archives[format], windowsHide:true, env:{...process.env, NEXT_TELEMETRY_DISABLED:'1'}, stdio:'ignore'});
    try {
      const url='http://127.0.0.1:'+port;
      await until(async()=>{try{return (await fetch(url)).ok;}catch{return false;}}, format+' server', 90000);
      await send('Page.navigate', {url});
      await until(()=>ev('location.origin==='+JSON.stringify(url)+' && !!document.querySelector("[data-export-page=Tentang]")'), 'component mount', 60000);
      await until(()=>ev('[...document.querySelectorAll("iframe[data-bundled-template]")].every(f=>f.contentDocument?.__uigExportReady)'), 'runtime navigasi', 60000);
      await ev('document.querySelector("[data-export-page=Tentang]").click()');
      const result=await ev(`(()=>({visible:document.querySelector('[data-export-page-content="Tentang"]')?.hidden===false,
        removed:!!document.querySelector('[data-export-page="Menu"]'),ready:[...document.querySelectorAll('iframe[data-bundled-template]')].every(f=>f.contentDocument?.__uigExportReady)}))()`);
      assert.ok(result.visible&&!result.removed&&result.ready, JSON.stringify(result));
      await shot('runtime-'+format);return result;
    } finally {
      if(process.platform==='win32'&&server.pid){try{execFileSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], {windowsHide:true, stdio:'ignore'});}catch{}}
      else server.kill();
    }
  });
  if(archives.laravel)await test('Laravel Blade hasil ekspor', async()=>({status:'PARTIAL', reason:'Struktur paket diperiksa. Eksekusi dalam aplikasi Laravel terpisah belum diuji.'}));
  } finally { fs.rmSync(folder, {recursive:true, force:true, maxRetries:5, retryDelay:200}); }
};
