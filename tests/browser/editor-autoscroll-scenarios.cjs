// Menguji pengeditan dan pratinjau desain.
module.exports=async function({ev, click, input, nav, ready, test, shot, until, sleep, assert, send}) {
  const page=body=>ev(`(()=>{
    const frame=document.querySelector('#mockup iframe[data-bundled-template]'),d=frame?.contentDocument||document;
    const root=frame?d.body:document.querySelector('#mockup'),screen=document.querySelector('.device-screen');
    const map=r=>{if(!frame)return {left:r.left,top:r.top,right:r.right,bottom:r.bottom};
      const f=frame.getBoundingClientRect(),sx=f.width/frame.offsetWidth,sy=f.height/frame.offsetHeight;
      return {left:f.left+(frame.clientLeft+r.left)*sx,top:f.top+(frame.clientTop+r.top)*sy,
        right:f.left+(frame.clientLeft+r.right)*sx,bottom:f.top+(frame.clientTop+r.bottom)*sy};};
    const bounds=()=>{const r=screen.getBoundingClientRect();return {left:r.left+8,right:r.right-8,top:Math.max(r.top+5,105),bottom:Math.min(r.bottom-5,innerHeight-5)};};
    const node=id=>root.querySelector('[data-uig-editor-id="'+CSS.escape(id)+'"]');
    const rect=e=>map(e.getBoundingClientRect());
    const handle=()=>rect(d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]'));
    const s=window.__hybridScrollCase;
    ${body}
  })()`);
  const mouse=(type, x, y, pressed=true)=>send('Input.dispatchMouseEvent', {type, x, y, button:type==='mouseMoved'&&!pressed?'none':'left', buttons:type==='mouseReleased'||!pressed?0:1, clickCount:1});
  const pause=()=>sleep(250);
  async function setup(){
    await page(`screen.scrollIntoView({block:'center',behavior:'instant'});
      const sections=[...root.querySelectorAll('section')];let a,b;
      for(const candidate of sections){
        const later=sections.filter(e=>e.parentElement===candidate.parentElement&&window.UIGHybridLayout.canPlace(candidate,e,root)
          && rect(e).top-rect(candidate).top>screen.clientHeight*1.5);
        if(later.length){a=candidate;b=later[0];break;}
      }
      if(!a||!b)throw Error('No long compatible sections');
      const source=a.getAttribute('data-uig-editor-id'),target=b.getAttribute('data-uig-editor-id');
      if(!source||!target)throw Error('Missing section identity');
      window.__hybridScrollCase={source,target};
      a.dispatchEvent(new d.defaultView.MouseEvent('click',{bubbles:true,cancelable:true}));
      screen.scrollTop+=rect(a).top-bounds().top-35;return true;`);
    await pause();
  }
  async function info(){
    return page(`const h=handle(),b=bounds();return {scroll:screen.scrollTop,windowY:scrollY,source:rect(node(s.source)),target:rect(node(s.target)),
      handle:{x:(h.left+h.right)/2,y:(h.top+h.bottom)/2},bounds:b,
      hit:document.elementFromPoint((h.left+h.right)/2,(h.top+h.bottom)/2)?.tagName,
      sourceId:s.source,targetId:s.target,
      order:[...node(s.source).parentElement.children].filter(e=>e.matches('section')).map(e=>e.getAttribute('data-uig-editor-id'))};`);
  }
  async function press(){
    const {handle}=await info();await mouse('mouseMoved', handle.x, handle.y, false);
    await mouse('mousePressed', handle.x, handle.y);
  }
  async function edge(side){
    const {bounds:b}=await info();await mouse('mouseMoved', (b.left+b.right)/2, side==='down'?b.bottom-4:b.top+4);
  }
  async function release(){const {bounds:b}=await info();await mouse('mouseReleased', (b.left+b.right)/2, (b.top+b.bottom)/2);}
  // Membatalkan perubahan yang masih dapat dibatalkan.
  async function cancel(){
    await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
    await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});await release();
  }
  async function exercise(label){
    await test(label+' — auto-scroll dua arah dan batal', async()=>{
      await setup();const before=await info();
      assert.ok(before.target.top>before.bounds.bottom, 'Target must start outside preview');
      await press();
      try {
        await edge('down');try{await until(async()=>((await info()).scroll>before.scroll+120), 'scroll down', 4000);}catch(e){throw Error(e.message+' '+JSON.stringify(await info()));}
        const down=await info();await edge('up');
        try { await until(async()=>((await info()).scroll<down.scroll-80), 'scroll up', 4000); }
        catch(e) { throw Error(e.message+' down='+JSON.stringify(down)+' now='+JSON.stringify(await info())); }
        const up=await info();await cancel();await pause();const after=await info();
        assert.deepEqual(after.order, before.order);
        const stopped=after.scroll;await sleep(400);assert.ok(Math.abs((await info()).scroll-stopped)<=2, 'Scroll did not stop');
        assert.equal(await ev('document.querySelector("#editorUndoBtn").disabled'), true);
        return {before:before.scroll, down:down.scroll, up:up.scroll, after:after.scroll};
      } finally { await cancel().catch(()=>{}); }
    });
    await test(label+' — drop di luar viewport, riwayat dan draft', async()=>{
      await setup();const before=await info();await press();
      try {
        await edge('down');
        await until(async()=>{const p=await info();return p.target.bottom<p.bounds.bottom-100&&p.target.bottom>p.bounds.top+100;}, 'target bottom visible', 8000);
        const p=await info(), x=(p.bounds.left+p.bounds.right)/2, y=Math.max(p.bounds.top+15, Math.min(p.bounds.bottom-15, p.target.bottom-8));
        await mouse('mouseMoved', x, y);await pause();
        await shot(label==='Pendopo'?'pendopo-autoscroll':'static-autoscroll');
        await mouse('mouseReleased', x, y);await pause();
        const dropped=await info();assert.notDeepEqual(dropped.order, before.order);
        await click('#editorUndoBtn');await ready();await pause();const undone=await info();
        assert.deepEqual(undone.order, before.order);assert.ok(Math.abs(undone.scroll-dropped.scroll)<=5, 'Undo viewport jumped');
        assert.equal(await ev('document.querySelector("#editorUndoBtn").disabled'), true, 'More than one transaction');
        await click('#editorRedoBtn');await ready();await pause();const redone=await info();
        assert.deepEqual(redone.order, dropped.order);assert.ok(Math.abs(redone.scroll-undone.scroll)<=5, 'Redo viewport jumped');
        const matches=`r=>{try {const p=JSON.parse(r.body).payload.state;return r.id&&Object.values(p.customPages||{}).some(v=>v.includes(${JSON.stringify(before.sourceId)})&&v.includes(${JSON.stringify(before.targetId)}));}catch{return false;}}`;
        await until(()=>ev('window.__saved?.some('+matches+')'), 'autosave with moved sections');
        const id=await ev('window.__saved.findLast('+matches+').id');
        const saved=await ev(`(async()=>{const r=await fetch('/user-drafts/'+${JSON.stringify(id)},{headers:{Accept:'application/json'}});return (await r.json()).draft.payload.state;})()`);
        const html=Object.values(saved.customPages||{}).find(v=>v.includes(before.sourceId)&&v.includes(before.targetId));
        assert.ok(html, 'Saved section identities missing: '+JSON.stringify({id, keys:Object.keys(saved.customPages||{}), source:before.sourceId, target:before.targetId, contains:Object.values(saved.customPages||{}).map(v=>[v.includes(before.sourceId), v.includes(before.targetId)])}));
        assert.ok((html.indexOf(before.sourceId)<html.indexOf(before.targetId))===(dropped.order.indexOf(before.sourceId)<dropped.order.indexOf(before.targetId)));
        await nav('/dashboard?autoscroll-resume='+label+'#projects');
        const selector='[data-workspace-action=continue][data-id="'+id+'"]';
        await until(()=>ev('!!document.querySelector('+JSON.stringify(selector)+')'), 'draft card');
        await click(selector);await ready();await pause();
        const restored=await page(`const a=node(${JSON.stringify(before.sourceId)}),b=node(${JSON.stringify(before.targetId)});
          if(!a||!b||a.parentElement!==b.parentElement)return null;
          return !!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);`);
        assert.equal(restored, dropped.order.indexOf(before.sourceId)<dropped.order.indexOf(before.targetId), 'Restored section order differs');
        return {before:before.scroll, drop:dropped.scroll, undo:undone.scroll, redo:redone.scroll, restored:true};
      } finally { await cancel().catch(()=>{}); }
    });
    await test(label+' — kontrol section kontekstual', async()=>{
      await setup();const before=await info();
      const buttons=await page(`const actions=d.querySelector('[data-uig-editor-ui=layout]');const b=[...actions.querySelectorAll('button')].find(e=>e.textContent==='Pindah ke bawah');if(!b||b.disabled)throw Error('No down action');b.click();return true;`);
      const moved=await info();assert.notDeepEqual(moved.order, before.order);
      await click('#editorUndoBtn');await ready();await pause();assert.deepEqual((await info()).order, before.order);
      return {buttons};
    });
  }
  await exercise('Pendopo');
  await nav('/dashboard?autoscroll-static=1#generator');
  await until(()=>ev('!!document.querySelector("[data-generation-mode=template]")&&!document.querySelector("#methodSection").hidden'), 'method');
  await ev(`(()=>{const f=window.fetch.bind(window);window.__saved=[];window.fetch=async(...a)=>{const r=await f(...a);if(String(a[0]).includes('/user-drafts')&&a[1]?.method&&r.ok){const j=await r.clone().json().catch(()=>({}));window.__saved.push({id:j.draft_id,body:typeof a[1].body==='string'?a[1].body:''});}return r;};})()`);
  await click('[data-generation-mode=template]');await until(()=>ev('!!document.querySelector("[data-use-template=kindergarten]")'), 'gallery');
  await click('[data-use-template=kindergarten]');await input('#appNameInput', 'Uji auto-scroll statis');
  await click('#recommendBtn');await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'preview');
  await click('#editMockupBtn');await ready();
  await exercise('Statis');
};
