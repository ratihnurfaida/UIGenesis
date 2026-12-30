// Menguji tampilan dan penggunaan template.
// Reuse the isolated browser fixture and CDP transport from the image regression test.
const fs = require('node:fs');
const path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname, 'template-image-regression.cjs'), 'utf8');
const marker = '  const keys =';
const ending = '})().catch(';
const start = fixture.indexOf(marker);
const end = fixture.indexOf(ending, start);
if (start < 0 || end < 0) throw Error('Browser fixture markers missing');
const prefix = fixture.slice(0, start)
  .replace('docs/design-creation-refinement/template-image-regression/screenshots', 'docs/design-creation-refinement/template-background-fix/screenshots')
  .replace('uig-image-audit-', 'uig-background-audit-');
const body = `
  const keys = ['fitness','saltbox','aurelia_finch','discover','lexa','mend','pendoporasa','hollr','velora','sehatprima','lantera','maribertemu','smacendikia','kindergarten'];
  const phase = process.env.BACKGROUND_PHASE || 'before';
  const results = [];
  for (const key of (process.env.BACKGROUND_KEYS ? process.env.BACKGROUND_KEYS.split(',') : keys)) {
    try { await client.eval('sessionStorage.clear()'); } catch {}
    await client.send('Page.navigate',{url:base+'/dashboard?background-audit='+key+'#generator'});
    await until(()=>client.eval("document.readyState==='complete' && !!document.querySelector('[data-generation-mode=template]') && !document.querySelector('#methodSection').hidden"),'dashboard '+key);
    await client.click('[data-generation-mode=template]');
    await until(()=>client.eval('!!document.querySelector("[data-use-template='+key+']")'),'gallery '+key);
    await client.click('[data-use-template='+key+']');
    await client.input('#appNameInput','Audit '+key);
    await client.click('#recommendBtn');
    await until(()=>client.eval("!!document.querySelector('#mockupSection iframe[data-bundled-template],#mockupSection .mk-kindergarten') && (document.querySelector('#mockupSection iframe[data-bundled-template]')?.contentDocument?.body?.innerText.trim().length || document.querySelector('#mockupSection .mk-kindergarten'))"),'render '+key);
    await client.click('#editMockupBtn');
    await until(()=>client.eval("!!document.querySelector('#mockupSection iframe[data-bundled-template]')?.contentDocument?.body?.__uigenesisCanvasEditor || !!document.querySelector('#mockup')?.__uigenesisCanvasEditor"),'edit '+key);
    await sleep(300);
    const inspect = function() {
      const frame=document.querySelector('#mockup iframe[data-bundled-template]');
      const doc=frame?.contentDocument || document, win=doc.defaultView;
      const root=frame ? doc.documentElement : document.querySelector('#mockup .mk') || document.querySelector('#mockup');
      const body=frame ? doc.body : root;
      const css=win.getComputedStyle(body);
      const rootCss=win.getComputedStyle(root);
      const sample = node => {
        if (!node) return null;
        const s=win.getComputedStyle(node), r=node.getBoundingClientRect();
        return {tag:node.tagName, cls:node.className?.toString().slice(0,100), color:s.color, bg:s.backgroundColor, image:s.backgroundImage.slice(0,120), box:[r.width,r.height]};
      };
      const vars={};
      for (const name of Array.from(rootCss)) if(name.startsWith('--')) {
        const value=rootCss.getPropertyValue(name).trim();
        if (/^(#[\\da-f]{3,8}|rgb|hsl)/i.test(value)) vars[name]=value;
      }
      const samples=[...body.querySelectorAll('main,section,header,nav,article,button,h1,p,footer')].filter(n=>{const r=n.getBoundingClientRect();return r.width>50 && r.height>20;}).slice(0,12).map(sample);
      return {body:sample(body),rootBg:rootCss.backgroundColor,vars,samples,nav:sample(body.querySelector('nav')),
        primaryTool:!document.querySelector('#canvasColorTool').hidden,
        backgroundTool:!document.querySelector('#canvasBackgroundTool')?.hidden};
    };
    const before=await client.eval('('+inspect.toString()+')()');
    if(key==='lantera') {
      if (phase==='before') await client.eval("document.querySelector('#canvasBackgroundTool').hidden=true");
      await client.eval("document.querySelector('#canvasColorTool').scrollIntoView({block:'center',behavior:'instant'})");
      await client.shot(phase+'-lantera-original');
    }
    const swatch=phase==='before' ? '#canvasColorInput' : '#canvasBackgroundInput';
    const available=await client.eval('!!document.querySelector('+JSON.stringify(swatch)+')');
    let after=null;
    if(available) {
      await client.input(swatch,'#78b4d2');
      await sleep(350);
      after=await client.eval('('+inspect.toString()+')()');
      if(key==='lantera') await client.shot(phase+'-lantera-changed');
    }
    let checks = {};
    if (phase === 'after' && after) {
      const expected='rgb(120, 180, 210)';
      checks.background=after.body.bg===expected;
      checks.backgroundTool=after.backgroundTool;
      checks.textPreserved=before.samples.every((s,i)=>!after.samples[i] || s.color===after.samples[i].color);
      checks.buttonsPreserved=before.samples.every((s,i)=>s.tag!=='BUTTON' || s.bg===after.samples[i]?.bg);
      checks.layoutPreserved=before.samples.every((s,i)=>!after.samples[i] || s.box.every((n,j)=>Math.abs(n-after.samples[i].box[j])<1));
      if(key==='lantera') checks.navigation=after.nav?.bg===expected;
      const local=await client.eval('('+function() {
        const doc=document.querySelector('#mockup iframe[data-bundled-template]')?.contentDocument || document;
        const root=doc===document ? document.querySelector('#mockup') : doc.body;
        const heading=root.querySelector('h1');
        if(!heading) return false;
        heading.dispatchEvent(new doc.defaultView.MouseEvent('click',{bubbles:true,cancelable:true}));
        if(doc.querySelector('.canvas-selected-element')!==heading) return false;
        const input=document.querySelector('#canvasTextColorInput');
        input.value='#ab3456'; input.dispatchEvent(new Event('input',{bubbles:true}));
        const fill=document.querySelector('#canvasFillColorInput');
        fill.value='#aabbcc'; fill.dispatchEvent(new Event('input',{bubbles:true}));
        return {
          text:doc.defaultView.getComputedStyle(heading).color==='rgb(171, 52, 86)',
          fill:doc.defaultView.getComputedStyle(heading).backgroundColor==='rgb(170, 187, 204)'
        };
      }.toString()+')()');
      checks.localText=local?.text || false;
      checks.localFill=local?.fill || false;
      const image=await client.eval('('+function() {
        const doc=document.querySelector('#mockup iframe[data-bundled-template]')?.contentDocument || document;
        const root=doc===document ? document.querySelector('#mockup') : doc.body;
        const image=[...root.querySelectorAll('*')].find(e=>e.getBoundingClientRect().width>1 &&
          (e.tagName==='IMG' || doc.defaultView.getComputedStyle(e).backgroundImage.includes('url(')));
        if(!image) return null;
        image.dispatchEvent(new doc.defaultView.MouseEvent('click',{bubbles:true,cancelable:true}));
        if(doc.querySelector('.canvas-selected-element')!==image) return false;
        const input=document.querySelector('#canvasImageSourceInput');
        input.value=location.origin+'/audit-image/portrait.svg';
        input.dispatchEvent(new Event('input',{bubbles:true}));
        return (image.getAttribute('src') || image.style.backgroundImage).includes('/audit-image/portrait.svg');
      }.toString()+')()');
      checks.imageReplacement=image;
      try {
        const matches="d=>d.payload.state.type==="+JSON.stringify(key)+" && d.payload.state.colors.background==='#78b4d2' && JSON.stringify(d.payload.state.customPages||{}).includes('rgb(170, 187, 204)')";
        await until(()=>client.eval("Array.from(fixtureDrafts.values()).some("+matches+")"),'autosave '+key);
        const draft=await client.eval("Array.from(fixtureDrafts.values()).find("+matches+")");
        legacyPayload={...draft.payload,draft_id:draft.draft_id,revision:draft.revision};
        await client.send('Page.navigate',{url:base+'/dashboard?legacy=1#projects'});
        const resume='[data-workspace-action=continue][data-id="'+draft.draft_id+'"]';
        await until(()=>client.eval('!!document.querySelector('+JSON.stringify(resume)+')'),'draft list '+key);
        const origin=await client.eval('performance.timeOrigin');
        await client.send('Page.reload');
        await until(()=>client.eval('performance.timeOrigin!=='+origin+' && document.readyState==="complete" && !!document.querySelector('+JSON.stringify(resume)+')'),'refresh '+key);
        await client.click(resume);
        await until(()=>client.eval("(async()=>{const read=()=>{const f=document.querySelector('#mockup iframe[data-bundled-template]');const d=f?.contentDocument;if(f && (!d?.getElementById('uigenesis-template-palette') || d.URL==='about:blank')) return '';const b=d?.body || document.querySelector('#mockup');return b?.ownerDocument.defaultView.getComputedStyle(b).backgroundColor;};if(read()!=='rgb(120, 180, 210)') return false;await new Promise(r=>setTimeout(r,800));return read()==='rgb(120, 180, 210)';})()"),'restore background '+key);
        const restored=await client.eval('('+inspect.toString()+')()');
        checks.draftRestored=restored.body.bg===expected;
        if (!checks.draftRestored) {
          checks.restoredBackground=restored.body.bg;
          await client.shot('restore-failure-'+key);
        }
        if(key==='lantera') await client.shot('after-lantera-restored');
      } catch(error) { checks.draftRestored=false; checks.error=error.message; }
    }
    results.push({key,before,after,checks});
    console.log(key, before.body?.bg, JSON.stringify(before.vars).slice(0,160), 'changed', after?.body?.bg || 'unavailable');
  }
  fs.writeFileSync(path.join(shots,'measurements-'+phase+(process.env.BACKGROUND_KEYS?'-subset':'')+'.json'),JSON.stringify(results,null,2));
`;
const cleanup = fixture.slice(end);
new Function('require', '__dirname', prefix+body+cleanup)(require, __dirname);
