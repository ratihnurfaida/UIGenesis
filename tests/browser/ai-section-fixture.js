// Menyiapkan data dan skema untuk pengujian terisolasi.
(function () {
  const result = document.getElementById('results'), passed = [];
  const check = (condition, name) => { if (!condition) throw Error(name); passed.push(name); };
  const fail = fn => { try { fn(); return false; } catch (_) { return true; } };
  try {
    const html = '<section class="hero"><div><h1>Judul</h1><p>Isi</p></div></section>\n<section class="product-grid"><h2>Produk</h2></section>\n<section class="pricing"><h2>Harga</h2></section>';
    const root = document.getElementById('canvas');
    root.innerHTML = html;
    let selected = null;
    const picker = UIGEditorTargets.createPicker({ host: document.getElementById('picker'), container: root,
      namespace: () => 'demo_Home', onSelect: target => { selected = target; } });
    picker.enable();
    const mode = document.getElementById('targetPickerMode'); mode.value = 'section'; mode.dispatchEvent(new Event('change'));
    root.querySelector('h1').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    check(selected?.kind === 'hero' && selected.element.dataset.uigTargetKind === 'section', 'section selection and highlight');
    const id = selected.id, path = [0], ns = 'demo_Home';
    const source = UIGAiElement.parse(html);
    const targets = UIGAiSection.targets(source, path, id, ns, null);
    const heading = [...targets.map].find(([, value]) => value.el.tagName === 'H1')[0];
    const patch = { operations: [{ type: 'text', target: heading, property: '', value: 'Judul baru' },
      { type: 'style', target: heading, property: 'color', value: '#123456' }] };
    const updated = UIGAiSection.apply(html, path, 'section', id, ns, null, patch);
    check(updated.includes('Judul baru') && updated.includes('color:'), 'text and style applied');
    check(updated.slice(updated.indexOf('\n')) === html.slice(html.indexOf('\n')), 'outside sections byte identical');
    check(root.querySelector('h1').textContent === 'Judul', 'preview does not mutate canvas');
    const history = new UIGEditorHistory.EditorHistory();
    history.start({ html }, 'Home'); history.record({ html: updated }, 'Home');
    check(history.undo().design.html === html && history.redo().design.html === updated, 'undo and redo section');
    const exported = UIGEditorTargets.stripMetadata(updated.replace('<h1', '<h1 data-uig-target-selected="true" data-uig-target-kind="section"'));
    check(!exported.includes('data-uig-target-') && !exported.includes('data-uig-editor-id'), 'export strips editor metadata');
    const preview = UIGAiSection.preview(html, path, id, ns, null, patch, selected.element);
    check(preview.includes('Content-Security-Policy') && preview.includes('Judul baru') && !preview.includes('onclick='), 'sandbox preview');
    check(fail(() => UIGAiSection.apply(html, path, 'section', id, ns, null,
      { operations: [{ type: 'text', target: 'outside', property: '', value: 'X' }] })), 'reject outside target');
    check(fail(() => UIGAiSection.targets(UIGAiElement.parse('<section data-uig-editor-id="x"><p data-uig-editor-id="x">A</p></section>'), [0], 'x', ns, null)), 'reject duplicate identity');
    const nested = '<section><div><div>One</div><div>Two</div></div></section><p>Outside</p>';
    const nestedId = 'uig_demo_Home_section-0';
    const nestedTargets = UIGAiSection.targets(UIGAiElement.parse(nested), [0], nestedId, ns, null);
    const divs = [...nestedTargets.map].filter(([, t]) => t.el.textContent === 'One' || t.el.textContent === 'Two');
    const moved = UIGAiSection.apply(nested, [0], 'section', nestedId, ns, null,
      { operations: [{ type: 'move', target: divs[1][0], property: '', value: divs[0][0] }] });
    check(moved.indexOf('Two') < moved.indexOf('One') && moved.endsWith('<p>Outside</p>'), 'nested move keeps outside intact');
    const single = UIGAiSection.targets(UIGAiElement.parse('<section><p>A</p></section>'), [0],
      'uig_demo_single_main-1_section-2_section-0', 'demo_single', 2);
    check(single.map.size === 2, 'single page identity');
    picker.reset();
    root.innerHTML = '<section class="hero"><header><h1>Judul</h1></header></section>';
    const automatic = UIGEditorTargets.resolveAutomatic(root.querySelector('h1'), root, ns);
    check(automatic.element.kind === 'Judul' && automatic.section.kind === 'hero', 'automatic named parent section');
    result.textContent = 'PASS ' + passed.length + ': ' + passed.join(', ');
  } catch (error) { result.textContent = 'FAIL: ' + error.message + ' after ' + passed.join(', '); }
})();
