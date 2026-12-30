// Menguji pengeditan dan pratinjau desain.
module.exports=async function({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send}) {
  const select=selector=>canvas(`(()=>{const e=[...root.querySelectorAll(${JSON.stringify(selector)})].find(n=>UIGEditorDeletion.kind(n,root));if(!e)throw Error('Missing editable '+${JSON.stringify(selector)});
    e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return e.getAttribute('data-uig-editor-id');})()`);
  const count=selector=>canvas(`[...root.querySelectorAll(${JSON.stringify(selector)})].filter(e=>!e.closest('[data-uig-editor-ui]')&&UIGEditorDeletion.kind(e,root)).length`);
  const undo=async()=>{await click('#editorUndoBtn');await ready();await sleep(200);};
  const redo=async()=>{await click('#editorRedoBtn');await ready();await sleep(200);};
  const allowConfirm=()=>ev("window.confirm=()=>{throw Error('Native confirmation used')}");
  const confirmDelete=async selector=>{
    await click(selector);
    assert.equal(await ev("document.querySelector('#editorDeleteDialog').open"), true, 'Custom dialog');
    await click('#editorDeleteConfirmBtn');await sleep(100);
  };
  const cancelDelete=async selector=>{
    await click(selector);
    assert.equal(await ev("document.querySelector('#editorDeleteDialog').open"), true, 'Custom dialog');
    await click('#editorDeleteCancelBtn');await sleep(100);
  };
  const target=type=>'#canvasDeleteActions [data-delete-target='+type+']';
  if(process.env.EDITOR_DELETION_DIALOG_TEST==='1') await test('Dialog: fokus, Escape, scroll dan pembatalan', async()=>{
    await allowConfirm();
    await select('article');
    const before=await count('article');
    const viewport=()=>ev("({window:scrollY,screen:document.querySelector('.device-screen').scrollTop,frame:document.querySelector('#mockup iframe[data-bundled-template]')?.contentWindow.scrollY||0})");
    const opener=target('card');
    await ev("document.querySelector("+JSON.stringify(opener)+").focus({preventScroll:true})");
    const initial=await viewport();
    await click(opener);
    assert.equal(await ev("document.querySelector('#editorDeleteDialog').open"), true);
    assert.equal(await ev("document.activeElement.id"), 'editorDeleteCancelBtn');
    assert.ok(await ev("!!document.querySelector('#editorDeleteDescription').textContent.trim()"));
    await shot('modal-hapus-kartu');
    await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Tab', code:'Tab', windowsVirtualKeyCode:9});
    await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Tab', code:'Tab', windowsVirtualKeyCode:9});
    assert.equal(await ev("document.activeElement.id"), 'editorDeleteConfirmBtn');
    await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
    await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
    await sleep(150);
    assert.equal(await ev("document.querySelector('#editorDeleteDialog').open"), false);
    assert.equal(await count('article'), before);
    assert.equal(await ev("document.activeElement.matches("+JSON.stringify(opener)+")"), true);
    const after=await viewport();assert.deepEqual(after, initial, 'Scroll changed on cancel');
    await click(opener);await click('#editorDeleteCancelBtn');
    assert.equal(await count('article'), before);
    return {before, initial, after, focusRestored:true};
  });
  if(process.env.EDITOR_DELETION_DIALOG_TEST==='1') await test('Dialog responsif dan perlindungan klik ganda', async()=>{
    await select('article');
    const before=await count('article');
    await click(target('card'));
    try {
      for(const width of [320, 375, 768, 1440]) {
        await send('Emulation.setDeviceMetricsOverride', {width, height:900, deviceScaleFactor:1, mobile:false});
        const rect=await ev("(()=>{const r=document.querySelector('#editorDeleteDialog').getBoundingClientRect();return {left:r.left,right:r.right,viewport:innerWidth}})()");
        assert.ok(rect.left>=0&&rect.right<=rect.viewport, 'Dialog overflow '+JSON.stringify(rect));
      }
      await ev("(()=>{const b=document.querySelector('#editorDeleteConfirmBtn');b.click();b.click();})()");
      await sleep(150);assert.equal(await count('article'), before-1);
      await undo();assert.equal(await count('article'), before);
      return {widths:[320, 375, 768, 1440], singleDeletion:true};
    } finally {
      await send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
      if(await ev("document.querySelector('#editorDeleteDialog').open")) await click('#editorDeleteCancelBtn');
    }
  });
  await test('Elemen teks, gambar, tombol dan pembatalan bagian', async()=>{
    await allowConfirm();
    const results=[];
    for(const selector of ['h1', 'img', 'button']) {
      const before=await count(selector);assert.ok(before>0);
      await select(selector);assert.equal(await ev('!document.querySelector('+JSON.stringify(target('element'))+').closest("[hidden]")'), true);
      await click(target('element'));assert.equal(await count(selector), before-1, 'Delete '+selector);
      await undo();assert.equal(await count(selector), before, 'Undo '+selector);
      await redo();assert.equal(await count(selector), before-1, 'Redo '+selector);
      await undo();results.push(selector);
    }
    const headings=await count('h1'), paragraphs=await count('p');
    await select('h1');await click(target('element'));
    await select('p');await click(target('element'));
    assert.equal(await count('h1'), headings-1);assert.equal(await count('p'), paragraphs-1);
    await undo();await undo();
    assert.equal(await count('h1'), headings);assert.equal(await count('p'), paragraphs);
    await select('section');
    const before=await count('section');await cancelDelete(target('section'));
    assert.equal(await count('section'), before);
    await confirmDelete(target('section'));assert.equal(await count('section'), before-1);
    await undo();assert.equal(await count('section'), before);
    return {elements:results, section:true, cancel:true};
  });
  await test('Kartu React, reflow dan Undo pada tiga perangkat', async()=>{
    await allowConfirm();
    const selector='article';
    const before=await count(selector);assert.ok(before>1);
    const layouts=[];
    for(const device of ['desktop', 'tablet', 'mobile']) {
      await click('#deviceSeg [data-device='+device+']');await sleep(400);
      await select(selector);
      await ev("document.querySelector('#device').scrollIntoView({block:'center',behavior:'instant'})");
      await canvas(`(()=>{root.querySelector('article').scrollIntoView({block:'center',behavior:'instant'});return true;})()`);
      await shot(device+'-before');
      const geometry=()=>canvas(`[...root.querySelectorAll('article')].slice(0,6).map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})`);
      const old=await geometry();
      await confirmDelete(target('card'));assert.equal(await count(selector), before-1);
      const next=await geometry();assert.ok(next.every(r=>r.w>0&&r.h>0));
      assert.ok(next.every(r=>r.x>=-2&&r.x+r.w<=(device==='mobile'?392:device==='tablet'?770:2000)), 'Card outside viewport');
      await shot(device+'-after');
      await undo();assert.equal(await count(selector), before);
      await shot(device+'-undo');
      layouts.push({device, before:old, after:next});
    }
    return layouts;
  });
  await test('Perpindahan, resize dan viewport setelah penghapusan', async()=>{
    await allowConfirm();
    await select('h1');await click(target('element'));await undo();
    const section=await canvas(`(()=>{const e=[...root.querySelectorAll('section')].find(a=>[...a.parentElement.children].some(b=>b!==a&&UIGHybridLayout.canPlace(a,b,root)));
      if(!e)throw Error('No movable section');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return e.getAttribute('data-uig-editor-id');})()`);
    assert.ok(section);
    const index=()=>canvas(`(()=>{const e=root.querySelector('[data-uig-editor-id="'+${JSON.stringify(section)}+'"]');return [...e.parentElement.children].indexOf(e);})()`);
    const before=await index();
    await canvas(`(()=>{const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]');
      b.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',shiftKey:true,bubbles:true,cancelable:true}));return true;})()`);
    assert.notEqual(await index(), before, 'Move section');
    const scroll=()=>canvas('w.scrollY');const y=await scroll();await undo();assert.equal(await index(), before);
    assert.ok(Math.abs(await scroll()-y)<=5, 'Undo viewport jump');
    await select('img');
    const resize=await canvas(`(()=>{const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Ubah ukuran"]');
      if(!b||b.style.display==='none')return false;b.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));return true;})()`);
    assert.ok(resize, 'Resize handle');await undo();
    const autoScroll=await canvas(`(async()=>{w.scrollTo({top:0,behavior:'instant'});await new Promise(r=>setTimeout(r,100));
      const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]'),r=b.getBoundingClientRect();
      const fire=(el,type,x,y)=>el.dispatchEvent(new w.PointerEvent(type,{bubbles:true,cancelable:true,pointerId:42,button:0,clientX:x,clientY:y}));
      const before=w.scrollY;fire(b,'pointerdown',r.left+4,r.top+4);fire(d,'pointermove',w.innerWidth/2,w.innerHeight-8);
      await new Promise(r=>setTimeout(r,450));const after=w.scrollY;fire(d,'pointercancel',0,0);return {before,after};})()`);
    assert.ok(autoScroll.after>autoScroll.before+20, 'Auto-scroll after deletion');return {move:true, resize, viewport:true, autoScroll};
  });
  await test('Halaman dilindungi, navigasi, riwayat dan draft MySQL', async()=>{
    await allowConfirm();
    const pages=()=>ev("[...document.querySelectorAll('#prototypePages [data-prototype-page]')].map(e=>e.dataset.prototypePage)");
    const original=await pages();assert.ok(original.length>2);
    assert.equal(await ev("[...document.querySelectorAll('#prototypePages [data-delete-page]')].some(e=>e.dataset.deletePage==="+JSON.stringify(original[0])+")"), false);
    await click('[data-prototype-page="Tentang"]');await ready();
    await confirmDelete('[data-delete-page="Tentang"]');await ready();
    assert.ok(!(await pages()).includes('Tentang'));
    await undo();assert.ok((await pages()).includes('Tentang'));
    assert.equal(await ev('document.querySelector("#prototypePages .active").dataset.prototypePage'), 'Tentang');
    await click('[data-prototype-page="Beranda"]');await ready();
    const page='Menu';assert.ok(original.includes(page));
    const del='[data-delete-page="'+page+'"]';
    await cancelDelete(del);assert.deepEqual(await pages(), original);
    await confirmDelete(del);await ready();
    assert.ok(!(await pages()).includes(page));
    await click('#deviceSeg [data-device=mobile]');await sleep(400);
    // Template links are intentionally intercepted while editing. Test the
    // mobile navigation in preview mode, then return to the editor.
    await click('#editMockupBtn');
    await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-finished")'), 'preview mode');
    await until(()=>canvas("!!d.__uigDeletedPageNavigation"), 'mobile navigation binding');
    const mobile=await canvas(`(()=>{const b=d.querySelector('button[aria-label*="menu navigasi"]');b.click();
      const m=d.querySelector('[data-uig-editor-ui=deleted-page-menu]');const result={open:!!m&&!m.hidden,links:[...m.querySelectorAll('a')].map(a=>a.dataset.prototypePage)};
      b.click();return result;})()`);
    assert.ok(mobile.open&&!mobile.links.includes(page), 'Mobile navigation');
    await canvas(`(()=>{const b=d.querySelector('button[aria-label*="menu navigasi"]');b.click();
      d.querySelector('[data-uig-editor-ui=deleted-page-menu] [data-prototype-page="Tentang"]').click();return true;})()`);
    await until(()=>canvas(`d.URL.includes('route=%2Ftentang')`), 'mobile page');
    await click('#editMockupBtn');await ready();
    assert.equal(await ev('document.querySelector("#prototypePages .active").dataset.prototypePage'), 'Tentang');
    await click('[data-prototype-page="Beranda"]');await ready();
    const links=()=>canvas(`[...root.querySelectorAll('nav a')].filter(a=>UIGEditorDeletion.pageTarget(a,
      Object.fromEntries(Object.entries(TEMPLATES.pendoporasa.pageFiles).map(([k,v])=>[k,new URL(v,location.origin+'/assets/template-sites/pendoporasa-preview/').href])),d.URL)===${JSON.stringify(page)}).length`);
    assert.equal(await links(), 0);
    await undo();assert.deepEqual(await pages(), original);
    await redo();assert.ok(!(await pages()).includes(page));
    const saved= "window.__saved?.findLast(r=>r.id&&JSON.parse(r.body).payload?.state?.templatePages?.length>1&&!JSON.parse(r.body).payload.state.templatePages.includes('Menu'))";
    await until(()=>ev('!!('+saved+')'), 'deleted page saved');
    const id=await ev('('+saved+').id');
    const exportValid=await ev(`(()=>{const s=JSON.parse((${saved}).body).payload.state;const html=buildMockupHtml(s);
      return !html.includes('data-export-page="Menu"')&&html.includes('data-export-page="Beranda"');})()`);
    assert.equal(exportValid, true, 'Export page list');
    const exportRendered=await ev(`(async()=>{
      const s=JSON.parse((${saved}).body).payload.state, f=document.createElement('iframe');
      f.style.cssText='position:fixed;left:0;top:0;width:700px;height:500px;z-index:2147483000';
      f.srcdoc=buildMockupHtml(s);document.body.append(f);
      try {
        for(let i=0;i<200;i++){
          const d=f.contentDocument, inner=d?.querySelector('[data-export-page-content] iframe[data-bundled-template]')?.contentDocument;
          if(inner?.body?.querySelector('header')&&inner.__uigExportReady) return {ready:true};
          await new Promise(r=>setTimeout(r,100));
        }
        return {ready:false};
      } finally {f.remove();}
    })()`);
    assert.equal(exportRendered.ready, true, 'Export preview initialization');
    await nav('/dashboard?deletion-resume=1#projects');
    const card='[data-workspace-action=continue][data-id="'+id+'"]';
    await until(()=>ev('!!document.querySelector('+JSON.stringify(card)+')'), 'draft card');
    await click(card);await ready();assert.ok(!(await pages()).includes(page));
    assert.equal(await links(), 0);
    const remaining=await pages();
    await ev(`(()=>{const fetchOriginal=window.fetch.bind(window);window.fetch=async(...args)=>{
      const response=await fetchOriginal(...args);
      if(String(args[0]).endsWith('/projects')&&args[1]?.method==='POST'&&response.ok) window.__projectSaved=await response.clone().json();
      return response;};})()`);
    await click('#editMockupBtn');await click('#saveBtn');
    await ev("document.querySelector('#saveForm').requestSubmit()");
    await until(()=>ev('!!window.__projectSaved?.project?.id'), 'saved project', 30000);
    const project=await ev('({id:window.__projectSaved.project.id,deleted:window.__projectSaved.project.application?.deletedTemplatePages})');
    assert.ok(project.deleted?.includes(page), 'Project snapshot deletion marker');
    const zip=await ev(`(async()=>{const s=window.__projectSaved.project;
      const r=await fetch('/projects/${project.id}/export/html',{method:'POST',headers:{'Content-Type':'application/json',
        'Accept':'application/zip','X-CSRF-TOKEN':document.querySelector('meta[name="csrf-token"]').content},
        body:JSON.stringify({exportHtml:buildMockupHtml(s)})});
      const bytes=new Uint8Array(await r.arrayBuffer());return {status:r.status,signature:[...bytes.slice(0,4)],size:bytes.length};})()`);
    assert.equal(zip.status, 200, 'Project export');assert.deepEqual(zip.signature, [80, 75, 3, 4]);
    return {original, remaining, restored:true, exportChecked:exportValid, projectSaved:true, zip};
  });
  await test('Pemeriksaan dasar seluruh katalog', async()=>{
    const keys=await ev('Object.keys(TEMPLATES)');assert.equal(keys.length, 14);
    assert.equal(await ev("UIGEditorDeletion.canDeletePage(['Home'],'Home')"), false);
    const rows=[];
    for(const key of keys) {
      const row=await ev(`(async()=>{const t=TEMPLATES[${JSON.stringify(key)}],f=document.createElement('iframe');
        f.style.cssText='position:fixed;left:-10000px;width:390px;height:650px';
        const loaded=new Promise((resolve,reject)=>{f.onload=resolve;setTimeout(()=>reject(Error('load timeout')),15000);});
        if(t.bundle) f.src=bundledTemplateUrl(t,t.pages[0]); else f.srcdoc='<html><body>'+t.render('Uji')+'</body></html>';
        document.body.append(f);await loaded;
        for(let i=0;i<100&&!f.contentDocument?.body?.querySelector('h1,h2,article,section,img');i++) await new Promise(r=>setTimeout(r,50));
        const root=f.contentDocument.body,clone=root.cloneNode(true),candidate=[...clone.querySelectorAll('h1,h2,p,img,button,article,section')]
          .find(e=>UIGEditorDeletion.kind(e,clone));
        const kind=UIGEditorDeletion.kind(candidate,clone),removed=candidate?UIGEditorDeletion.remove(candidate,clone):false;
        const protectedRoot=!UIGEditorDeletion.remove(clone,clone);
        f.remove();return {key:${JSON.stringify(key)},kind,removed,protectedRoot,pages:t.pages.length};})()`);
      assert.ok(row.removed&&row.protectedRoot, row.key);rows.push(row);
    }
    return rows;
  });
  await test('Template statis dan pemisahan alur AI', async()=>{
    await nav('/dashboard?deletion-static=1#generator');
    await until(()=>ev('!!document.querySelector("[data-generation-mode=template]")&&!document.querySelector("#methodSection").hidden'), 'method');
    await click('[data-generation-mode=template]');await until(()=>ev('!!document.querySelector("[data-use-template=kindergarten]")'), 'gallery');
    await click('[data-use-template=kindergarten]');await input('#appNameInput', 'Uji penghapusan statis');
    await click('#recommendBtn');await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'preview');
    await click('#editMockupBtn');await ready();await allowConfirm();
    const before=await count('h1');await select('h1');await click(target('element'));assert.equal(await count('h1'), before-1);
    await undo();assert.equal(await count('h1'), before);
    const images=await count('.mk-img');assert.ok(images>0);
    await select('.mk-img');await click(target('element'));assert.equal(await count('.mk-img'), images-1);
    await undo();assert.equal(await count('.mk-img'), images);
    await confirmDelete('[data-delete-page="Program"]');await ready();
    assert.equal(await ev('!!document.querySelector(\'[data-prototype-page="Program"]\')'), false);
    await undo();assert.equal(await ev('!!document.querySelector(\'[data-prototype-page="Program"]\')'), true);
    await nav('/dashboard?deletion-ai=1#generator');
    await until(()=>ev('!!document.querySelector("[data-generation-mode=ai]")&&!document.querySelector("#methodSection").hidden'), 'AI method');
    await click('[data-generation-mode=ai]');
    assert.equal(await ev('document.querySelector("#canvasDeleteActions").hidden'), true);
    return {staticUndo:true, aiControlsHidden:true};
  });
};
