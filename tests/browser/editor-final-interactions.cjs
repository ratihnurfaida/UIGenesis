// Menguji pengeditan dan pratinjau desain.
module.exports=async function({ev, click, input, canvas, test, shot, ready, sleep, assert, nav, until}) {
  const allKeys=await ev('Object.keys(TEMPLATES)');
  const requested=process.env.UIG_EDITOR_TEMPLATE_KEYS?.split(',');
  const keys=requested?allKeys.filter(key=>requested.includes(key)):allKeys;
  const select=(selector, kind=null)=>canvas('(()=>{const kind='+JSON.stringify(kind)+';const e=[...root.querySelectorAll('+JSON.stringify(selector)+')].find(n=>n.getBoundingClientRect().width>0&&!n.closest("[data-uig-editor-ui]")&&(!kind||UIGEditorDeletion.kind(n,root)===kind));if(!e)return null;e.dispatchEvent(new w.MouseEvent("click",{bubbles:true,cancelable:true}));const s=root.querySelector(".canvas-selected-element");return s?{id:s.dataset.uigEditorId,tag:s.tagName}:null;})()');
  for(const key of keys) await test('Editor '+key, async()=>{
    await nav('/dashboard?final-editor='+key+'#generator');
    await until(()=>ev('document.readyState==="complete" && !!document.querySelector("[data-generation-mode=template]") && !document.querySelector("#methodSection").hidden'), 'dashboard');
    await ev(`(()=>{const f=window.fetch.bind(window);window.__saved=[];window.fetch=async(...a)=>{const r=await f(...a);
      if(String(a[0]).includes('/user-drafts')&&a[1]?.method&&r.ok){const j=await r.clone().json().catch(()=>({}));window.__saved.push({id:j.draft_id,body:a[1].body});}return r;};})()`);
    await click('[data-generation-mode=template]');
    await until(()=>ev('!!document.querySelector('+JSON.stringify('[data-use-template='+key+']')+')'), 'galeri');
    await click('[data-use-template='+key+']');await input('#appNameInput', 'Uji akhir '+key);
    await click('#recommendBtn');await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'pratinjau');
    await click('#editMockupBtn');await ready();
    const protectedRoot=await canvas('!UIGEditorDeletion.kind(root,root)');
    assert.ok(protectedRoot, 'Struktur utama');
    const selected={};
    for(const [type, selector] of Object.entries({text:'h1', image:'img,.mk-img,[role=img]', button:'button,a', card:'article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*="product-card"],[class*="post-card"]', section:'section'})){
      selected[type]=await select(selector, type==='card'?'card':null);
    }
    const supportedCards=await canvas(`[...root.querySelectorAll('article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*="product-card"],[class*="post-card"]')].filter(e=>UIGEditorDeletion.kind(e,root)==='card'&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0).length`);
    assert.ok(selected.card||supportedCards===0, 'Kartu yang didukung harus dapat dipilih');
    const heading=await select('h1');assert.ok(heading?.id, 'Judul tidak terpilih');
    const title='Judul verifikasi '+key;
    await input('#canvasTextInput', title);await input('#canvasTextColorInput', '#234567');
    await sleep(900);
    const stable=await canvas('root.querySelector(".canvas-selected-element")?.dataset.uigEditorId');
    assert.equal(stable, heading.id, 'Seleksi hilang');
    await click('#editorUndoBtn');await ready();await click('#editorRedoBtn');await ready();
    assert.ok(await canvas('root.textContent.includes('+JSON.stringify(title)+')'), 'Redo teks');
    let imageChanged=false;
    const image=await select('img,.mk-img,[role=img]');
    if(image && await ev('!document.querySelector("#canvasImageSourceInput").closest("[hidden]")')){
      await input('#canvasImageSourceInput', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a1cAAAAASUVORK5CYII=');
      imageChanged=true;
    }
    for(const device of ['desktop', 'tablet', 'mobile']){
      await click('#deviceSeg [data-device='+device+']');await sleep(150);await ready();
    }
    await click('#deviceSeg [data-device=desktop]');
    const saved='window.__saved?.findLast(r=>r.id&&typeof r.body==="string"&&r.body.includes('+JSON.stringify(title)+'))';
    await until(()=>ev('!!('+saved+')'), 'autosave '+key, 25000);
    const id=await ev('('+saved+').id');
    await nav('/dashboard?final-resume='+key+'#projects');
    const card='[data-workspace-action=continue][data-id="'+id+'"]';
    await until(()=>ev('!!document.querySelector('+JSON.stringify(card)+')'), 'draft '+key);
    await click(card);await ready();
    assert.ok(await canvas('root.textContent.includes('+JSON.stringify(title)+')'), 'Pemulihan teks');
    if(key==='lantera')await shot('lantera-draft-pulih');
    return {selected, imageChanged, supportedCards, cardApplicable:supportedCards>0, review:!selected.image||!selected.section};
  });
};
