// Menguji pengeditan dan pratinjau desain.
module.exports=async function({ev, click, canvas, test, shot, ready, sleep, assert, send}) {
  const group=()=>canvas(`(()=>{for(const card of root.querySelectorAll('article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*="product-card"],[class*="post-card"]')){
    const g=UIGEditorDeletion.cardGroup(card.parentElement,card);
    if(g && g.children.length>=3 && (g.mode==='flex'||g.columns>=2)) return {count:g.children.length,mode:g.mode,columns:g.columns||0};
  }return null;})()`);
  const selectCard=position=>canvas(`(()=>{for(const card of root.querySelectorAll('article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*="product-card"],[class*="post-card"]')){
    const g=UIGEditorDeletion.cardGroup(card.parentElement,card);
    if(!g || g.children.length<3 || (g.mode!=='flex'&&g.columns<2))continue;
    const e=g.children[${position==='awal'?0:position==='tengah'?'Math.floor(g.children.length/2)':'g.children.length-1'}];
    e.scrollIntoView({block:'center',behavior:'instant'});
    e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
    return {count:g.children.length,id:e.dataset.uigEditorId};
  }return null;})()`);
  const geometry=()=>canvas(`(()=>{const group=root.querySelector('[data-uig-balanced-cards]');if(!group)return null;
    const r=group.getBoundingClientRect(),s=w.getComputedStyle(group);
    const cards=[...group.children].filter(e=>UIGEditorDeletion.kind(e,root)==='card').map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
    return {left:r.left+parseFloat(s.paddingLeft)+parseFloat(s.borderLeftWidth),right:r.right-parseFloat(s.paddingRight)-parseFloat(s.borderRightWidth),cards};
  })()`);
  const close=(a, b)=>Math.abs(a-b)<=3;
  await test('Pendopo: hapus awal, tengah, akhir dan Undo', async()=>{
    assert.ok(await group(), 'No uniform group');
    const results=[];
    for(const position of ['awal', 'tengah', 'akhir']){
      const selected=await selectCard(position);assert.ok(selected?.id);
      if(position==='awal')await shot('sebelum-hapus-kartu');
      await click('#canvasDeleteActions [data-delete-target=card]');
      await click('#editorDeleteConfirmBtn');await sleep(150);
      const g=await geometry();assert.ok(g, 'Balance marker missing');
      assert.equal(g.cards.length, selected.count-1);
      const bottom=Math.max(...g.cards.map(c=>c.y));
      const last=g.cards.filter(c=>close(c.y, bottom)).sort((a, b)=>a.x-b.x);
      const center=(last[0].x+last.at(-1).x+last.at(-1).w)/2;
      assert.ok(close(center, (g.left+g.right)/2), 'Last row not centered '+JSON.stringify(g));
      if(position==='awal')await shot('sesudah-hapus-kartu');
      await click('#editorUndoBtn');await ready();await sleep(150);
      results.push({position, remaining:g.cards.length, lastRow:last.length, center});
    }
    return results;
  });
  await test('Pendopo: penyeimbangan 4 ke 3 ke 2 ke 1', async()=>{
    const initial=await canvas(`(()=>{for(const card of root.querySelectorAll('article')){
      const g=UIGEditorDeletion.cardGroup(card.parentElement,card);
      if(g?.children.length===4){card.click();return true;}
    }return false;})()`);
    assert.ok(initial, 'Kelompok empat kartu tidak ditemukan');
    const counts=[];
    for(const remaining of [3, 2, 1]){
      await click('#canvasDeleteActions [data-delete-target=card]');await click('#editorDeleteConfirmBtn');await sleep(150);
      const g=await geometry();assert.ok(g&&g.cards.length===remaining, 'Jumlah kartu '+remaining);
      const bottom=Math.max(...g.cards.map(c=>c.y)), last=g.cards.filter(c=>close(c.y, bottom)).sort((a, b)=>a.x-b.x);
      const center=(last[0].x+last.at(-1).x+last.at(-1).w)/2;
      assert.ok(close(center, (g.left+g.right)/2), 'Baris terakhir tidak seimbang');
      counts.push({remaining, center});
      if(remaining>1)await canvas(`(()=>{const e=root.querySelector('[data-uig-balanced-cards] > article');if(!e)throw Error('Kartu hilang');e.click();return true;})()`);
    }
    for(let i=0;i<3;i++){await click('#editorUndoBtn');await ready();await sleep(150);}
    return counts;
  });
  await test('Gambar saja menjaga isi kartu', async()=>{
    const before=await canvas(`(()=>{const img=[...root.querySelectorAll('article img')].find(e=>UIGEditorDeletion.kind(e,root)==='image');
      if(!img)throw Error('No card image');const card=img.closest('article'), text=card.textContent.trim();
      img.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return {text,id:card.dataset.uigEditorId};})()`);
    await click('#canvasDeleteActions [data-delete-target=element]');await sleep(150);
    const after=await canvas(`(()=>{const card=root.querySelector('[data-uig-editor-id="'+${JSON.stringify(before.id)}+'"]');return {exists:!!card,text:card?.textContent.trim()};})()`);
    assert.ok(after.exists);assert.equal(after.text, before.text);
    await click('#editorUndoBtn');await ready();return {preserved:true};
  });
  await test('Desktop, Tablet, Mobile dan pemulihan draft', async()=>{
    const selected=await selectCard('awal');assert.ok(selected);
    await click('#canvasDeleteActions [data-delete-target=card]');await click('#editorDeleteConfirmBtn');
    const layouts=[];
    for(const device of ['desktop', 'tablet', 'mobile']){
      await click('#deviceSeg [data-device='+device+']');await sleep(400);
      const g=await geometry();assert.ok(g?.cards.length===selected.count-1);
      assert.ok(g.cards.every(c=>c.w>0&&c.h>0));layouts.push({device, widths:g.cards.map(c=>Math.round(c.w))});
    }
    const saved="window.__saved?.findLast(r=>r.id&&JSON.parse(r.body).payload?.state?.customPages?.Beranda?.includes('data-uig-balanced-cards'))";
    // The draft can be saved under the current page's actual title.
    const anySaved="window.__saved?.findLast(r=>r.id&&Object.values(JSON.parse(r.body).payload?.state?.customPages||{}).some(v=>typeof v==='string'&&v.includes('data-uig-balanced-cards')))";
    for(let i=0;i<100&&!await ev('!!('+anySaved+')');i++)await sleep(200);
    const id=await ev('('+anySaved+').id');assert.ok(id, 'Autosave missing');
    await ev("location.reload()");
    // Refresh restores the dashboard. Reopen the persisted draft explicitly.
    await sleep(1200);
    await ev("location.hash='projects'");
    const card='[data-workspace-action=continue][data-id="'+id+'"]';
    for(let i=0;i<100&&!await ev('!!document.querySelector('+JSON.stringify(card)+')');i++)await sleep(200);
    await click(card);await ready();
    const restored=await geometry();assert.ok(restored?.cards.length===selected.count-1, 'Balance not restored');
    return {layouts, restored:true};
  });
  await test('Katalog: kelompok seragam dan layout yang dilewati', async()=>{
    const keys=await ev('Object.keys(TEMPLATES)'), rows=[];
    for(const key of keys){
      const row=await ev(`(async()=>{const key=${JSON.stringify(key)},t=TEMPLATES[key];
        const f=document.createElement('iframe');f.style.cssText='position:fixed;left:-12000px;width:1200px;height:800px';
        const loaded=new Promise(r=>{f.onload=r;setTimeout(r,10000)});
        if(t.bundle)f.src=bundledTemplateUrl(t,t.pages[0]);else f.srcdoc='<html><body>'+t.render('Uji')+'</body></html>';
        document.body.append(f);await loaded;
        for(let i=0;i<60&&!f.contentDocument?.body?.querySelector('article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*=product-card],[class*=post-card]');i++)await new Promise(r=>setTimeout(r,50));
        const d=f.contentDocument,root=d?.body;let eligible=0, candidate=null;
        if(root)for(const e of root.querySelectorAll('article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*=product-card],[class*=post-card]')){
          const g=UIGEditorDeletion.cardGroup(e.parentElement,e);if(g&&g.children.length>=2){eligible++;candidate ||= e;}
        }
        const measurements=[];
        if(candidate){
          const parent=candidate.parentElement;
          UIGEditorDeletion.attachCardBalance(root);
          if(!UIGEditorDeletion.remove(candidate,root))throw Error('Removal failed '+key);
          for(const width of [1200,768,390]){
            f.style.width=width+'px';await new Promise(r=>setTimeout(r,350));
            const cards=[...parent.children].filter(e=>UIGEditorDeletion.kind(e,root)==='card');
            const rects=cards.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
            const pr=parent.getBoundingClientRect(),s=d.defaultView.getComputedStyle(parent);
            const bottom=Math.max(...rects.map(r=>r.y)),last=rects.filter(r=>Math.abs(r.y-bottom)<2).sort((a,b)=>a.x-b.x);
            const center=(last[0].x+last.at(-1).x+last.at(-1).w)/2;
            const expected=(pr.left+parseFloat(s.paddingLeft)+parseFloat(s.borderLeftWidth)+pr.right-parseFloat(s.paddingRight)-parseFloat(s.borderRightWidth))/2;
            measurements.push({width,center,expected,balanced:Math.abs(center-expected)<=4,
              ...(Math.abs(center-expected)>4?{rects,grid:s.gridTemplateColumns,display:s.display,group:!!UIGEditorDeletion.cardGroup(parent)}:{})});
          }
        }
        const row={key,eligible,loaded:!!root?.children.length,measurements};f.remove();return row;
      })()`);
      rows.push(row);
    }
    assert.equal(rows.length, 14);assert.ok(rows.every(r=>r.loaded), 'Template failed to load');
    for(const row of rows) for(const m of row.measurements) assert.ok(m.balanced, 'Unbalanced '+row.key+' '+JSON.stringify(m));
    return rows;
  });
  await test('Posisi manual dipertahankan', async()=>{
    const result=await canvas(`(()=>{const card=root.querySelector('[data-uig-balanced-cards] > article')
      || [...root.querySelectorAll('article')].find(e=>UIGEditorDeletion.cardGroup(e.parentElement,e)?.children.length>=3);
      if(!card)throw Error('No group');const parent=card.parentElement;
      UIGEditorDeletion.markManualCardLayout(card);card.style.translate='12px 0px';
      const next=[...parent.children].find(e=>e!==card);UIGEditorDeletion.remove(next,root);
      return {translate:card.style.translate,manual:parent.hasAttribute('data-uig-manual-card-layout'),balanced:parent.hasAttribute('data-uig-balanced-cards')};})()`);
    assert.equal(result.translate, '12px');assert.ok(result.manual&&!result.balanced);return result;
  });
};
