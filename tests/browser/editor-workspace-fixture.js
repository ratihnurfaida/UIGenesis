// Menyiapkan data dan skema untuk pengujian terisolasi.
(async function () {
  const output = document.querySelector('#results');
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  const params = new URLSearchParams(location.search);
  if (!params.has('child')) {
    const results = [];
    for (const width of [1440, 1280, 1024, 768, 390, 320]) {
      const frame = document.createElement('iframe');
      frame.style.cssText = 'position:absolute;left:-20000px;width:' + width + 'px;height:720px;border:0';
      frame.src = '?child=1';
      const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
      document.body.append(frame); await loaded;
      for (let n = 0; n < 100 && frame.contentDocument.querySelector('#results').textContent === 'RUNNING'; n++)
        await new Promise(resolve => setTimeout(resolve, 30));
      results.push({ width, result: frame.contentDocument.querySelector('#results').textContent });
      frame.remove();
    }
    output.textContent = JSON.stringify(results); return;
  }
  try {
    const $ = selector => document.querySelector(selector);
    const visible = el => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
    assert(!visible($('.sidebar')) && !visible($('#flowSteps')), 'Dashboard atau stepper masih terlihat');
    assert(visible($('.device-screen')), 'Canvas tidak terlihat');
    const narrow = innerWidth <= 1000;
    assert(visible($('#workspacePagesToggle')) === narrow, 'Toggle halaman tidak sesuai ukuran');
    assert(visible($('.workspace-ai-panel')) === !narrow, 'Panel AI tidak sesuai ukuran');
    if (narrow) {
      $('#generatorFlow').classList.add('workspace-panel-open', 'workspace-pages-open');
      assert(visible($('.workspace-ai-panel')) && visible($('#prototypePages')), 'Panel kecil tidak terbuka');
    }
    assert(document.documentElement.scrollWidth <= innerWidth, 'Halaman utama meluber horizontal');
    const html = '<main><h1>Judul</h1><p>Bagian lain</p></main>';
    const frame = document.createElement('iframe');
    frame.dataset.aiCodePage = 'Home'; frame.setAttribute('sandbox', 'allow-same-origin');
    frame.srcdoc = '<!doctype html><body>' + html + '<script>parent.__unsafe=true<\/script></body>';
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    $('#mockup').append(frame); await loaded;
    const picker = UIGEditorTargets.createPicker({ host: $('#picker'), container: $('#mockup'), namespace: () => 'demo_Home', keepActiveOnEscape: true });
    picker.enable();
    const doc = frame.contentDocument, title = doc.querySelector('h1');
    $('#mockup').style.width = '1280px'; $('#mockup').style.zoom = '.5';
    assert(Math.abs($('#mockup').getBoundingClientRect().width - 640) < 2, 'Zoom mengubah ukuran canvas');
    title.dispatchEvent(new doc.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
    assert(picker.getContext()?.tag === 'h1' && !window.__unsafe, 'Seleksi atau sandbox gagal');
    const path = UIGAiElement.locate(title, doc.body), id = picker.getTarget().id;
    const result = UIGAiElement.apply(html, path, 'h1', id, { text: 'Judul baru', styles: [{ property: 'color', value: '#123456' }] });
    const parsed = UIGAiElement.parse(result);
    assert(parsed.querySelector('h1').textContent === 'Judul baru' && parsed.querySelector('h1').style.color, 'Patch tidak diterapkan');
    assert(parsed.querySelector('p').outerHTML === '<p>Bagian lain</p>', 'Elemen lain berubah');
    const original = "<main class='hero'><h1>Judul</h1><p class='other'>Bagian lain</p></main>";
    const changed = UIGAiElement.apply(original, [0, 0], 'h1', id, { text: 'Baru', styles: [] });
    assert(changed.startsWith("<main class='hero'>") && changed.endsWith("<p class='other'>Bagian lain</p></main>"), 'Sumber di luar target berubah');
    const svgSource = '<main><svg><path d="M0 0"/></svg><h1>Judul</h1></main>';
    const svgEdited = UIGAiElement.apply(svgSource, [0, 1], 'h1', 'svg-target', { text: 'Baru', styles: [] });
    assert(svgEdited.startsWith('<main><svg><path d="M0 0"/></svg>'), 'SVG di luar target berubah');
    const reopened = JSON.parse(JSON.stringify({ html: changed }));
    assert(UIGAiElement.parse(reopened.html).querySelector('h1').getAttribute('data-uig-editor-id') === id, 'Identitas hilang saat dibuka ulang');
    const history = new UIGEditorHistory.EditorHistory();
    history.start({ html: original }, 'Home'); history.record(reopened, 'Home');
    assert(history.undo().design.html === original && history.redo().design.html === changed, 'Undo/redo perubahan AI gagal');
    let rejected = false;
    try { UIGAiElement.apply(html, path, 'h1', id, { text: '<script>', styles: [] }); } catch { rejected = true; }
    assert(rejected, 'Markup tidak ditolak');
    doc.dispatchEvent(new doc.defaultView.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    // Escape is handled on the selected canvas, so dispatch there.
    title.dispatchEvent(new doc.defaultView.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    assert(picker.active && !picker.getTarget(), 'Escape menonaktifkan seleksi');
    const styles = UIGAiElement.styleContext(title);
    assert(/^#[a-f0-9]{6}$/.test(styles.color), 'Konteks warna tidak valid');
    picker.reset();
    const manual = document.createElement('iframe');
    manual.dataset.bundledTemplate = 'fixture'; manual.setAttribute('sandbox', 'allow-same-origin');
    manual.srcdoc = '<!doctype html><body><section style="width:500px;height:180px"><h1 style="width:100px;height:35px">Judul</h1></section></body>';
    const ready = new Promise(resolve => manual.addEventListener('load', resolve, { once: true }));
    $('#mockup').replaceChildren(manual); await ready;
    const md = manual.contentDocument, heading = md.querySelector('h1');
    let commits = 0;
    const layout = UIGHybridLayout.attach(md.body, { enabled: () => true, identify: () => {}, commit: () => commits++ });
    layout.select(heading);
    const handle = md.querySelector('[aria-label^="Pindahkan elemen"]'), r = heading.getBoundingClientRect();
    const fire = (el, type, x, y) => el.dispatchEvent(new md.defaultView.PointerEvent(type,
      { bubbles: true, cancelable: true, pointerId: 7, button: 0, clientX: x, clientY: y }));
    fire(handle, 'pointerdown', r.left + 5, r.top + 5);
    fire(md, 'pointermove', r.left + 15, r.top + 5);
    fire(md, 'pointerup', r.left + 15, r.top + 5);
    assert(commits === 1 && heading.style.translate, 'Drag template pada zoom gagal');
    layout.destroy(); output.textContent = 'PASS';
  } catch (error) { output.textContent = 'FAIL: ' + error.message; }
})().catch(error => { document.querySelector('#results').textContent = 'FAIL: ' + error.message; });
