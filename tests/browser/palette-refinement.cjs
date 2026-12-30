// Menguji pemilihan dan penerapan warna.
// Isolated UI fixture. No application database or AI service is contacted.
const fsPalette = require('node:fs');
const pathPalette = require('node:path');
const fixturePalette = fsPalette.readFileSync(pathPalette.join(__dirname, 'template-image-regression.cjs'), 'utf8');
const startPalette = fixturePalette.indexOf('  const keys =');
const endPalette = fixturePalette.indexOf('})().catch(', startPalette);
if (startPalette < 0 || endPalette < 0) throw Error('Browser fixture markers missing');
const phasePalette = process.env.PALETTE_PHASE || 'after';
const prefixPalette = fixturePalette.slice(0, startPalette)
  .replace('docs/design-creation-refinement/template-image-regression/screenshots', 'docs/design-creation-refinement/palette-system-refinement/screenshots')
  .replace('uig-image-audit-', 'uig-palette-audit-')
  .replace("if (url.pathname === '/ai/palette') return json", `
  if (url.pathname === '/ai/palette' && location.search.includes('paletteCase=invalid')) return json({palettes:[{name:'Invalid',colors:{}}]});
  if (url.pathname === '/ai/palette' && location.search.includes('paletteCase=timeout')) return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('Timed out','AbortError'))));
  if (url.pathname === '/ai/palette' && location.search.includes('paletteCase=lowcontrast')) return json({palettes:[
    {name:'Kontras rendah',colors:{primary:'#2855a5',secondary:'#849cce',accent:'#e49b45',background:'#ffffff',text:'#eeeeee'}},
    {name:'Alternatif hangat',colors:{primary:'#a54e36',secondary:'#cf9174',accent:'#356c68',background:'#f4e5d8',text:'#392721'}},
    {name:'Alternatif hijau',colors:{primary:'#276353',secondary:'#8caa91',accent:'#b99155',background:'#e7eee5',text:'#23362d'}}
  ]});
  if (url.pathname === '/ai/palette') return json`)
  .replace('window.fixtureRequests = [];', `window.fixtureRequests = [];
  if (location.search.includes('paletteCase=timeout')) {
    const timer=window.setTimeout.bind(window);
    window.setTimeout=(fn,ms,...args)=>timer(fn,ms===50000?30:ms,...args);
  }`)
  .replace("colors: { primary:'#4f46e5', secondary:'#818cf8', accent:'#c084fc', background:'#f8fafc', text:'#1e293b' }",
    "colors: [null,{primary:'#2855a5',secondary:'#849cce',accent:'#e49b45',background:'#edf2fc',text:'#192a48'},{primary:'#a54e36',secondary:'#cf9174',accent:'#356c68',background:'#f4e5d8',text:'#392721'},{primary:'#276353',secondary:'#8caa91',accent:'#b99155',background:'#e7eee5',text:'#23362d'}][n]");
