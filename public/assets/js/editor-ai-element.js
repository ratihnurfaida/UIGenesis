// Mengelola pratinjau perubahan elemen dengan AI.
/* Local helpers for a single, validated AI element proposal. */
(function (global) {
  'use strict';
  const tags = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'strong', 'b', 'em', 'small', 'a', 'button', 'img', 'li', 'label', 'div']);
  const targetTags = new Set([...tags, 'section', 'article', 'header', 'nav', 'footer', 'aside', 'ul', 'ol', 'figure', 'figcaption']);
  const properties = new Set(['color', 'background-color', 'font-family', 'font-size', 'font-weight', 'line-height',
    'letter-spacing', 'width', 'height', 'border-color', 'border-width', 'border-style', 'border-radius']);
  function locate(element, root) {
    if (!element || element === root || !root?.contains(element)) return null;
    const path = [];
    for (let node = element; node !== root; node = node.parentElement) {
      if (!node?.parentElement) return null;
      path.unshift([...node.parentElement.children].indexOf(node));
    }
    return path.length <= 24 ? path : null;
  }
  function atPath(root, path) {
    let node = root;
    for (const index of path || []) {
      if (!Number.isInteger(index) || index < 0 || !node?.children[index]) return null;
      node = node.children[index];
    }
    return node;
  }
  function parse(html) { return new DOMParser().parseFromString('<!doctype html><html><body>' + html + '</body></html>', 'text/html').body; }
  function canEdit(el) { return Boolean(el && tags.has(el.tagName.toLowerCase()) && !el.children.length); }
  function canTarget(el) { return Boolean(el && targetTags.has(el.tagName.toLowerCase())); }
  function matchesIdentity(body, path, id, namespace, singleIndex) {
    let node = body;
    const parts = [];
    for (const index of path || []) {
      node = node?.children[index];
      if (!node) return false;
      parts.push(node.tagName.toLowerCase() + '-' + index);
    }
    const existing = node?.getAttribute('data-uig-editor-id');
    if (existing) return existing === id && [...body.querySelectorAll('[data-uig-editor-id]')]
      .filter(el => el.getAttribute('data-uig-editor-id') === existing).length === 1;
    const prefix = singleIndex === null ? '' : 'main-1_section-' + singleIndex + '_';
    return id === 'uig_' + encodeURIComponent(namespace) + '_' + prefix + parts.join('_');
  }
  function styleContext(el) {
    const computed = el.ownerDocument.defaultView.getComputedStyle(el), result = {};
    const fonts = ['Inter', 'Arial', 'Georgia', 'Verdana', 'Times New Roman', 'monospace', 'sans-serif'];
    for (const property of properties) {
      let value = computed.getPropertyValue(property).trim();
      if (['color', 'background-color', 'border-color'].includes(property)) {
        const rgb = value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
        if (!rgb || (rgb[4] !== undefined && Number(rgb[4]) !== 1)) continue;
        value = '#' + rgb.slice(1, 4).map(n => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join('');
      } else if (property === 'font-family') {
        const first = value.split(',')[0].trim().replace(/^["']|["']$/g, '');
        value = fonts.find(font => font.toLowerCase() === first.toLowerCase()) || '';
      } else if (property === 'font-weight') {
        if (!['400', '500', '600', '700', '800'].includes(value)) continue;
      } else if (property === 'border-style') {
        if (!['none', 'solid', 'dashed', 'dotted'].includes(value)) continue;
      } else if (property === 'line-height') {
        const ratio = Math.round(parseFloat(value) / parseFloat(computed.fontSize) * 100) / 100;
        if (!Number.isFinite(ratio) || ratio < 1 || ratio > 3) continue;
        value = String(ratio);
      } else {
        const match = value.match(/^(\d+(?:\.\d+)?)(px|%)$/);
        if (!match) continue;
        const n = Math.round(Number(match[1]) * 100) / 100, unit = match[2];
        const valid = property === 'font-size' ? unit === 'px' && n >= 8 && n <= 160
          : property === 'letter-spacing' ? unit === 'px' && n <= 12
          : property === 'border-width' ? unit === 'px' && n <= 12
          : property === 'border-radius' ? unit === 'px' && n <= 200
          : n >= 1 && n <= (unit === '%' ? 100 : 2000);
        if (!valid) continue;
        value = n + unit;
      }
      if (value && value.length <= 64) result[property] = value;
    }
    return result;
  }
  // Locate the original source range so serialization cannot rewrite other elements.
  function sourceRange(html, path, expected) {
    const voids = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
    const stack = [{ tag: '', path: [], next: 0 }];
    let position = 0, selectedStart = null;
    const result = (start, finish) => {
      const fragment = parse(html.slice(start, finish));
      if (fragment.children.length !== 1 || fragment.firstElementChild.outerHTML !== expected.outerHTML)
        throw Error('Posisi target dalam sumber tidak dapat dipastikan.');
      return [start, finish];
    };
    while ((position = html.indexOf('<', position)) !== -1) {
      const start = position;
      if (html.startsWith('<!--', start)) {
        const end = html.indexOf('-->', start + 4);
        if (end < 0) break;
        position = end + 3; continue;
      }
      let quote = '', end = start + 1;
      for (; end < html.length; end++) {
        const char = html[end];
        if (quote) { if (char === quote) quote = ''; }
        else if (char === '"' || char === "'") quote = char;
        else if (char === '>') break;
      }
      if (end === html.length) break;
      const token = html.slice(start, end + 1);
      position = end + 1;
      const close = token.match(/^<\/([a-z][\w:-]*)\s*>$/i);
      if (close) {
        if (stack.length < 2 || stack.at(-1).tag !== close[1].toLowerCase()) break;
        if (selectedStart !== null && stack.at(-1).path.length === path.length
            && stack.at(-1).path.every((v, i) => v === path[i])) return result(selectedStart, position);
        stack.pop(); continue;
      }
      const open = token.match(/^<([a-z][\w:-]*)(?:\s|\/?>)/i);
      if (!open) continue;
      const tag = open[1].toLowerCase(), parent = stack.at(-1), here = [...parent.path, parent.next++];
      if (here.length === path.length && here.every((v, i) => v === path[i])) {
        if (tag !== expected.tagName.toLowerCase()) break;
        selectedStart = start;
        if (voids.has(tag)) return result(start, position);
      }
      const foreign = tag === 'svg' || tag === 'math' || stack.some(entry => entry.tag === 'svg' || entry.tag === 'math');
      if (!voids.has(tag) && !(foreign && /\/\s*>$/.test(token))) {
        stack.push({ tag, path: here, next: 0 });
        if (tag === 'script' || tag === 'style' || tag === 'textarea' || tag === 'title') {
          const closing = new RegExp('</' + tag + '\\s*>', 'ig');
          closing.lastIndex = position;
          const match = closing.exec(html);
          if (!match) break;
          position = match.index;
        }
      }
    }
    throw Error('Posisi target dalam sumber tidak dapat dipastikan.');
  }
  function rewriteHeading(node, parts) {
    if (!/^h[1-6]$/.test(node.localName) || !node.children.length || !Array.isArray(parts))
      throw Error('Target judul tidak sesuai.');
    const slots = [];
    function collect(parent, depth) {
      if (depth > 6) throw Error('Struktur judul terlalu dalam.');
      for (const child of parent.childNodes) {
        if (child.nodeType === 3) {
          if (child.data.replace(/^[ \n\r\t\v]+|[ \n\r\t\v]+$/g, '')) slots.push(child);
          continue;
        }
        if (child.nodeType !== 1 || child.namespaceURI !== 'http://www.w3.org/1999/xhtml'
            || !child.matches('br,em,strong,span,b,i,small,u') || child.matches('[hidden],[aria-hidden],[role]'))
          throw Error('Struktur judul tidak didukung.');
        if (child.localName === 'br') continue;
        const before = slots.length;
        collect(child, depth + 1);
        if (slots.length === before) throw Error('Bagian judul kosong.');
      }
    }
    collect(node, 0);
    if (!slots.length || slots.length > 12 || slots.length !== parts.length
        || parts.some(t => typeof t !== 'string' || !t.trim() || /[<>\x00-\x1f]/.test(t))
        || [...parts.join(' ')].length > 1000) throw Error('Bagian judul tidak valid.');
    slots.forEach((slot, i) => {
      const [, left, right] = slot.data.match(/^([ \n\r\t\v]*)[\s\S]*?([ \n\r\t\v]*)$/);
      slot.data = left + parts[i].trim() + right;
    });
  }

  // A rule on a child can override an inherited button or heading color.
  function applyStyle(node, property, value) {
    node.style.setProperty(property, value, property === 'color' ? 'important' : '');
    if (property !== 'color' || !node.matches('button,a,h1,h2,h3,h4,h5,h6,p,span,strong,em,b,i,small,u')) return;
    function applyInlineText(parent) {
      for (const child of parent.children) {
        if (!child.matches('span,strong,em,b,i,small,u') || child.matches('[hidden],[aria-hidden="true"],[role],.icon')) continue;
        child.style.setProperty('color', value, 'important');
        applyInlineText(child);
      }
    }
    applyInlineText(node);
  }

  // Menerapkan perubahan yang sudah divalidasi.
  function apply(html, path, tag, id, patch) {
    const body = parse(html), node = atPath(body, path);
    if (!canTarget(node) || node.tagName.toLowerCase() !== tag || (node.hasAttribute('data-uig-editor-id') && node.getAttribute('data-uig-editor-id') !== id))
      throw Error('Target telah berubah.');
    const [start, end] = sourceRange(html, path, node);
    if (Array.isArray(patch.text)) {
      rewriteHeading(node, patch.text);
    } else if (patch.text !== null) {
      if (!canEdit(node) || tag === 'img' || typeof patch.text !== 'string' || patch.text.length > 1000 || /[<>\x00-\x08\x0b\x0c\x0e-\x1f]/.test(patch.text)) throw Error('Teks tidak valid.');
      node.textContent = patch.text;
    }
    for (const item of patch.styles || []) {
      if (!properties.has(item.property) || typeof item.value !== 'string' || /[;{}<>]|url\s*\(|var\s*\(|!important/i.test(item.value)) throw Error('Gaya tidak valid.');
      applyStyle(node, item.property, item.value);
    }
    node.setAttribute('data-uig-editor-id', id);
    return html.slice(0, start) + node.outerHTML + html.slice(end);
  }
  async function hash(text) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map(n => n.toString(16).padStart(2, '0')).join('');
  }
  global.UIGAiElement = { locate, atPath, parse, canEdit, canTarget, matchesIdentity, styleContext, sourceRange, applyStyle, apply, hash };
})(window);
