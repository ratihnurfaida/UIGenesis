// Menguji pengeditan dan pratinjau desain.
// Catalog loading and viewport checks. This does not claim editor interaction coverage.
module.exports=async function({ev, test, assert, networkErrors}) {
  const keys=await ev('Object.keys(TEMPLATES)'), origin=await ev('location.origin');
  for(const key of keys) await test('Katalog '+key, async()=>{
    const start=networkErrors.length;
    const pages=await ev('TEMPLATES['+JSON.stringify(key)+'].pages');
    const rows=[];
    for(const page of pages) {
      const args=JSON.stringify({key, page});
      const row=await ev('('+ (async function({key, page}) {
        const t=TEMPLATES[key], f=document.createElement('iframe');
        f.style.cssText='position:fixed;left:-20000px;top:0;border:0;width:390px;height:700px';
        const load=new Promise((resolve, reject)=>{
          const timer=setTimeout(()=>reject(Error('Frame load timeout')), 15000);
          f.onload=()=>{clearTimeout(timer);resolve();};
        });
        if(t.bundle) f.src=bundledTemplateUrl(t, page);
        else f.srcdoc='<html><head><link rel="stylesheet" href="/assets/css/tailwind.css"></head><body class="app-theme"><div class="mk">'+renderTemplatePage({type:key, brand:'Uji', templatePages:t.pages}, page)+'</div></body></html>';
        document.body.append(f);
        try {
          await load;
          for(let i=0;i<40;i++){
            if(f.contentDocument?.body?.innerText?.trim()||f.contentDocument?.body?.querySelector('img,svg')) break;
            await new Promise(r=>setTimeout(r, 100));
          }
          const d=f.contentDocument, w=f.contentWindow;
          if(!d?.body) throw Error('Document unavailable');
          await new Promise(r=>setTimeout(r, 200));
          await Promise.race([
            Promise.all([...d.images].filter(i=>i.getAttribute('src')).map(i=>{i.loading='eager';return i.decode().catch(()=>{});})),
            new Promise(r=>setTimeout(r, 3000))
          ]);
          const images=[...d.images].filter(i=>i.complete&&i.naturalWidth===0&&i.getAttribute('src')).map(i=>i.getAttribute('src')).slice(0, 10);
          const widths=[];
          for(const width of [320, 375, 390, 430, 768, 1280]){
            f.style.width=width+'px';
            const root=d.documentElement;
            const overflow=root.scrollWidth>root.clientWidth+2;
            const offenders=overflow?[...d.body.querySelectorAll('*')].filter(e=>{
              if(e.closest('svg,[aria-hidden=true]'))return false;
              const r=e.getBoundingClientRect(), s=w.getComputedStyle(e);
              return r.width&&r.height&&r.right>root.clientWidth+2&&s.visibility!=='hidden'&&s.display!=='none';
            }).slice(0, 8).map(e=>({tag:e.tagName, cls:String(e.className).slice(0, 100), right:Math.round(e.getBoundingClientRect().right)})):[];
            widths.push({width, client:root.clientWidth, scroll:root.scrollWidth, ...(overflow?{offenders}:{})});
          }
          return {page, content:!!(d.body.innerText.trim()||d.body.querySelector('img,svg')), images, widths,
            editable:{text:!!d.querySelector('h1,h2,p'), image:!!d.querySelector('img'), button:!!d.querySelector('button,a'), card:!!d.querySelector('article,.card,.mk-card'), section:!!d.querySelector('section')}};
        } finally {f.remove();}
      }).toString()+')('+args+')');
      rows.push(row);
    }
    const errors=networkErrors.slice(start).filter(e=>e.url?.startsWith(origin)&&e.error!=='net::ERR_ABORTED');
    assert.ok(rows.every(r=>r.content), 'Halaman kosong');
    // Keep asset and geometry evidence even if a template has issues.
    return {pages:rows, localErrors:errors, review:rows.some(r=>r.images.length||r.widths.some(w=>w.scroll>w.client+2))||errors.length>0};
  });
};
