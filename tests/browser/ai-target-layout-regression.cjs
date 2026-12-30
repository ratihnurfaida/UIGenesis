// Menguji pengeditan dan pratinjau desain.
// Browser regression using the real renderer and picker with synthetic designs.
// No application bootstrap, database, or external provider is used.
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const files = new Set(['brand-logo.js', 'mockups.js', 'editor-targets.js', 'editor-ai-element.js', 'editor-ai-section.js', 'editor-history.js']);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'uig-ai-editor-'));
let browser, server, timer;
const requests = [];
const fixture = `<!doctype html><meta charset="utf-8">
<div id="picker"><button id="targetPickerToggle">Pilih</button><div id="targetPickerControls" hidden>
<span id="targetPickerStatus"></span></div></div><div id="canvas"></div>
<script>
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }
window.addEventListener('error', e => fetch('/result',{method:'POST',body:JSON.stringify([{name:'browser setup',status:'FAIL',error:e.message}])}));
</script>
${[...files].map(f => '<script src="/' + f + '"></script>').join('')}
<script>
(async () => {
  const results = [], canvas = document.querySelector('#canvas');
  const check = async (name, fn) => { try { await fn(); results.push({name, status:'PASS'}); }
    catch(e) { results.push({name, status:'FAIL', error:e.message}); } };
  const assert = (ok, msg) => { if (!ok) throw Error(msg); };
  const wait = f => new Promise(resolve => { f.addEventListener('load',resolve,{once:true}); });
  await check('uploaded logo replaces template fallback and remains optional', async () => {
    const logo = '/uploads/uigenesis/USR-TEST/logo.png';
    const marked = mkBrandLogo('Nusa Studio', logo);
    assert(marked.includes('/uploads/uigenesis/USR-TEST/logo.png') && marked.includes('<img'), 'uploaded logo missing');
    assert(mkBrandLogo('Nusa Studio', null).includes('<i>'), 'fallback missing');
    assert(!UIGBrandLogo.source('javascript:alert(1)', location.href), 'unsafe logo accepted');
  });
  await check('AI logo survives render and reload in single and multiple pages', async () => {
    const logo = '/uploads/uigenesis/USR-TEST/logo.png';
    const page = {name:'Home',html:'<header><a href="#home" class="brand"><i>NS</i>Nusa Studio</a><nav><a href="#menu">Menu</a></nav></header><main><h1>Halo</h1></main>',css:'header{display:flex}'};
    const st = {brand:'Nusa Studio',logo,application:{site_structure:'multi_page',pages:['Home'],aiMockup:{pages:[page]}}};
    for (const mode of ['multi_page','single_page']) {
      st.application.site_structure = mode;
      canvas.innerHTML = renderAiPrototypePage(st,'Home',page);
      const f = canvas.querySelector('iframe'); await wait(f);
      const d = f.contentDocument, img = d.querySelector('[data-uig-brand-image]');
      assert(img && img.src.includes('/uploads/uigenesis/USR-TEST/logo.png'), 'logo missing in '+mode);
      assert(d.querySelector('a.brand').getAttribute('href')==='#home' && d.querySelector('header nav a').textContent==='Menu', 'navigation changed');
      assert(!d.querySelector('a.brand i'), 'old initials still present');
      UIGBrandLogo.apply(d, logo, 'Nusa Studio');
      assert(d.querySelectorAll('[data-uig-brand-image]').length===1, 'duplicate logo');
    }
  });
  const pages = [
    {name:'Home',html:'<header class="hero"><h1>Selamat datang</h1><button>Mulai</button></header>',css:'.hero{color:rgb(10,20,30)}'},
    {name:'Product',html:'<section class="catalog-layout"><aside>Filter</aside><div class="product-grid"><article class="product-card"><img alt="Produk" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXcAAAAASUVORK5CYII="><h2>Produk panjang untuk katalog</h2><p>Deskripsi produk yang perlu terbaca.</p><button>Beli sekarang</button></article><article class="product-card"><h2>Produk kedua</h2><button>Detail</button></article></div></section>',css:'.hero{color:rgb(200,0,0)}.product-grid{display:grid;grid-template-columns:repeat(5,100px)}'}
  ];
  const state = {type:'fixture',brand:'Fixture',currentPage:'Home',application:{site_structure:'single_page',pages:['Home','Product'],aiMockup:{pages}}};
  let picker, selected, frame;
  async function render() {
    picker?.reset(); canvas.innerHTML = renderAiPrototypePage(state, state.currentPage, pages[0]);
    frame = canvas.querySelector('iframe'); await wait(frame);
    picker = UIGEditorTargets.createPicker({host:document.querySelector('#picker'),container:canvas,automatic:true,
      namespace:()=> state.application.site_structure==='single_page'?'fixture_single':'fixture_'+state.currentPage,onSelect:t=>selected=t});
    picker.enable();
  }
  function select(selector) {
    const d=frame.contentDocument; d.querySelector(selector).dispatchEvent(new d.defaultView.MouseEvent('click',{bubbles:true,cancelable:true}));
    return selected;
  }
  await check('single page target follows clicked section', async () => {
    await render();
    const t=select('.product-card h2'), root=t.element.closest('[data-generated-page]');
    const p=UIGAiElement.locate(t.element,root), body=UIGAiElement.parse(pages[1].html);
    assert(root.dataset.generatedPage==='Product' && state.currentPage==='Home','wrong source page');
    assert(UIGAiElement.matchesIdentity(body,p,t.id,'fixture_single',1),'element identity mismatch');
    assert(t.id.startsWith('uig_fixture_single_main-1_section-1_'),'wrong canonical prefix');
    const changed=UIGAiElement.apply(pages[1].html,p,'h2',t.id,{text:'Nama baru',styles:[]});
    assert(changed.includes('Nama baru') && pages[0].html.includes('Selamat datang'),'wrong page modified');
  });
  await check('section scope and cancel leave original intact', async () => {
    select('.product-card h2'); picker.setScope('section');
    const t=picker.getTarget(), root=t.element.closest('[data-generated-page]'), p=UIGAiElement.locate(t.element,root);
    assert(t.kind==='catalog-layout' || !!UIGEditorTargets.sectionKind(t.element),'section missing');
    const targets=UIGAiSection.targets(UIGAiElement.parse(pages[1].html),p,t.id,'fixture_single',1);
    assert(targets.map.has(t.id) && pages[1].html.includes('Produk panjang'),'invalid section');
    select('.product-card img'); assert(picker.getScope()==='element' && picker.getTarget().kind==='Gambar','target did not reset');
    select('.product-card button'); assert(picker.getTarget().kind==='Tombol','button not selected');
  });
  await check('page CSS isolated', async () => {
    const d=frame.contentDocument;
    assert(d.defaultView.getComputedStyle(d.querySelector('.hero')).color==='rgb(10, 20, 30)','other page CSS leaked');
  });
  for (const width of [320,390,768,1366,1440]) for (const zoom of [.5,.75,1,1.25]) {
    await check('catalog '+width+' zoom '+zoom, async () => {
      frame.style.cssText='display:block;border:0;width:'+width+'px;height:700px;zoom:'+zoom;
      const d=frame.contentDocument, w=frame.contentWindow;
      await new Promise(r=>requestAnimationFrame(r));
      assert(d.documentElement.scrollWidth<=w.innerWidth+2,'horizontal overflow');
      const card=d.querySelector('.product-card'), img=card.querySelector('img'), r=card.getBoundingClientRect(), b=card.querySelector('button').getBoundingClientRect();
      assert(b.right<=r.right+1 && b.bottom<=r.bottom+1,'button outside card');
      const s=w.getComputedStyle(img); assert(s.objectFit==='cover' && s.aspectRatio==='4 / 3','image ratio');
    });
  }
  await check('multipage target identity', async () => {
    state.application.site_structure='multi_page'; await render();
    const t=select('.hero h1'), p=UIGAiElement.locate(t.element,frame.contentDocument.body);
    assert(UIGAiElement.matchesIdentity(UIGAiElement.parse(pages[0].html),p,t.id,'fixture_Home',null),'multipage identity mismatch');
  });
  await check('button text color survives serialization and important child rules', async () => {
    const html = '<section><button class="cta"><span>Pesan</span><svg aria-hidden="true"></svg></button></section><p>Di luar</p>';
    const id = 'uig_fixture_section-0_button-0';
    const changed = UIGAiElement.apply(html, [0,0], 'button', id, {
      text:null, styles:[{property:'color',value:'#ffffff'},{property:'background-color',value:'#008800'}]
    });
    const f = document.createElement('iframe'); f.sandbox = 'allow-same-origin';
    f.srcdoc = '<style>.cta,.cta span{color:#222222!important}</style>' + changed;
    const loaded = wait(f); document.body.append(f); await loaded;
    const d = f.contentDocument, w = f.contentWindow;
    assert(w.getComputedStyle(d.querySelector('button span')).color === 'rgb(255, 255, 255)', 'child color lost on reload');
    assert(w.getComputedStyle(d.querySelector('button')).backgroundColor === 'rgb(0, 136, 0)', 'background lost');
    assert(!d.querySelector('svg').hasAttribute('style') && d.querySelector('p').textContent === 'Di luar', 'outside target changed');
    f.remove();
  });
  await check('formatted heading keeps markup and surrounding content', async () => {
    const html = '<h1>Belanja <em>lebih mudah</em><br><strong>hari ini</strong></h1><p>Asli</p>';
    const changed = UIGAiElement.apply(html, [0], 'h1', 'uig_fixture_h1-0', {
      text:['Temukan','produk baru','sekarang'], styles:[]
    });
    const d = UIGAiElement.parse(changed);
    assert(d.querySelector('em').textContent === 'produk baru' && d.querySelector('strong').textContent === 'sekarang', 'format lost');
    assert(d.querySelector('br') && d.querySelector('p').textContent === 'Asli', 'outside target changed');
  });
  await fetch('/result',{method:'POST',body:JSON.stringify(results)});
})().catch(e=>fetch('/result',{method:'POST',body:JSON.stringify([{name:'setup',status:'FAIL',error:e.message}])}));
</script>`;
server = http.createServer((req, res) => {
  requests.push(req.url);
  const name = req.url.slice(1);
  if (name === 'result' && req.method === 'POST') {
    let body = ''; req.on('data', c => body += c); req.on('end', () => {
      res.end('ok'); const results = JSON.parse(body);
      for (const r of results) console.log(r.status, r.name, r.error || '');
      console.log(results.filter(r => r.status === 'PASS').length + '/' + results.length + ' passed');
      process.exitCode = results.some(r => r.status === 'FAIL') ? 1 : 0; finish();
    }); return;
  }
  if (!name) { res.setHeader('Content-Type', 'text/html'); res.end(fixture); return; }
  if (files.has(name)) { res.setHeader('Content-Type', 'text/javascript'); res.end(fs.readFileSync(path.join(root, 'public/assets/js', name))); return; }
  res.writeHead(404).end();
});
function finish() {
  clearTimeout(timer); browser?.kill(); server.close();
  // Chrome can briefly retain profile handles on Windows.
  setTimeout(() => { try { fs.rmSync(profile, {recursive:true, force:true, maxRetries:5, retryDelay:200}); } catch (_) {} }, 1500);
}
server.listen(0, '127.0.0.1', () => {
  const chrome = process.env.DRAFT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  browser = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--user-data-dir='+profile,
    'http://127.0.0.1:'+server.address().port+'/'], {windowsHide:true, stdio:'ignore'});
  browser.on('error', e=>{console.error(e.message);process.exitCode=1;finish();});
  timer=setTimeout(()=>{console.error('Browser test timed out; local requests:', requests.slice(0, 15));process.exitCode=1;finish();}, 60000);
});
