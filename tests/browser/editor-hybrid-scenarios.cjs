// Menguji pengeditan dan pratinjau desain.
module.exports=async function({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send}) {
  const select=async selector=>canvas(`(()=>{const e=root.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Element missing');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return e.getAttribute('data-uig-editor-id');})()`);
  const gesture=async(mode, dx, dy, targetSelector=null, cancel=false, pointerType='mouse')=>canvas(`(()=>{
    const doc=root.ownerDocument, handle=doc.querySelector('[data-uig-editor-ui=layout] button[aria-label^="${mode==='move'?'Pindahkan':'Ubah ukuran'}"]');
    if(!handle||handle.style.display==='none')throw Error('Handle unavailable');
    const r=handle.getBoundingClientRect(), x=r.left+5,y=r.top+5;
    const target=${targetSelector ? `root.querySelector(${JSON.stringify(targetSelector)})`:'null'};
    const t=target?.getBoundingClientRect();
    const endX=t?t.left+t.width/2:x+${dx},endY=t?t.top+t.height*.8:y+${dy};
    const fire=(node,type,px,py)=>node.dispatchEvent(new w.PointerEvent(type,{bubbles:true,cancelable:true,pointerId:33,pointerType:${JSON.stringify(pointerType)},button:0,clientX:px,clientY:py}));
    const chosen=doc.querySelector('.canvas-selected-element');
    const beforeStyle=chosen?.getAttribute('style');
    fire(handle,'pointerdown',x,y);fire(doc,'pointermove',endX,endY);
    const ui=doc.querySelector('[data-uig-editor-ui=layout]');
    const preview=!!ui && [...ui.children].some(e=>e.style.display==='block');
    fire(doc,${JSON.stringify(cancel?'pointercancel':'pointerup')},endX,endY);return {preview,beforeStyle,afterStyle:chosen?.getAttribute('style'),tag:chosen?.tagName};
  })()`);
  const history=async direction=>{await click(direction==='undo'?'#editorUndoBtn':'#editorRedoBtn');await ready();await sleep(100);};
  await test('Pendopo — kartu dipindahkan utuh dan Undo/Redo', async()=>{
    const pair=await canvas(`(()=>{const cards=[...root.querySelectorAll('article')];const a=cards.find(e=>cards.some(t=>t!==e&&t.parentElement===e.parentElement));if(!a)throw Error('No card pair');const b=cards.find(e=>e!==a&&e.parentElement===a.parentElement);a.dataset.testSource='1';b.dataset.testTarget='1';return [a.outerHTML.length,b.outerHTML.length];})()`);
    const id=await select('[data-test-source]');
    await input('#canvasTextInput', 'Kartu uji layout');
    await canvas(`root.querySelector('[data-test-source]').scrollIntoView({block:'center',behavior:'instant'})`);
    const order=()=>canvas(`[...root.querySelector('[data-test-source]').parentElement.children].map(e=>e.hasAttribute('data-test-source')?'source':e.hasAttribute('data-test-target')?'target':null).filter(Boolean).join(',')`);
    const before=await order();await shot('pendopo-before-move');
    assert.ok((await gesture('move', 0, 0, '[data-test-target]')).preview);
    const after=await order();assert.notEqual(after, before);await shot('pendopo-after-move');
    assert.equal(await canvas(`root.querySelector('[data-test-source]').getAttribute('data-uig-editor-id')`), id);
    await history('undo');assert.equal(await order(), before);
    await history('redo');assert.equal(await order(), after);
    return {before, after, pair};
  });
  await test('Pendopo — resize bingkai dan riwayat', async()=>{
    await select('[data-test-source] img');
    await canvas(`root.querySelector('[data-test-source] img').scrollIntoView({block:'center',behavior:'instant'})`);
    const measure=()=>canvas(`(()=>{const img=root.querySelector('[data-test-source] img');let e=img;while(e.parentElement&&w.getComputedStyle(e).aspectRatio==='auto'&&e.parentElement!==root)e=e.parentElement;return {width:e.style.width,ratio:w.getComputedStyle(e).aspectRatio};})()`);
    const before=await measure();await shot('pendopo-before-resize');
    await gesture('resize', -35, 0);const after=await measure();assert.notEqual(after.width, before.width);
    await shot('pendopo-after-resize');await history('undo');assert.deepEqual(await measure(), before);
    await history('redo');assert.deepEqual(await measure(), after);return {before, after};
  });
  await test('Pendopo — resize kartu dan pemulihan ukuran', async()=>{
    await select('[data-test-source]');
    const measure=()=>canvas(`(()=>{const e=root.querySelector('[data-test-source]');return {width:e.style.width,children:e.children.length};})()`);
    const before=await measure();await gesture('resize', -20, 0);
    const after=await measure();assert.notEqual(after.width, before.width);assert.equal(after.children, before.children);
    await history('undo');assert.deepEqual(await measure(), before);
    await history('redo');assert.deepEqual(await measure(), after);
    await history('undo');return {before, after};
  });
  await test('Pendopo — batal tanpa transaksi dan metadata ekspor', async()=>{
    await select('[data-test-source]');
    const before=await canvas('root.querySelector("[data-test-source]").outerHTML');
    await gesture('move', 40, 20, null, true);
    assert.equal(await canvas('root.querySelector("[data-test-source]").outerHTML'), before);
    await gesture('move', -5000, -5000);
    assert.equal(await canvas('root.querySelector("[data-test-source]").outerHTML'), before);
    return {cancelled:true};
  });
  await test('Pendopo — autosave dan pemulihan', async()=>{
    await until(()=>ev('window.__saved.some(r=>r.id&&r.body.includes("data-test-source"))'), 'autosave');
    const id=await ev('window.__saved.findLast(r=>r.id&&r.body.includes("data-test-source")).id');
    const saved=await ev(`(async()=>{const r=await fetch('/user-drafts/'+${JSON.stringify(id)},{headers:{Accept:'application/json'}});return (await r.json()).draft.payload;})()`);
    assert.ok(JSON.stringify(saved).includes('data-test-source'));
    const exported=await ev(`buildMockupHtml(${JSON.stringify(saved.state)})`);
    assert.ok(!exported.includes('data-uig-editor-id=')&&!exported.includes('data-uig-editor-ui='));
    assert.ok(!exported.includes('uigenesisAlignmentGuides'));
    await nav('/dashboard?hybrid-resume=1#projects');
    const selector='[data-workspace-action=continue][data-id="'+id+'"]';
    await until(()=>ev('!!document.querySelector('+JSON.stringify(selector)+')'), 'draft');
    await click(selector);await ready();
    assert.ok(await canvas('!!root.querySelector("[data-test-source]")'));return {restored:true};
  });
  await test('Template statis — pemilihan dan resize keyboard', async()=>{
    await nav('/dashboard?hybrid-static=1#generator');
    await until(()=>ev('!!document.querySelector("[data-generation-mode=template]")&&!document.querySelector("#methodSection").hidden'), 'method');
    await click('[data-generation-mode=template]');await until(()=>ev('!!document.querySelector("[data-use-template=kindergarten]")'), 'gallery');
    await click('[data-use-template=kindergarten]');await input('#appNameInput', 'Uji layout statis');
    await click('#recommendBtn');await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'preview');
    await click('#editMockupBtn');await ready();
    const info=await canvas(`(()=>{const e=root.querySelector('.mk-img');if(!e)throw Error('No static background');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return {id:e.getAttribute('data-uig-editor-id')};})()`);
    assert.ok(info.id);
    const handle=()=>canvas(`(()=>{const b=root.ownerDocument.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Ubah ukuran"]');return !!b&&b.style.display!=='none';})()`);
    assert.ok(await handle(), 'Static background resize handle');
    {
      await canvas(`root.ownerDocument.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Ubah ukuran"]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',shiftKey:true,bubbles:true}))`);
      await history('undo');await history('redo');
    }
    await shot('static-editor');return info;
  });
  await test('Template statis — urutan section dan Undo/Redo', async()=>{
    await canvas(`(()=>{const sections=[...root.querySelectorAll('main > section')];if(sections.length<2)throw Error('No sections');sections[0].dataset.testSection='source';sections[1].dataset.testSection='target';})()`);
    await select('[data-test-section=source]');
    await input('#canvasTextInput', 'Bagian uji layout');
    await canvas(`root.querySelector('[data-test-section=target]').scrollIntoView({block:'center',behavior:'instant'})`);
    const order=()=>canvas(`[...root.querySelector('main').children].map(e=>e.dataset.testSection).filter(Boolean).join(',')`);
    const before=await order();await shot('static-before-section');
    await gesture('move', 0, 0, '[data-test-section=target]');
    const after=await order();assert.notEqual(after, before);await shot('static-after-section');
    await history('undo');assert.equal(await order(), before);
    await history('redo');assert.equal(await order(), after);return {before, after};
  });
  await test('Template statis — teks lintas section kompatibel', async()=>{
    await canvas(`(()=>{const headings=[...root.querySelectorAll('section h2')].filter(e=>e.getBoundingClientRect().width>0);
      let a,b;for(const candidate of headings){const other=headings.find(e=>e.closest('section')!==candidate.closest('section')&&w.UIGHybridLayout.canPlace(candidate,e,root));if(other){a=candidate;b=other;break;}}
      if(!a||!b)throw Error('No compatible headings');a.dataset.testText='source';b.dataset.testText='target';})()`);
    await select('[data-test-text=source]');await input('#canvasTextInput', 'Judul uji lintas section');
    await canvas(`root.querySelector('[data-test-text=target]').scrollIntoView({block:'center',behavior:'instant'})`);
    await gesture('move', 0, 0, '[data-test-text=target]');
    const together=()=>canvas(`root.querySelector('[data-test-text=source]').parentElement===root.querySelector('[data-test-text=target]').parentElement`);
    assert.ok(await together());await history('undo');assert.equal(await together(), false);
    await history('redo');assert.ok(await together());return {moved:true};
  });
  await test('Template statis — ukuran pratinjau responsif', async()=>{
    const modes=[];
    for(const mode of ['desktop', 'tablet', 'mobile']){
      await click('#deviceSeg [data-device='+mode+']');
      assert.equal(await ev('document.querySelector("#device").dataset.device'), mode);
      await select('.mk-img');
      const width=()=>canvas(`root.querySelector('.mk-img').style.width`);
      const before=await width();
      await canvas(`root.ownerDocument.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Ubah ukuran"]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',shiftKey:true,bubbles:true}))`);
      assert.notEqual(await width(), before);
      await history('undo');assert.equal(await width(), before);
      modes.push(mode);
    }
    return modes;
  });
  await test('Template statis — resize pointer sentuh', async()=>{
    await sleep(300);
    const selected=await select('.mk-img');
    await canvas(`root.querySelector('.mk-img').scrollIntoView({block:'center',behavior:'instant'})`);
    await sleep(150);
    assert.equal(await canvas(`root.querySelector('.canvas-selected-element')?.getAttribute('data-uig-editor-id')`), selected);
    const width=()=>canvas(`root.querySelector('.mk-img').style.width`);
    const before=await width();const result=await gesture('resize', -25, 0, null, false, 'touch');
    assert.ok(result.preview, 'Touch resize preview missing');
    const after=await width();assert.notEqual(after, before, JSON.stringify(result));
    await history('undo');assert.equal(await width(), before);return {before, after};
  });
  await test('Template statis — posisi lokal dengan keyboard', async()=>{
    await click('#deviceSeg [data-device=desktop]');await sleep(250);
    const id=await canvas(`(()=>{const e=[...root.querySelectorAll('section p')].find(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.width>10&&r.bottom+5<p.bottom;});
      if(!e)throw Error('No local space');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return e.getAttribute('data-uig-editor-id');})()`);
    const value=()=>canvas(`root.querySelector('[data-uig-editor-id="'+${JSON.stringify(id)}+'"]').style.translate`);
    const before=await value();
    const viewport=()=>ev('({windowY:scrollY,screen:document.querySelector(".device-screen").scrollTop})');
    const position=await viewport();
    await canvas(`root.ownerDocument.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}))`);
    const after=await value();assert.notEqual(after, before);
    await history('undo');assert.equal(await value(), before);assert.deepEqual(await viewport(), position);
    await history('redo');assert.equal(await value(), after);assert.deepEqual(await viewport(), position);return {before, after, position};
  });
  await test('Template statis — posisi gambar dan tombol', async()=>{
    const results=[];
    for(const selector of ['.mk-img', 'section a,section button']){
      const id=await canvas(`(()=>{const e=[...root.querySelectorAll(${JSON.stringify(selector)})].find(e=>{
        const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();
        return !e.closest('nav,header,footer')&&r.width>10&&r.right+5<p.right;
      });if(!e)throw Error('No space for local move');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return e.getAttribute('data-uig-editor-id');})()`);
      const value=()=>canvas(`root.querySelector('[data-uig-editor-id="'+${JSON.stringify(id)}+'"]').style.translate`);
      const before=await value();
      await canvas(`root.ownerDocument.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))`);
      const after=await value();assert.notEqual(after, before);
      await history('undo');assert.equal(await value(), before);
      await history('redo');assert.equal(await value(), after);
      results.push({selector, before, after});
    }
    return results;
  });
  await test('Chrome — resize dengan input mouse dan touch', async()=>{
    const results=[];
    for(const type of ['mouse', 'touch']){
      await select('.mk-img');
      await canvas(`root.querySelector('.mk-img').scrollIntoView({block:'center',behavior:'instant'})`);
      await sleep(300);
      const point=await ev(`(()=>{const r=document.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Ubah ukuran"]').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
      assert.ok(point.x>30&&point.y>0&&point.y<850, 'Resize handle outside viewport');
      const width=()=>canvas(`root.querySelector('.mk-img').style.width`);
      const before=await width(), end={x:point.x-18, y:point.y};
      if(type==='mouse'){
        await send('Input.dispatchMouseEvent', {type:'mousePressed', ...point, button:'left', clickCount:1});
        await send('Input.dispatchMouseEvent', {type:'mouseMoved', ...end, button:'left', buttons:1});
        await send('Input.dispatchMouseEvent', {type:'mouseReleased', ...end, button:'left', clickCount:1});
      }else{
        await send('Emulation.setTouchEmulationEnabled', {enabled:true, maxTouchPoints:1});
        try{
          await send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[point]});
          await send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[end]});
          await send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
        }finally{await send('Emulation.setTouchEmulationEnabled', {enabled:false});}
      }
      await sleep(150);const after=await width();assert.notEqual(after, before, type+' resize');
      await history('undo');assert.equal(await width(), before);results.push({type, before, after});
    }
    return results;
  });
  await test('Alur AI tetap terpisah', async()=>{
    await nav('/dashboard?hybrid-ai=1#generator');
    await until(()=>ev('!!document.querySelector("[data-generation-mode=ai]")&&!document.querySelector("#methodSection").hidden'), 'AI method');
    await click('[data-generation-mode=ai]');
    assert.equal(await ev('!!document.querySelector("[data-uig-editor-ui=layout]")'), false);
  });
};
