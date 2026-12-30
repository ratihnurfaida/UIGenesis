// Mengelola pratinjau perubahan section dengan AI.
/* Scoped section proposals. No proposal modifies the live canvas before confirmation. */
(function (global) {
  'use strict';
  const tags = new Set(['section', 'article', 'header', 'nav', 'footer', 'aside', 'div', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'strong', 'b', 'em', 'small', 'a', 'button', 'label', 'figure', 'figcaption', 'img']);
  const textTags = new Set(['li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'strong', 'b', 'em', 'small', 'a', 'button', 'label', 'figcaption', 'div']);
  const styles = new Set(['color', 'background-color', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'width', 'height', 'border-color', 'border-width', 'border-style', 'border-radius', 'display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'gap', 'padding', 'order', 'grid-template-columns']);
  function targets(body, path, id, namespace, singleIndex) {
    const root = UIGAiElement.atPath(body, path);
    if (!root) throw Error('Section tidak ditemukan.');
    const prefix = 'uig_' + encodeURIComponent(namespace) + '_' + (singleIndex === null ? '' : 'main-1_section-' + singleIndex + '_');
    let node = body;
    const parts = [];
    for (const index of path) { node = node.children[index]; parts.push(node.tagName.toLowerCase() + '-' + index); }
    const counts = new Map();
    body.querySelectorAll('[data-uig-editor-id]').forEach(el => {
      const key = el.getAttribute('data-uig-editor-id'); if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });
    const map = new Map();
    let complete = true, visited = 0;
    function walk(el, segments, depth, parent) {
      if (++visited > 500 || map.size >= 40 || depth > 6) { complete = false; return; }
      const tag = el.tagName.toLowerCase();
      if (!tags.has(tag)) { complete = false; return; }
      const existing = el.getAttribute('data-uig-editor-id');
      let key = existing || prefix + segments.join('_');
      if (!existing) {
        const base = key; let suffix = 0;
        while (counts.has(key) || map.has(key)) key = base + '_' + (++suffix);
      }
      if (map.has(key) || (existing && counts.get(key) !== 1)) throw Error('Identitas section duplikat.');
      map.set(key, { el, parent, textEditable: !el.children.length && textTags.has(tag) });
      [...el.children].forEach((child, i) => walk(child, [...segments, child.tagName.toLowerCase() + '-' + i], depth + 1, key));
    }
    walk(root, parts, 0, null);
    if (!map.has(id) || map.get(id).el !== root) throw Error('Identitas section tidak cocok.');
    return { root, map, complete };
  }
  function applyOperations(section, patch) {
    if (!Array.isArray(patch?.operations) || !patch.operations.length || patch.operations.length > 16) throw Error('Operasi tidak valid.');
    const seen = new Set();
    for (const op of patch.operations) {
      const target = section.map.get(op.target), key = op.target + '|' + op.type + '|' + op.property;
      if (!target || seen.has(key) || typeof op.value !== 'string') throw Error('Target operasi tidak valid.');
      seen.add(key);
      if (op.type === 'text' && op.property === '' && target.textEditable && op.value.length <= 1000 && !/[<>\x00-\x08\x0b\x0c\x0e-\x1f]/.test(op.value))
        target.el.textContent = op.value;
      else if (op.type === 'style' && styles.has(op.property) && !/[;{}<>]|url\s*\(|var\s*\(|!important/i.test(op.value))
        UIGAiElement.applyStyle(target.el, op.property, op.value);
      else if (op.type === 'move' && op.property === '' && section.complete && target.parent
          && op.target !== op.value && section.map.get(op.value)?.parent === target.parent)
        section.map.get(op.value).el.before(target.el);
      else throw Error('Operasi section tidak diizinkan.');
    }
    if (patch.operations.some(op => op.type === 'move'))
      for (const [id, target] of section.map) target.el.setAttribute('data-uig-editor-id', id);
  }
  // Menerapkan perubahan yang sudah divalidasi.
  function apply(html, path, tag, id, namespace, singleIndex, patch) {
    const body = UIGAiElement.parse(html), section = targets(body, path, id, namespace, singleIndex);
    if (section.root.tagName.toLowerCase() !== tag) throw Error('Section telah berubah.');
    const [start, end] = UIGAiElement.sourceRange(html, path, section.root);
    applyOperations(section, patch);
    return html.slice(0, start) + section.root.outerHTML + html.slice(end);
  }
  // Menyiapkan pratinjau perubahan desain.
  function preview(html, path, id, namespace, singleIndex, patch, liveRoot) {
    const section = targets(UIGAiElement.parse(html), path, id, namespace, singleIndex);
    const live = new Map([...(liveRoot?.querySelectorAll('[data-uig-editor-id]') || [])]
      .map(el => [el.getAttribute('data-uig-editor-id'), el]));
    if (liveRoot) live.set(liveRoot.getAttribute('data-uig-editor-id'), liveRoot);
    // Copy only presentation values into an inert preview. Discard source attributes below.
    for (const [key, target] of section.map) {
      const el = live.get(key);
      if (!el) continue;
      const computed = el.ownerDocument.defaultView.getComputedStyle(el);
      for (const property of ['color', 'background-color', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'gap', 'padding', 'border-radius', 'text-align', 'grid-template-columns']) {
        const value = computed.getPropertyValue(property);
        if (value && value.length < 180 && !/[;{}<>]|url\s*\(|var\s*\(/i.test(value)) target.el.style.setProperty(property, value);
      }
    }
    applyOperations(section, patch);
    for (const el of [section.root, ...section.root.querySelectorAll('*')]) {
      if (!tags.has(el.tagName.toLowerCase())) { el.remove(); continue; }
      for (const attr of [...el.attributes]) {
        if (attr.name === 'style') continue;
        if (attr.name === 'src' && el.tagName === 'IMG' && /^data:image\/(png|jpeg|webp);base64,/i.test(attr.value)) continue;
        if (attr.name === 'alt' && el.tagName === 'IMG') continue;
        el.removeAttribute(attr.name);
      }
    }
    return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:"><body style="margin:12px;overflow-wrap:anywhere">' + section.root.outerHTML;
  }
  global.UIGAiSection = { targets, apply, preview };
})(window);
