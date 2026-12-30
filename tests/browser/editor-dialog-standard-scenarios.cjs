// Menguji pengeditan dan pratinjau desain.
module.exports=async function({ev, click, canvas, test, shot, ready, sleep, assert, send, nav, input, until}) {
  const select=selector=>canvas(`(()=>{const e=[...root.querySelectorAll(${JSON.stringify(selector)})].find(e=>UIGEditorDeletion.kind(e,root));
    if(!e)throw Error('Missing target');e.click();return e.dataset.uigEditorId;})()`);
  const open=type=>click('#canvasDeleteActions [data-delete-target='+type+']');
  const details=()=>ev(`(()=>{const d=document.querySelector('#editorDeleteDialog');return {open:d.open,title:document.querySelector('#editorDeleteTitle').textContent,
    description:document.querySelector('#editorDeleteDescription').textContent,name:document.querySelector('#editorDeleteDescription strong')?.textContent||null,
    note:document.querySelector('#editorDeleteNote').textContent,action:document.querySelector('#editorDeleteConfirmBtn').textContent,
    focus:document.activeElement.id,notice:d.classList.contains('is-notice')};})()`);
  const cancel=()=>click('#editorDeleteCancelBtn');
  const selectedId=()=>canvas("root.querySelector('.canvas-selected-element')?.dataset.uigEditorId");
  await test('Kartu: nama dalam kalimat, tombol dan pembatalan', async()=>{
    await select('article');const selection=await selectedId(), before=await canvas("root.querySelectorAll('article').length");
    await open('card');const d=await details();assert.ok(d.open&&d.name);
    assert.equal(d.title, 'Hapus kartu?');assert.equal(d.action, 'Hapus kartu');
    assert.ok(d.description.includes('Kartu “'+d.name+'” beserta seluruh isinya'));
    assert.ok(d.note.includes('Undo'));assert.equal(d.focus, 'editorDeleteCancelBtn');
    await shot('kartu');await cancel();assert.equal(await canvas("root.querySelectorAll('article').length"), before);
    assert.ok(selection);assert.equal(await selectedId(), selection);
    await open('card');await ev("(()=>{const b=document.querySelector('#editorDeleteConfirmBtn');b.click();b.click();})()");await sleep(150);
    assert.equal(await canvas("root.querySelectorAll('article').length"), before-1);
    await click('#editorUndoBtn');await ready();assert.equal(await canvas("root.querySelectorAll('article').length"), before);
    await click('#editorRedoBtn');await ready();assert.equal(await canvas("root.querySelectorAll('article').length"), before-1);
    await click('#editorUndoBtn');await ready();return d;
  });
  await test('Bagian: kalimat, Escape dan fokus', async()=>{
    await select('section');const selection=await selectedId();await open('section');const d=await details();
    assert.equal(d.title, 'Hapus bagian?');assert.equal(d.action, 'Hapus bagian');assert.ok(d.description.includes('seluruh elemen'));
    await shot('bagian');
    await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
    await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
    await sleep(100);assert.equal((await details()).open, false);
    assert.equal(await ev('document.activeElement.dataset.deleteTarget'), 'section');
    assert.ok(selection);assert.equal(await selectedId(), selection);return d;
  });
  await test('Halaman: konfirmasi dan Undo', async()=>{
    await click('[data-delete-page="Menu"]');const d=await details();
    assert.equal(d.title, 'Hapus halaman?');assert.equal(d.name, 'Menu');assert.equal(d.action, 'Hapus halaman');
    assert.ok(d.description.includes('dari proyek'));await shot('halaman');await cancel();
    await click('[data-delete-page="Menu"]');await click('#editorDeleteConfirmBtn');await ready();
    assert.equal(await ev('!!document.querySelector(\'[data-prototype-page="Menu"]\')'), false);
    await click('#editorUndoBtn');await ready();assert.equal(await ev('!!document.querySelector(\'[data-prototype-page="Menu"]\')'), true);
    return d;
  });
  await test('Nama panjang dan modal responsif', async()=>{
    await select('article');
    const original=await canvas(`(()=>{const e=root.querySelector('.canvas-selected-element h3');if(!e)throw Error('No heading');
      const value=e.textContent;e.textContent='<Nama panjang> '+('Judul berita sangat panjang '.repeat(30));return value;})()`);
    try {
      await open('card');const d=await details();assert.ok(d.name.startsWith('<Nama panjang>'));
      for(const width of [320, 375, 768, 1440]){
        await send('Emulation.setDeviceMetricsOverride', {width, height:900, deviceScaleFactor:1, mobile:false});
        const box=await ev("(()=>{const d=document.querySelector('#editorDeleteDialog'),r=d.getBoundingClientRect();return {left:r.left,right:r.right,viewport:innerWidth,scroll:d.scrollWidth,width:d.clientWidth}})()");
        assert.ok(box.left>=0&&box.right<=box.viewport&&box.scroll<=box.width+1, 'Overflow '+JSON.stringify(box));
      }
      await shot('nama-panjang');
      await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Tab', code:'Tab', windowsVirtualKeyCode:9});
      await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Tab', code:'Tab', windowsVirtualKeyCode:9});
      assert.equal((await details()).focus, 'editorDeleteConfirmBtn');await cancel();
    } finally {
      await send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
      if((await details()).open)await cancel();
      await canvas(`(()=>{root.querySelector('.canvas-selected-element h3').textContent=${JSON.stringify(original)};return true;})()`);
    }
    return {widths:[320, 375, 768, 1440]};
  });
  await test('Peringatan batas riwayat dan penutupan', async()=>{
    await select('article');
    await canvas("(()=>{const n=d.createElement('div');n.id='test-history-limit';n.hidden=true;n.textContent='x'.repeat(2500001);root.append(n);return true;})()");
    try {
      await open('card');const d=await details();assert.ok(d.open&&d.notice);
      assert.equal(d.title, 'Penghapusan tidak tersedia');assert.equal(d.action, 'Tutup');
      assert.equal(d.focus, 'editorDeleteConfirmBtn');await shot('peringatan');
      await click('#editorDeleteConfirmBtn');return d;
    } finally {
      if((await details()).open)await click('#editorDeleteConfirmBtn');
      await canvas("d.getElementById('test-history-limit')?.remove()");
    }
  });
  for (const key of ['lantera', 'velora']) {
    await test('Dialog bersama pada '+key, async()=>{
      await nav('/dashboard?dialog-standard='+key+'#generator');
      await until(()=>ev('document.readyState==="complete" && !!document.querySelector("[data-generation-mode=template]") && !document.querySelector("#methodSection").hidden'), 'dashboard');
      await click('[data-generation-mode=template]');
      await until(()=>ev('!!document.querySelector('+JSON.stringify('[data-use-template='+key+']')+')'), 'gallery');
      await click('[data-use-template='+key+']');await input('#appNameInput', 'Uji dialog '+key);
      await click('#recommendBtn');await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'preview');
      await click('#editMockupBtn');await ready();
      const kind=await canvas(`(()=>{const e=[...root.querySelectorAll('article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,section')]
        .find(e=>['card','section'].includes(UIGEditorDeletion.kind(e,root)));if(!e)throw Error('No dialog target');
        e.click();return UIGEditorDeletion.kind(e,root);})()`);
      await open(kind);const d=await details();
      assert.equal(d.title, kind==='card'?'Hapus kartu?':'Hapus bagian?');
      assert.ok(d.note.includes('Undo'));await cancel();assert.equal((await details()).open, false);
      return {kind, title:d.title};
    });
  }
};
