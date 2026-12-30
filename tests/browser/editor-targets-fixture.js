// Menyiapkan data dan skema untuk pengujian terisolasi.
(async function () {
  const results = [], api = UIGEditorTargets, canvas = document.querySelector('#canvas');
  const assert = (condition, message) => { if (!condition) throw Error(message); };
  const check = async (name, fn) => { try { await fn(); results.push({ name, status: 'PASS' }); }
    catch (error) { results.push({ name, status: 'FAIL', error: error.message }); } };
  const fixture = '<nav><a href="#hero">Home</a></nav><section class="hero" id="hero"><h1 class="hero-title">Judul</h1><p>Deskripsi</p></section><div class="product-grid"><article>Produk</article></div><section class="testimonials">Ulasan</section><footer>Kontak</footer>';
  const picker = api.createPicker({ host: document.querySelector('#picker'), container: canvas, namespace: () => 'fixture_home' });
  const toggle = document.querySelector('#targetPickerToggle'), mode = document.querySelector('#targetPickerMode');
  const mountFrame = async attr => {
    const frame = document.createElement('iframe'); frame.setAttribute(attr, 'fixture');
    if (attr === 'data-ai-code-page') frame.setAttribute('sandbox', 'allow-same-origin');
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    frame.srcdoc = '<!doctype html><html><body>' + fixture + '</body></html>';
    canvas.replaceChildren(frame); await loaded; await new Promise(r => setTimeout(r, 20)); return frame;
  };
  const click = el => el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
  let frame, firstId, saves = 0;
  canvas.addEventListener('input', () => saves++);
  await check('Template memilih elemen tanpa mengubah konten atau memicu input', async () => {
    frame = await mountFrame('data-bundled-template'); toggle.click();
    const doc = frame.contentDocument, title = doc.querySelector('h1'), before = doc.body.textContent;
    click(title); const selected = picker.getContext(); firstId = selected?.id;
    assert(selected?.tag === 'h1' && selected.text === 'Judul', 'Konteks judul salah');
    assert(doc.body.textContent === before && saves === 0, 'Konten atau input berubah');
  });
  await check('Section mengenali navbar, hero, grid, testimonials dan footer', async () => {
    mode.value = 'section'; mode.dispatchEvent(new Event('change'));
    const doc = frame.contentDocument;
    for (const [selector, kind] of [['nav a', 'navbar'], ['h1', 'hero'], ['article', 'article'], ['.testimonials', 'testimonials'], ['footer', 'footer']]) {
      click(doc.querySelector(selector)); assert(picker.getContext()?.kind === kind, selector + ' tidak cocok');
    }
    assert(api.sectionKind(doc.querySelector('.product-grid')) === 'product-grid', 'Grid tidak dikenali');
  });
  await check('ID bertahan saat dipindah dan dibuka dari HTML tersimpan', async () => {
    const doc = frame.contentDocument, title = doc.querySelector('h1');
    doc.querySelector('footer').appendChild(title);
    assert(title.getAttribute(api.ID) === firstId, 'ID berubah saat dipindah');
    picker.reset(); const saved = doc.body.innerHTML;
    doc.body.innerHTML = saved; api.prepare(doc.body, 'fixture_home');
    assert(doc.querySelector('h1').getAttribute(api.ID) === firstId, 'ID berubah setelah buka ulang');
  });
  await check('Desain AI sandbox dan pergantian halaman', async () => {
    mode.value = 'element'; mode.dispatchEvent(new Event('change')); toggle.click();
    frame = await mountFrame('data-ai-code-page'); click(frame.contentDocument.querySelector('h1'));
    const id = picker.getContext()?.id;
    assert(id && frame.getAttribute('sandbox') === 'allow-same-origin', 'Seleksi/sandbox gagal');
    frame = await mountFrame('data-ai-code-page'); click(frame.contentDocument.querySelector('h1'));
    assert(picker.getContext()?.id === id, 'ID tidak konsisten setelah render ulang');
  });
  await check('ID duplikat ditolak dan metadata ekspor dibersihkan', async () => {
    const doc = frame.contentDocument, title = doc.querySelector('h1'), clone = title.cloneNode(true);
    title.after(clone); click(title); assert(!picker.getContext(), 'Duplikat diterima');
    const clean = api.stripMetadata(doc.body.innerHTML);
    assert(!clean.includes('data-uig-editor-id') && !clean.includes('data-uig-target-selected'), 'Metadata tertinggal');
  });
  await check('Konteks dibatasi dan elemen judul tidak dianggap section', async () => {
    const doc = frame.contentDocument, title = doc.querySelector('h1');
    assert(api.sectionKind(title) === null, 'Judul dianggap section');
    const section = doc.querySelector('section'); section.append('x'.repeat(1000));
    const target = api.resolve(section, doc.body, 'section', 'fixture_home');
    assert(api.context(target, doc.body)?.text.length === 500, 'Batas konteks tidak berlaku');
  });
  await check('Navigasi target dengan keyboard melalui tombol', async () => {
    document.querySelector('#targetPickerNext').click();
    assert(Boolean(picker.getContext()), 'Tombol berikutnya tidak memilih target: ' + document.querySelector('#targetPickerStatus').textContent);
    picker.reset(); assert(toggle.getAttribute('aria-pressed') === 'false', 'Reset gagal');
  });
  document.querySelector('#results').textContent = JSON.stringify(results);
  document.documentElement.dataset.result = results.every(r => r.status === 'PASS') ? 'PASS' : 'FAIL';
})().catch(error => { document.querySelector('#results').textContent = error.stack; document.documentElement.dataset.result = 'FAIL'; });
