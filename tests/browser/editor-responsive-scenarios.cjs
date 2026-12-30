// Menguji pengeditan dan pratinjau desain.
module.exports=async function({ev, click, input, nav, ready, canvas, test, shot, until, sleep, assert, send, out}) {
  const phase=process.env.RESPONSIVE_PHASE||'after';
  const keys=await ev('Object.keys(TEMPLATES)');
  assert.equal(keys.length, 14);
  await ev(`(()=>{const host=document.createElement('div');host.id='responsive-probe';
    host.style.cssText='position:fixed;top:110px;left:24px;z-index:2147483000;background:white;box-shadow:0 4px 24px #0005';
    document.body.append(host);})()`);
  for(const key of keys.filter(k=>!process.env.RESPONSIVE_EDITOR_ONLY&&(!process.env.RESPONSIVE_KEYS||process.env.RESPONSIVE_KEYS.split(',').includes(k)))) {
    await test(key+' — '+phase, async()=>{
      const measurements=[];
      for(const width of (process.env.RESPONSIVE_WIDTHS?process.env.RESPONSIVE_WIDTHS.split(',').map(Number):[320, 375, 390, 430, 768, 1280])) {
        await ev(`(async()=>{
          const host=document.querySelector('#responsive-probe');host.replaceChildren();
          const f=document.createElement('iframe');f.style.cssText='display:block;border:0;width:${width}px;height:700px;background:white';
          const t=TEMPLATES[${JSON.stringify(key)}];
          const loaded=new Promise((resolve,reject)=>{f.onload=resolve;setTimeout(()=>reject(Error('frame timeout')),15000);});
          if(t.bundle) f.src=bundledTemplateUrl(t,t.pages[0]);
          else f.srcdoc='<html><head><link rel="stylesheet" href="/assets/css/tailwind.css"></head><body class="app-theme"><div class="mk">'+t.render('Contoh')+'</div></body></html>';
          host.append(f);await loaded;return true;
        })()`);
        await until(()=>ev(`(()=>{const d=document.querySelector('#responsive-probe iframe').contentDocument;return !!d?.body?.children.length && !!(d.body.textContent.trim()||d.querySelector('img,svg,main'));})()`), 'template render '+key, 15000);
        await sleep(180);
        await ev("document.querySelector('#responsive-probe iframe').contentWindow.scrollTo({top:0,left:0,behavior:'instant'})");
        await sleep(50);
        const m=await ev(`(()=>{
          const f=document.querySelector('#responsive-probe iframe'),d=f.contentDocument,w=f.contentWindow,root=d.documentElement;
          const r=e=>e.getBoundingClientRect(), visible=e=>{const b=r(e),s=w.getComputedStyle(e);return b.width>0&&b.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
          const name=e=>e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/).slice(0,2).join('.'):'');
          const overflow=[...d.querySelectorAll('body *')].filter(e=>visible(e)&&r(e).top<700&&r(e).bottom>0&&(r(e).right>w.innerWidth+2||r(e).left< -2))
            .filter(e=>!e.closest('[aria-hidden=true],svg')&&!e.parentElement?.closest('svg')).slice(0,8).map(name);
          const overlaps=[];
          for(const h of d.querySelectorAll('header,nav')) {
            const els=[...h.querySelectorAll('a,button,[role=button]')].filter(visible);
            for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
              const a=els[i],b=els[j],x=r(a),y=r(b);
              if(a.contains(b)||b.contains(a)||x.top>700||y.top>700)continue;
              if(Math.min(x.right,y.right)-Math.max(x.left,y.left)>3&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>3)overlaps.push([name(a),name(b)]);
            }
          }
          const offenders=${phase==='inspect'?'true':'false'}?[...d.querySelectorAll('body *')].filter(e=>visible(e)&&(r(e).right>root.clientWidth+3||r(e).left< -3))
            .filter(e=>!e.closest('svg,[aria-hidden=true]')&&![...function*(n){for(let p=n.parentElement;p&&p!==d.body;p=p.parentElement)yield p;}(e)].some(p=>/(hidden|auto|scroll|clip)/.test(w.getComputedStyle(p).overflowX)))
            .slice(0,15).map(e=>({name:name(e),html:e.outerHTML.slice(0,230),left:Math.round(r(e).left),right:Math.round(r(e).right)})):[];
          const scrollHeight=root.scrollHeight, originalY=w.scrollY;
          w.scrollTo({top:scrollHeight,behavior:'instant'});
          const bottomReachable=w.scrollY+w.innerHeight>=scrollHeight-3;
          w.scrollTo({top:originalY,behavior:'instant'});
          return {width:w.innerWidth,scrollWidth:root.scrollWidth,clientWidth:root.clientWidth,height:w.innerHeight,offenders,
            scrollHeight,bottomReachable,overflow,overlaps:overlaps.slice(0,6),title:d.title,body:!!d.body.textContent.trim()};
        })()`);
        measurements.push(m);
        if(width===390) {
          const fs=require('node:fs'), path=require('node:path');
          const image=await send('Page.captureScreenshot', {format:'png', clip:{x:24, y:110, width:390, height:700, scale:1}});
          fs.writeFileSync(path.join(out, 'screenshots', phase+'-'+key+'.png'), Buffer.from(image.data, 'base64'));
        }
      }
      if(phase==='after') {
        const issues=measurements.filter(m=>!m.body||!m.bottomReachable||m.scrollWidth>m.clientWidth+2||m.overlaps.length);
        assert.equal(issues.length, 0, JSON.stringify(issues));
      }
      return {measurements};
    });
  }
  await ev("document.querySelector('#responsive-probe').remove()");
  if(phase!=='after'||process.env.RESPONSIVE_KEYS||process.env.RESPONSIVE_WIDTHS)return;
  await test('Editor mobile — frame, perubahan, riwayat dan draft', async()=>{
    await click('#deviceSeg [data-device=mobile]');await sleep(500);
    const frameInfo=()=>ev(`(()=>{const f=document.querySelector('#mockup iframe[data-bundled-template]'),s=document.querySelector('.device-screen'),b=document.querySelector('#device .device-bar');
      const r=f.getBoundingClientRect(),sr=s.getBoundingClientRect(),br=b.getBoundingClientRect(),w=f.contentWindow;
      return {width:w.innerWidth,height:w.innerHeight,scrollHeight:w.document.documentElement.scrollHeight,scrollY:w.scrollY,
        outer:s.scrollHeight-s.clientHeight,frameBottom:r.bottom,screenBottom:sr.bottom,barBottom:br.bottom,frameTop:r.top};})()`);
    const initial=await frameInfo();
    assert.ok(initial.width>=320&&initial.width<=390, JSON.stringify(initial));
    assert.ok(initial.scrollHeight>initial.height&&initial.outer<=2);
    assert.ok(initial.frameBottom<=initial.screenBottom+2&&initial.frameTop>=initial.barBottom-2);
    await ev("document.querySelector('#device').scrollIntoView({block:'center',behavior:'instant'})");
    await shot('editor-mobile-frame');
    await canvas(`(()=>{w.scrollTo({top:d.documentElement.scrollHeight,behavior:'instant'});return true;})()`);
    const bottom=await frameInfo();assert.ok(bottom.scrollY>0&&bottom.scrollY+bottom.height>=bottom.scrollHeight-3);
    const select=selector=>canvas(`(()=>{const e=root.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing '+${JSON.stringify(selector)});
      e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return e.getAttribute('data-uig-editor-id');})()`);
    const byId=(id, expr)=>canvas(`(()=>{const e=root.querySelector('[data-uig-editor-id="'+CSS.escape(${JSON.stringify(id)})+'"]');return ${expr};})()`);
    await canvas(`(()=>{const e=root.querySelector('h1');w.scrollTo({top:e.getBoundingClientRect().top+w.scrollY-60,behavior:'instant'});return true;})()`);
    await sleep(300);
    const textId=await select('h1');await input('#canvasTextInput', 'Judul mobile pengujian');
    assert.equal(await byId(textId, 'e.textContent'), 'Judul mobile pengujian');
    await input('#canvasTextColorInput', '#123456');
    assert.equal(await byId(textId, 'e.style.color'), 'rgb(18, 52, 86)');
    const beforeUndo=await frameInfo();await click('#editorUndoBtn');await ready();await sleep(150);
    const afterUndo=await frameInfo();
    assert.ok(Math.abs(afterUndo.scrollY-beforeUndo.scrollY)<=5, 'Undo scroll jump '+JSON.stringify({beforeUndo, afterUndo}));
    await click('#editorRedoBtn');await ready();await sleep(150);
    assert.equal(await byId(textId, 'e.style.color'), 'rgb(18, 52, 86)');
    const imageId=await select('img');
    await input('#canvasImageSourceInput', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a1cAAAAASUVORK5CYII=');
    assert.ok((await byId(imageId, "e.getAttribute('src')")).startsWith('data:image/png'));
    const handle=async mode=>canvas(`(()=>{const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="${mode==='resize'?'Ubah ukuran':'Pindahkan'}"]');
      if(!b||b.style.display==='none')throw Error('Handle unavailable');
      b.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));return true;})()`);
    const imageWidths=()=>byId(imageId, `(()=>{const a=[];for(let n=e;n&&n!==root;n=n.parentElement)a.push(n.style.width);return a.join('|');})()`);
    const widthsBefore=await imageWidths();
    await handle('resize');
    assert.notEqual(await imageWidths(), widthsBefore, 'Resize did not change width');
    const resized=await byId(imageId, `(()=>{for(let n=e;n&&n!==root;n=n.parentElement)if(n.style.width)return n.style.width;return '';})()`);
    assert.ok(resized);
    await click('#editorUndoBtn');await ready();await click('#editorRedoBtn');await ready();
    const section=await canvas(`(()=>{const s=[...root.querySelectorAll('section')].find(a=>[...a.parentElement.children].some(b=>b!==a&&UIGHybridLayout.canPlace(a,b,root)));
      if(!s)throw Error('No compatible sections');s.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return s.getAttribute('data-uig-editor-id');})()`);
    assert.ok(section);
    const sectionIndex=()=>byId(section, '[...e.parentElement.children].indexOf(e)');
    const indexBefore=await sectionIndex();
    await canvas(`(()=>{const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]');
      b.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',shiftKey:true,bubbles:true,cancelable:true}));return true;})()`);
    const indexAfter=await sectionIndex();assert.notEqual(indexAfter, indexBefore, 'Move did not change order');
    await click('#editorUndoBtn');await ready();assert.equal(await sectionIndex(), indexBefore);
    await click('#editorRedoBtn');await ready();assert.equal(await sectionIndex(), indexAfter);
    await ev("document.querySelector('#device').scrollIntoView({block:'center',behavior:'instant'})");
    const scrollDrag=await canvas(`(async()=>{
      w.scrollTo({top:0,behavior:'instant'});await new Promise(r=>setTimeout(r,100));
      const b=d.querySelector('[data-uig-editor-ui=layout] button[aria-label^="Pindahkan"]'),r=b.getBoundingClientRect();
      const fire=(el,type,x,y)=>el.dispatchEvent(new w.PointerEvent(type,{bubbles:true,cancelable:true,pointerId:42,button:0,clientX:x,clientY:y}));
      const before=w.scrollY;fire(b,'pointerdown',r.left+4,r.top+4);
      fire(d,'pointermove',w.innerWidth/2,w.innerHeight-8);
      await new Promise(r=>setTimeout(r,450));const after=w.scrollY;
      fire(d,'pointercancel',0,0);return {before,after};
    })()`);
    assert.ok(scrollDrag.after>scrollDrag.before+20, 'Mobile auto-scroll did not advance '+JSON.stringify(scrollDrag));
    assert.equal(await sectionIndex(), indexAfter, 'Cancelled drag changed layout');
    await until(()=>ev('window.__saved?.some(r=>r.id&&r.body.includes("Judul mobile pengujian")&&r.body.includes("data:image/png"))'), 'mobile autosave');
    const id=await ev('window.__saved.findLast(r=>r.id&&r.body.includes("Judul mobile pengujian")&&r.body.includes("data:image/png")).id');
    await nav('/dashboard?responsive-resume=1#projects');
    const card='[data-workspace-action=continue][data-id="'+id+'"]';
    await until(()=>ev('!!document.querySelector('+JSON.stringify(card)+')'), 'mobile draft card');
    await click(card);await ready();
    assert.equal(await byId(textId, 'e.textContent'), 'Judul mobile pengujian');
    assert.ok((await byId(imageId, "e.getAttribute('src')")).startsWith('data:image/png'));
    return {initial, bottom, resized, scrollDrag, restored:true};
  });
  await test('Editor statis — layout mobile dan resize', async()=>{
    await nav('/dashboard?responsive-static=1#generator');
    await until(()=>ev('!!document.querySelector("[data-generation-mode=template]")&&!document.querySelector("#methodSection").hidden'), 'method');
    await click('[data-generation-mode=template]');await until(()=>ev('!!document.querySelector("[data-use-template=kindergarten]")'), 'gallery');
    await click('[data-use-template=kindergarten]');await input('#appNameInput', 'Uji mobile statis');
    await click('#recommendBtn');await until(()=>ev('document.querySelector("#generatorFlow").classList.contains("stage-mockup")'), 'preview');
    await click('#editMockupBtn');await ready();await click('#deviceSeg [data-device=mobile]');await sleep(450);
    const layout=await canvas(`(()=>{const hero=root.querySelector('.mk-kid-hero'),grid=root.querySelector('.mk-kid-values');
      return {width:root.getBoundingClientRect().width,hero:w.getComputedStyle(hero).minHeight,columns:w.getComputedStyle(grid).gridTemplateColumns};})()`);
    assert.ok(layout.width<=390&&layout.columns.split(' ').length===1, JSON.stringify(layout));
    const image=await canvas(`(()=>{const e=root.querySelector('.mk-img');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return e.getAttribute('data-uig-editor-id');})()`);
    assert.ok(image);
    await canvas(`(()=>{const e=root.querySelector('h1');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));return true;})()`);
    await input('#canvasTextInput', 'Judul prasekolah uji');
    await click('#editorUndoBtn');await ready();
    await click('#editorRedoBtn');await ready();
    assert.equal(await canvas("root.querySelector('h1').textContent"), 'Judul prasekolah uji');
    return layout;
  });
};