const bodyPalette = `
  const originalClick = client.click.bind(client);
  client.click = async selector => {
    try { return await originalClick(selector); }
    catch (error) { throw Error('Klik '+selector+' gagal: '+error.message); }
  };
  const widths = process.env.PALETTE_WIDTHS ? process.env.PALETTE_WIDTHS.split(',').map(Number) : [1440,1280,1024,768,390,375,320];
  const results = [];
  for (const width of widths) {
    await client.send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
    await client.send('Page.navigate',{url:base+'/dashboard?palette-audit='+width+'#generator'});
    await until(()=>client.eval("document.readyState==='complete' && !!document.querySelector('[data-generation-mode=ai]')"),'dashboard');
    await client.click('[data-generation-mode=ai]');
    await until(()=>client.eval("!!document.querySelector('#appNameInput') && !document.querySelector('#appNameInput').disabled"),'form');
    await client.input('#appNameInput','Proyek Palet Uji');
    await client.input('#appCategory','commerce');
    await client.input('#appStyle','modern');
    await client.eval("document.querySelectorAll('#pageOptions input').forEach(e=>{if(!e.checked)e.click()})");
    await client.click('#recommendBtn');
    await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-palette') && !!document.querySelector('#builtInPaletteGallery [data-community-palette]')"),'palette');
    await client.eval("document.querySelector('#recommendationSection').scrollIntoView({block:'start',behavior:'instant'});window.scrollBy(0,-110)");
    await client.shot(phasePalette+'-'+width);
    if (phasePalette === 'after') {
      await client.eval("document.querySelectorAll('#recommendationList details,#builtInPaletteGallery details').forEach(e=>e.open=true)");
    }
    const measure = await client.eval('('+ (function measureCards(){return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
      cards:[...document.querySelectorAll('#recommendationList .recommendation-card,#builtInPaletteGallery .recommendation-card')].map(e=>({
        width:e.getBoundingClientRect().width,labels:[...(e.closest('.palette-card-shell') || e).querySelectorAll('.palette-color-label')].map(n=>({text:n.textContent,width:n.clientWidth,scroll:n.scrollWidth}))
      }))};}).toString()+')()');
    results.push(measure);
    assert.ok(measure.scrollWidth <= width, 'page overflow at '+width);
    for (const card of measure.cards) for (const label of card.labels)
      assert.ok(label.scroll <= label.width + 1, 'label clipped at '+width+': '+label.text);
    if (phasePalette === 'after') {
      assert.ok(measure.cards.every(card=>card.labels.length===5),'five detail labels');
      await client.eval("document.querySelectorAll('#recommendationList details,#builtInPaletteGallery details').forEach(e=>e.open=false)");
    }
    if (width === 1440) {
      await client.click('#builtInPaletteGallery [data-edit-community-palette]');
      await client.eval("document.querySelector('#communityPaletteEditor').scrollIntoView({block:'center',behavior:'instant'})");
      await client.shot(phasePalette+'-editor');
      if (phasePalette === 'after') {
        await client.click('[data-community-edit-cancel]');
        assert.equal(await client.eval("document.querySelectorAll('#recommendationList [data-edit-ai-palette]').length"),0);
        await sleep(1400);
        const selection = await client.eval("[...document.querySelectorAll('.recommendation-card[aria-pressed=true]')].map(e=>[e.dataset.recommendation||'',e.dataset.communityPalette||''])");
        const writes = await client.eval("window.fixtureRequests.filter(r=>r.path.startsWith('/user-drafts') && r.method!=='GET').length");
        await client.send('Page.bringToFront');
        await client.send('Emulation.setFocusEmulationEnabled',{enabled:true});
        await client.eval("document.querySelector('#recommendationList details summary').focus()");
        await client.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,text:'\\r',unmodifiedText:'\\r'});
        await client.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
        assert.ok(await client.eval("document.querySelector('#recommendationList details').open"),'keyboard opens details');
        await client.shot(phasePalette+'-details');
        await client.click('#recommendationList details summary');
        await client.click('#builtInPaletteGallery details summary');
        await client.click('#builtInPaletteGallery details summary');
        await sleep(1100);
        assert.deepEqual(await client.eval("[...document.querySelectorAll('.recommendation-card[aria-pressed=true]')].map(e=>[e.dataset.recommendation||'',e.dataset.communityPalette||''])"),selection);
        assert.equal(await client.eval("window.fixtureRequests.filter(r=>r.path.startsWith('/user-drafts') && r.method!=='GET').length"),writes,'details must not autosave');
        await client.eval("(()=>{const b=document.createElement('button');b.dataset.editCommunityPalette='999';document.querySelector('#builtInPaletteGallery').append(b);b.click();b.remove()})()");
        assert.ok(await client.eval("document.querySelector('#communityPaletteEditor').hidden"),'invalid gallery index blocked');
        await client.click('#builtInPaletteGallery [data-edit-community-palette]');
        await client.click('#builtInPaletteGallery [data-edit-community-palette]');
        for (const role of ['primary','secondary','accent','background','text']) {
          await client.click('[data-palette-role='+role+']');
          assert.equal(await client.eval("document.querySelector('[data-palette-custom]').value.length"),7);
        }
        await client.input('[data-palette-custom]','#ffffff');
        await client.click('[data-palette-role=background]');
        await client.input('[data-palette-custom]','#ffffff');
        assert.ok(await client.eval("!!document.querySelector('[data-palette-accept]')"));
        await client.click('[data-palette-dismiss]');
        assert.equal(await client.eval("!!document.querySelector('[data-palette-accept]')"),false);
        await client.click('[data-community-edit-cancel]');
        await client.click('#builtInPaletteGallery [data-edit-community-palette]');
        await client.click('[data-palette-role=text]');
        await client.input('[data-palette-custom]','#ffffff');
        await client.click('[data-palette-role=background]');
        await client.input('[data-palette-custom]','#ffffff');
        await client.click('[data-palette-accept]');
        await client.click('[data-community-edit-save]');
        await sleep(1400);
        assert.ok(await client.eval("[...fixtureDrafts.values()].some(d=>Object.values(d.payload.paletteUi?.overrides||{}).some(p=>p.colors.background==='#ffffff' && p.colors.text!=='#ffffff'))"));
        await client.click('#prepareDesignBtn');
        await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-design')"),'summary');
        assert.ok(await client.eval("document.querySelector('#designSummary').textContent.includes('Kustom')"));
        await sleep(1400);
        legacyPayload=await client.eval("(()=>{const d=[...fixtureDrafts.values()].at(-1);return {...structuredClone(d.payload),draft_id:'DRF-PALETTE-TEST',revision:1,project_id:null}})()");
        await client.send('Page.navigate',{url:base+'/dashboard?legacy=palette-test#projects'});
        await until(()=>client.eval("!!document.querySelector('[data-workspace-action=continue][data-id=DRF-PALETTE-TEST]')"),'saved draft');
        await client.click('[data-workspace-action=continue][data-id=DRF-PALETTE-TEST]');
        await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-design')"),'restored summary');
        assert.ok(await client.eval("document.querySelector('#designSummary').textContent.includes('Kustom')"));
        assert.equal(await client.eval("window.fixtureRequests.filter(r=>r.path==='/ai/palette').length"),0,'restore must not generate again');
        const oldColors={primary:'#123456',secondary:'#456789',accent:'#ab7654',background:'#fefefe',text:'#212121'};
        legacyPayload={...structuredClone(legacyPayload),draft_id:'DRF-LEGACY-AI'};
        legacyPayload.flowStep='design';
        legacyPayload.paletteUi={choices:[0],selected:0,source:'ai',
          aiChoices:[{name:'AI lama kustom',customized:true,colors:oldColors}],overrides:{}};
        legacyPayload.state.colors=oldColors;
        legacyPayload.state.selectedPalette=legacyPayload.paletteUi.aiChoices[0];
        await client.send('Page.navigate',{url:base+'/dashboard?legacy=old-ai#projects'});
        await until(()=>client.eval("!!document.querySelector('[data-workspace-action=continue][data-id=DRF-LEGACY-AI]')"),'old AI draft');
        await client.click('[data-workspace-action=continue][data-id=DRF-LEGACY-AI]');
        await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-design')"),'old AI summary');
        assert.ok(await client.eval("document.querySelector('#designSummary').textContent.includes('AI lama kustom')"));
        await client.click('#backToPaletteBtn');
        assert.equal(await client.eval("document.querySelectorAll('[data-edit-ai-palette]').length"),0);
        assert.ok(await client.eval("document.querySelector('#recommendationList').textContent.includes('AI lama kustom')"));
        assert.equal(await client.eval("window.fixtureRequests.filter(r=>r.path==='/ai/palette').length"),0);
      }
    }
  }
  if (phasePalette === 'after') for (const scenario of ['invalid','timeout']) {
    await client.send('Page.navigate',{url:base+'/dashboard?paletteCase='+scenario+'#generator'});
    await until(()=>client.eval("document.readyState==='complete' && !!document.querySelector('[data-generation-mode=ai]')"),'fallback dashboard');
    await client.click('[data-generation-mode=ai]');
    await client.input('#appNameInput','Uji Fallback');
    await client.input('#appCategory','commerce');
    await client.input('#appStyle','natural');
    await client.eval("document.querySelector('#pageOptions input').click()");
    await client.click('#recommendBtn');
    await until(()=>client.eval("document.querySelector('#recommendationNote').textContent.includes('lokal')"),'fallback '+scenario);
    assert.equal(await client.eval("document.querySelectorAll('#recommendationList [data-recommendation]').length"),0);
    await client.click('#builtInPaletteGallery [data-community-palette]');
    assert.equal(await client.eval("document.querySelectorAll('#builtInPaletteGallery [aria-pressed=true]').length"),1);
  }
  if (phasePalette === 'after') {
    await client.send('Page.navigate',{url:base+'/dashboard?paletteCase=lowcontrast#generator'});
    await until(()=>client.eval("document.readyState==='complete' && !!document.querySelector('[data-generation-mode=ai]')"),'contrast dashboard');
    await client.click('[data-generation-mode=ai]');
    await client.input('#appNameInput','Uji Kontras');
    await client.input('#appCategory','commerce');
    await client.input('#appStyle','modern');
    await client.eval("document.querySelector('#pageOptions input').click()");
    await client.click('#recommendBtn');
    await until(()=>client.eval("!!document.querySelector('#recommendationList [data-recommendation]')"),'contrast palette');
    assert.equal(await client.eval("document.querySelectorAll('.palette-context-note:not([hidden])').length"),1);
    assert.equal(await client.eval("document.querySelectorAll('#recommendationList [data-edit-ai-palette]').length"),0);
    await client.click('#recommendationList details summary');
    assert.ok(await client.eval("document.querySelector('#recommendationList details').textContent.includes('#EEEEEE')"));
    await client.click('#prepareDesignBtn');
    await until(()=>client.eval("document.querySelector('#generatorFlow').classList.contains('stage-design')"),'contrast summary');
    assert.ok(await client.eval("document.querySelector('#designSummary').textContent.includes('Kontras rendah')"));
    await sleep(1400);
    assert.ok(await client.eval("[...fixtureDrafts.values()].some(d=>d.payload.state?.selectedPalette?.colors?.text==='#eeeeee')"),'AI colors must remain unchanged');
  }
  fs.writeFileSync(path.join(shots,phasePalette+'-measurements.json'),JSON.stringify(results,null,2));
  console.log(JSON.stringify(results.map(r=>({width:r.width,scrollWidth:r.scrollWidth,cards:r.cards.length}))));
`;
new Function('require', '__dirname', 'process', 'phasePalette', prefixPalette + bodyPalette + fixturePalette.slice(endPalette))(require, __dirname, process, phasePalette);
