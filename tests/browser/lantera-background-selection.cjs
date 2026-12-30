// Menguji tampilan dan penggunaan template.
const fs = require('node:fs');
const path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname, 'template-image-regression.cjs'), 'utf8');
const prefix = fixture.slice(0, fixture.indexOf('  const keys ='))
  .replace('docs/design-creation-refinement/template-image-regression/screenshots', 'docs/design-creation-refinement/template-background-fix/screenshots')
  .replace('uig-image-audit-', 'uig-lantera-selection-');
const body = `
  await client.send('Page.navigate',{url:base+'/dashboard#generator'});
  await until(()=>client.eval("document.readyState==='complete' && !document.querySelector('#methodSection').hidden"),'dashboard');
  await client.click('[data-generation-mode=template]');
  await until(()=>client.eval("!!document.querySelector('[data-use-template=lantera]')"),'gallery');
  await client.click('[data-use-template=lantera]');
  await client.input('#appNameInput','Audit Lantera');
  await client.click('#recommendBtn');
  await until(()=>client.eval("!!document.querySelector('#mockup iframe[data-bundled-template]')?.contentDocument?.querySelector('#koreksi')"),'render');
  await client.click('#editMockupBtn');
  await until(()=>client.eval("!!document.querySelector('#mockup iframe[data-bundled-template]')?.contentDocument?.body?.__uigenesisCanvasEditor"),'editor');
  const result=await client.eval('('+function() {
    const d=document.querySelector('#mockup iframe[data-bundled-template]').contentDocument;
    const section=d.querySelector('#koreksi');
    section.scrollIntoView({block:'center',behavior:'instant'});
    section.dispatchEvent(new d.defaultView.MouseEvent('click',{bubbles:true,cancelable:true,detail:1}));
    const selected=d.querySelector('.canvas-selected-element');
    const input=document.querySelector('#canvasFillColorInput');
    input.value='#c89c9c'; input.dispatchEvent(new Event('input',{bubbles:true}));
    return {selected:selected?.outerHTML.slice(0,100),inline:section.style.backgroundColor,
      computed:d.defaultView.getComputedStyle(section).backgroundColor,
      child:d.defaultView.getComputedStyle(section.querySelector('.w')).backgroundColor,
      rect:[section.clientWidth,section.clientHeight]};
  }.toString()+')()');
  await client.shot('lantera-section-local-background');
  console.log(JSON.stringify(result));
  assert.equal(result.computed,'rgb(200, 156, 156)');
  const canvas=await client.eval('('+function() {
    const d=document.querySelector('#mockup iframe[data-bundled-template]').contentDocument;
    const mast=d.querySelector('.mast');
    mast.scrollIntoView({block:'center',behavior:'instant'});
    const r=mast.getBoundingClientRect(), x=r.left+8, y=r.top+8;
    const target=d.elementFromPoint(x,y);
    target.dispatchEvent(new d.defaultView.MouseEvent('click',{bubbles:true,cancelable:true,detail:1,clientX:x,clientY:y}));
    const selected=d.querySelector('.canvas-selected-element');
    const input=document.querySelector('#canvasFillColorInput');
    input.value='#78b4d2'; input.dispatchEvent(new Event('input',{bubbles:true}));
    const bg=e=>d.defaultView.getComputedStyle(e).backgroundColor;
    return {selected:selected?.tagName,body:bg(d.body),nav:bg(d.querySelector('nav')),section:bg(d.querySelector('#koreksi'))};
  }.toString()+')()');
  assert.deepEqual(canvas,{selected:'BODY',body:'rgb(120, 180, 210)',nav:'rgb(120, 180, 210)',section:'rgb(200, 156, 156)'});
  await client.shot('lantera-mast-background-selection');
  const nav=await client.eval('('+function() {
    const d=document.querySelector('#mockup iframe[data-bundled-template]').contentDocument;
    const nav=d.querySelector('nav');
    const r=nav.getBoundingClientRect(), x=r.left+5, y=r.top+5;
    const target=d.elementFromPoint(x,y);
    target.dispatchEvent(new d.defaultView.MouseEvent('click',{bubbles:true,cancelable:true,detail:1,clientX:x,clientY:y}));
    const selected=d.querySelector('.canvas-selected-element');
    const input=document.querySelector('#canvasFillColorInput');
    input.value='#aabbcc'; input.dispatchEvent(new Event('input',{bubbles:true}));
    return {selected:selected?.tagName,background:d.defaultView.getComputedStyle(nav).backgroundColor,
      body:d.defaultView.getComputedStyle(d.body).backgroundColor};
  }.toString()+')()');
  assert.deepEqual(nav,{selected:'NAV',background:'rgb(170, 187, 204)',body:'rgb(120, 180, 210)'});
  await until(()=>client.eval("Array.from(fixtureDrafts.values()).some(d=>d.payload.state.colors.background==='#78b4d2')"),'background autosave');
  const draft=await client.eval("Array.from(fixtureDrafts.values()).find(d=>d.payload.state.colors.background==='#78b4d2')");
  legacyPayload={...draft.payload,draft_id:draft.draft_id,revision:draft.revision};
  await client.send('Page.navigate',{url:base+'/dashboard?legacy=1#projects'});
  const resume='[data-workspace-action=continue][data-id="'+draft.draft_id+'"]';
  await until(()=>client.eval('!!document.querySelector('+JSON.stringify(resume)+')'),'draft list');
  await client.click(resume);
  await until(()=>client.eval("(async()=>{const read=()=>{const d=document.querySelector('#mockup iframe[data-bundled-template]')?.contentDocument;return d?.getElementById('uigenesis-template-palette') && d.defaultView.getComputedStyle(d.body).backgroundColor==='rgb(120, 180, 210)'};if(!read())return false;await new Promise(r=>setTimeout(r,800));return read()})()"),'restored background');
  console.log('LULUS: pemilihan latar mast, warna lokal, background global, autosave dan pemulihan draft simulasi.');
`;
new Function('require', '__dirname', prefix+body+fixture.slice(fixture.indexOf('})().catch(')))(require, __dirname);
