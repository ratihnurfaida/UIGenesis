// Menguji pengeditan dan pratinjau desain.
module.exports=async function({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send}) {
  const point=async selector=>{
    await ev(`(()=>{const f=document.querySelector('#mockup iframe[data-bundled-template]'),e=f.contentDocument.body.querySelector(${JSON.stringify(selector)}),s=document.querySelector('.device-screen');
      if(!e)throw Error('Missing '+${JSON.stringify(selector)});
      s.scrollIntoView({block:'center',behavior:'instant'});
      const sr=s.getBoundingClientRect(),fr=f.getBoundingClientRect(),r=e.getBoundingClientRect(),sy=fr.height/f.offsetHeight;
      s.scrollTop+=(fr.top+(r.top+r.height/2)*sy-(Math.max(sr.top,90)+Math.min(sr.bottom,innerHeight))/2);
      const next=f.getBoundingClientRect().top+(e.getBoundingClientRect().top+e.getBoundingClientRect().height/2)*sy;
      if(next<100||next>innerHeight-20)window.scrollBy({top:next-innerHeight*.55,behavior:'instant'});
    })()`);
    await sleep(250);
    return ev(`(()=>{const f=document.querySelector('#mockup iframe[data-bundled-template]'),d=f.contentDocument,e=d.body.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect(),fr=f.getBoundingClientRect();
      const probes=[[r.left+2,r.top+2],[r.right-2,r.top+2],[r.left+2,r.bottom-3],[r.right-2,r.bottom-3]];
      const [x,y]=probes.find(([x,y])=>d.elementFromPoint(x,y)===e)||probes[0];
      const sx=fr.width/f.offsetWidth,sy=fr.height/f.offsetHeight;
      const hit=d.elementFromPoint(x,y),tx=fr.left+x*sx,ty=fr.top+y*sy,outer=document.elementFromPoint(tx,ty);
      return {x:tx,y:ty,hit:hit?.tagName,outer:outer?.tagName,contains:hit===e||e.contains(hit)};})()`);
  };
  const realClick=async selector=>{
    let p;
    for(let i=0;i<12;i++){
      p=await point(selector);
      if(p.contains&&p.outer==='IFRAME')break;
      await ev(`(()=>{const s=document.querySelector('.device-screen'),r=s.getBoundingClientRect(),y=${p.y};
        const top=Math.max(95,r.top),bottom=Math.min(innerHeight-10,r.bottom),center=(top+bottom)/2;
        s.scrollTop+=y-center;
        if(r.top>innerHeight/2||r.bottom<150)window.scrollBy({top:r.top-innerHeight*.2,behavior:'instant'});
      })()`);
    }
    assert.ok(p.contains&&p.outer==='IFRAME', 'Target obscured '+JSON.stringify(p));
    await send('Input.dispatchMouseEvent', {type:'mouseMoved', x:p.x, y:p.y});
    await send('Input.dispatchMouseEvent', {type:'mousePressed', x:p.x, y:p.y, button:'left', clickCount:1});
    await send('Input.dispatchMouseEvent', {type:'mouseReleased', x:p.x, y:p.y, button:'left', clickCount:1});
  };
  const sample=()=>canvas(`(()=>{const e=root.querySelector('.canvas-selected-element'),o=d.querySelector('[data-uig-editor-ui=layout]'),r=e?.getBoundingClientRect();
    return {id:e?.dataset.uigEditorId||null,tag:e?.tagName||null,visible:!!e&&e.isConnected&&!!e.getClientRects().length&&w.getComputedStyle(e).visibility!=='hidden',
      overlay:o? w.getComputedStyle(o).display:null,hash:w.location.hash,rect:r?{w:r.width,h:r.height}:null};})()`);
  if(process.env.EDITOR_SELECTION_BASELINE==='1'){
    await test('Reproduksi klik kartu Lantera', async()=>{
      await canvas(`(()=>{window.parent.__selectionEvents=[];const log=e=>window.parent.__selectionEvents.push({type:e.type,tag:e.target?.tagName,cls:e.target?.className?.toString().slice(0,50),hash:w.location.hash});
        for(const type of ['pointerdown','pointerup','click'])d.addEventListener(type,log,true);
        w.addEventListener('hashchange',()=>window.parent.__selectionEvents.push({type:'hashchange',hash:w.location.hash}));return true;})()`);
      await realClick('#hc article');const immediate=await sample();await sleep(900);const later=await sample();
      await shot('baseline-lantera');return {events:await ev('window.__selectionEvents'), immediate, later};
    });return;
  }
  await test('Klik kartu Lantera stabil setelah navigasi bawaan dicegah', async()=>{
    await realClick('#hc article');const first=await sample();await sleep(2200);const later=await sample();
    assert.equal(first.tag, 'ARTICLE');assert.ok(first.id&&later.id===first.id&&later.visible&&later.overlay==='block', JSON.stringify({first, later}));
    assert.equal(later.hash, first.hash);await shot('lantera-kartu-terpilih');return {first, later};
  });
  const select=selector=>canvas(`(()=>{const e=root.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing target');
    e.click();return root.querySelector('.canvas-selected-element')?.getAttribute('data-uig-editor-id');})()`);
  await test('Anak kartu, induk dan panel properti', async()=>{
    const image=await select('#hc article .thumb');assert.ok(image);
    await click('#canvasParentActions [data-select-parent=card]');
    assert.equal((await sample()).tag, 'ARTICLE');
    const heading=await select('#hc article h3');assert.ok(heading);
    await input('#canvasTextInput', 'Judul uji seleksi');
    await sleep(2100);
    const selected=await sample();assert.equal(selected.id, heading);assert.ok(selected.visible);
    assert.equal(await canvas("root.querySelector('#hc article h3').textContent"), 'Judul uji seleksi');
    await until(()=>ev("!!window.__saved?.findLast(r=>r.id&&r.body.includes('Judul uji seleksi'))"), 'autosave');
    await click('#editorUndoBtn');await ready();await click('#editorRedoBtn');await ready();
    return {image, heading, selected, autosaved:true};
  });
  await test('Pemulihan referensi ketika DOM diganti', async()=>{
    const id=await select('#hc article h3');
    await canvas(`(()=>{const e=root.querySelector('.canvas-selected-element');e.replaceWith(e.cloneNode(true));return true;})()`);
    await sleep(300);const restored=await sample();
    assert.equal(restored.id, id);assert.ok(restored.visible&&restored.overlay==='block');return restored;
  });
  await test('Drag, resize dan auto-scroll mempertahankan pilihan', async()=>{
    await select('#hc article');
    const moved=await canvas(`(()=>{const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]');
      if(!b)throw Error('No move handle');b.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',shiftKey:true,bubbles:true,cancelable:true}));return true;})()`);
    assert.ok(moved);await click('#editorUndoBtn');await ready();
    await select('#hc article');
    const resized=await canvas(`(()=>{const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Ubah ukuran"]');
      if(!b||b.style.display==='none')throw Error('No resize handle');
      b.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));
      return !!root.querySelector('.canvas-selected-element')?.style.width;})()`);
    assert.ok(resized);await click('#editorUndoBtn');await ready();await select('#hc article');
    await point('#hc article');
    const interaction=await canvas(`(async()=>{const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]');
      const r=b.getBoundingClientRect(),fire=(el,type,x,y)=>el.dispatchEvent(new w.PointerEvent(type,{bubbles:true,cancelable:true,pointerId:42,button:0,clientX:x,clientY:y}));
      const screen=window.parent.document.querySelector('.device-screen'),frame=w.frameElement,fr=frame.getBoundingClientRect(),sr=screen.getBoundingClientRect();
      const sy=fr.height/frame.offsetHeight,sx=fr.width/frame.offsetWidth,bottom=Math.min(sr.bottom,window.parent.innerHeight)-8;
      const before=screen.scrollTop;
      fire(b,'pointerdown',r.left+3,r.top+3);fire(d,'pointermove',(sr.left+sr.width/2-fr.left)/sx,(bottom-fr.top)/sy);
      await new Promise(r=>setTimeout(r,500));const after=screen.scrollTop;
      fire(d,'pointercancel',0,0);return {before,after,selected:!!root.querySelector('.canvas-selected-element')};})()`);
    assert.ok(interaction.selected&&interaction.after>interaction.before+10, 'Auto-scroll '+JSON.stringify(interaction));
    return {keyboardMove:moved, resize:resized, autoScroll:interaction};
  });
  await test('Modal hapus, batal, Undo/Redo dan penyeimbangan', async()=>{
    await select('#hc article');const before=await canvas("root.querySelectorAll('#hc article').length");
    await click('#canvasDeleteActions [data-delete-target=card]');assert.ok(await ev("document.querySelector('#editorDeleteDialog').open"));
    await click('#editorDeleteCancelBtn');assert.equal(await canvas("root.querySelectorAll('#hc article').length"), before);
    await click('#canvasDeleteActions [data-delete-target=card]');await click('#editorDeleteConfirmBtn');await sleep(200);
    assert.equal(await canvas("root.querySelectorAll('#hc article').length"), before-1);
    await click('#editorUndoBtn');await ready();assert.equal(await canvas("root.querySelectorAll('#hc article').length"), before);
    await click('#editorRedoBtn');await ready();assert.equal(await canvas("root.querySelectorAll('#hc article').length"), before-1);
    await click('#editorUndoBtn');await ready();return {cancel:true, undo:true, redo:true};
  });
  await test('Desktop, Tablet, Mobile dan pemulihan draft', async()=>{
    const modes=[];
    for(const mode of ['desktop', 'tablet', 'mobile']){
      await click('#deviceSeg [data-device='+mode+']');await sleep(400);
      await select('#hc article h3');const first=await sample();await sleep(700);const later=await sample();
      assert.ok(first.id&&first.id===later.id&&later.visible, 'Selection lost '+mode);modes.push(mode);
    }
    const saved="window.__saved?.findLast(r=>r.id&&r.body.includes('Judul uji seleksi'))";
    await until(()=>ev('!!('+saved+')'), 'draft saved');const id=await ev('('+saved+').id');
    await nav('/dashboard?selection-resume=1#projects');
    const card='[data-workspace-action=continue][data-id="'+id+'"]';
    await until(()=>ev('!!document.querySelector('+JSON.stringify(card)+')'), 'draft card');
    await click(card);
    await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-edit") || document.querySelector("#generatorFlow").classList.contains("stage-mockup") || document.querySelector("#generatorFlow").classList.contains("stage-finished")'), 'restored flow');
    if(!await ev('document.querySelector("#generatorFlow").classList.contains("stage-edit")')) await click('#editMockupBtn');
    await ready();
    await select('#hc article h3');assert.ok((await sample()).visible);return {modes, restored:true};
  });
  const keys=await ev('Object.keys(TEMPLATES)');
  for(const key of keys) await test('Seleksi template '+key, async()=>{
    await nav('/dashboard?selection-catalog='+encodeURIComponent(key)+'#generator');
    await until(()=>ev('document.readyState==="complete" && !!document.querySelector("[data-generation-mode=template]") && !document.querySelector("#methodSection").hidden'), 'dashboard');
    await click('[data-generation-mode=template]');
    await until(()=>ev('!!document.querySelector('+JSON.stringify('[data-use-template='+key+']')+')'), 'gallery');
    await click('[data-use-template='+key+']');await input('#appNameInput', 'Uji seleksi '+key);await click('#recommendBtn');
    await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'preview');
    await click('#editMockupBtn');await ready();
    const result=await canvas(`(()=>{const visible=e=>e.getClientRects().length&&e.getBoundingClientRect().width>0;
      const cards=[...root.querySelectorAll('article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*="product-card"],[class*="post-card"]')]
        .filter(e=>UIGEditorDeletion.kind(e,root)==='card'&&visible(e));
      const e=cards[0]||[...root.querySelectorAll('h1,h2,h3,p,img,.mk-img')].find(e=>UIGEditorDeletion.kind(e,root)&&visible(e));
      if(!e)throw Error('No selectable element');e.click();const selected=root.querySelector('.canvas-selected-element');
      if(selected!==e)throw Error('Unexpected selection '+selected?.tagName+' instead of '+e.tagName);
      let text=null,image=null;
      if(cards.length){
        const h=[...e.querySelectorAll('h1,h2,h3,h4,p')].find(visible);
        if(h){h.click();text=root.querySelector('.canvas-selected-element')===h;}
        const img=[...e.querySelectorAll('img,.mk-img,.thumb,.im')].find(n=>visible(n)&&(n.tagName==='IMG'||n.classList.contains('mk-img')||w.getComputedStyle(n).backgroundImage.includes('url(')));
        if(img){img.click();image=root.querySelector('.canvas-selected-element')===img;}
      }
      const active=root.querySelector('.canvas-selected-element');
      return {id:active?.dataset.uigEditorId,tag:active?.tagName,card:!!cards.length,text,image};})()`);
    await sleep(1000);
    const stable=await canvas("root.querySelector('.canvas-selected-element')?.dataset.uigEditorId");
    assert.ok(result.id&&stable===result.id, 'Selection changed '+JSON.stringify(result));
    assert.notEqual(result.text, false, 'Card text selection');assert.notEqual(result.image, false, 'Card image selection');return result;
  });
};
