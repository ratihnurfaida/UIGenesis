// Mengidentifikasi dan menandai target pengeditan.
/* Target identity and read-only selection for the design preview. */
(function (global) {
  'use strict';
  const ID = 'data-uig-editor-id';
  const SELECTED = 'data-uig-target-selected';
  const EXCLUDED = 'script,style,link,meta,base,iframe,object,embed,svg,svg *,[data-uig-editor-ui]';
  const CANDIDATES = 'section,article,header,nav,footer,main,aside,h1,h2,h3,h4,h5,h6,p,span,strong,b,em,small,ul,ol,li,a,button,img,figure,figcaption,input,textarea,select,label,div,[role],[data-section]';
  const SECTION_NAMES = /(?:^|\s)(?:(?:section|ug|mk)[-_])?(hero|navbar|navigation|nav|product[-_]?grid|products|catalog|katalog|testimonials?|ulasan|footer|pricing|features|fitur)(?:[-_]section)?(?=$|\s)/i;
  const ELEMENT_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'strong', 'b', 'em', 'small', 'a', 'button', 'img', 'li', 'label', 'div',
    'section', 'article', 'header', 'nav', 'footer', 'aside', 'ul', 'ol', 'figure', 'figcaption']);
  function sectionKind(el) {
    if (!el || el.nodeType !== 1 || el.hasAttribute('data-generated-page')) return null;
    const tag = el.tagName.toLowerCase();
    if (!['section', 'article', 'header', 'nav', 'footer', 'div', 'ul', 'ol'].includes(tag)) return null;
    if (el.matches('[data-product-card],.product-card,.product-item,.ug-product-card')) return 'product-card';
    const label = [el.getAttribute('data-section'), el.id, el.className?.baseVal || el.className].filter(Boolean).join(' ');
    const match = label.match(SECTION_NAMES);
    if (tag === 'nav' || el.getAttribute('role') === 'navigation') return 'navbar';
    if (tag === 'footer' || el.getAttribute('role') === 'contentinfo') return 'footer';
    if (match) return match[1].toLowerCase().replace(/[ _]/g, '-');
    if (tag === 'section' || tag === 'article' || tag === 'header' || el.hasAttribute('data-section')) return tag;
    return null;
  }
  function eligible(el, root) {
    if (!el || el === root || !root.contains(el) || el.closest(EXCLUDED) || !el.matches(CANDIDATES)) return false;
    if (['DIV', 'MAIN', 'ASIDE', 'UL', 'OL'].includes(el.tagName)) {
      return Boolean(sectionKind(el) || el.hasAttribute(ID)
        || el.matches('.mk-img,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],[class*="card" i],[class*="image" i],[class*="photo" i],[class*="visual" i],[class*="media" i]'));
    }
    return true;
  }
  function pathIdentity(el, root, namespace) {
    const path = [];
    for (let node = el; node && node !== root; node = node.parentElement) {
      const siblings = [...(node.parentElement?.children || [])].filter(s => !s.matches('[data-uig-editor-ui]'));
      path.unshift(node.tagName.toLowerCase() + '-' + siblings.indexOf(node));
    }
    // A single-page preview wraps each source page in a generated section.
    // IDs must use the same source-relative path as the server.
    const pages = root.hasAttribute('data-generated-page')
      ? [...root.ownerDocument.querySelectorAll('[data-generated-page]')] : [];
    const prefix = pages.length ? ['main-1', 'section-' + pages.indexOf(root)] : [];
    return ['uig', encodeURIComponent(namespace || 'design'), ...prefix, ...path].join('_');
  }
  // Menyiapkan daftar data untuk ditampilkan.
  function index(root) {
    const ids = new Map();
    root.querySelectorAll('[' + ID + ']').forEach(el => {
      const id = el.getAttribute(ID);
      if (id) ids.set(id, (ids.get(id) || []).concat(el));
    });
    return ids;
  }
  function automaticEligible(el, root) {
    return Boolean(el && el !== root && root.contains(el) && ELEMENT_TAGS.has(el.tagName.toLowerCase())
      && !el.closest(EXCLUDED) && !el.hasAttribute('data-generated-page'));
  }
  function identify(el, root, namespace, automatic = false) {
    if (!(automatic ? automaticEligible(el, root) : eligible(el, root))) return null;
    const ids = index(root);
    const current = el.getAttribute(ID);
    if (current) return ids.get(current)?.length === 1 ? current : null;
    const base = pathIdentity(el, root, namespace);
    let id = base, suffix = 0;
    while (ids.has(id)) id = base + '_' + (++suffix);
    el.setAttribute(ID, id);
    return id;
  }
  // Run before manual layout changes so moved nodes retain their identity.
  function prepare(root, namespace) {
    if (!root) return;
    const ids = index(root);
    root.querySelectorAll(CANDIDATES).forEach(el => {
      if (!eligible(el, root) || el.hasAttribute(ID)) return;
      const base = pathIdentity(el, root, namespace);
      let id = base, suffix = 0;
      while (ids.has(id)) id = base + '_' + (++suffix);
      el.setAttribute(ID, id); ids.set(id, [el]);
    });
  }
  function resolve(node, root, mode, namespace) {
    let el = node?.nodeType === 1 ? node : node?.parentElement;
    while (el && el !== root && root.contains(el)) {
      if (eligible(el, root) && (mode !== 'section' || sectionKind(el))) {
        const id = identify(el, root, namespace);
        return id ? { element: el, id, kind: mode === 'section' ? sectionKind(el) : el.tagName.toLowerCase() } : null;
      }
      el = el.parentElement;
    }
    return null;
  }
  function targetName(el) {
    if (!el) return 'Bagian desain';
    if (el.tagName === 'IMG') return 'Gambar';
    const semantic = el.closest('h1,h2,h3,h4,h5,h6,button,a,[role="button"]');
    if (semantic && /^H[1-6]$/.test(semantic.tagName)) return 'Judul';
    if (semantic?.tagName === 'BUTTON' || semantic?.getAttribute('role') === 'button'
        || (semantic?.tagName === 'A' && /(?:^|\s)(?:btn|button)(?:[-_\s]|$)/i.test(semantic.className))) return 'Tombol';
    if (semantic?.tagName === 'A') return 'Tautan';
    if (['P', 'SPAN', 'STRONG', 'B', 'EM', 'SMALL', 'LABEL', 'FIGCAPTION', 'LI'].includes(el.tagName)) return 'Teks';
    return 'Wadah desain';
  }
  function sectionName(kind) {
    return 'Bagian ' + ({ hero: 'Hero', navbar: 'Navigasi', navigation: 'Navigasi', nav: 'Navigasi',
      'product-grid': 'Produk', 'product-card': 'Kartu produk', products: 'Produk', catalog: 'Katalog', katalog: 'Katalog', pricing: 'Harga',
      testimonials: 'Testimoni', testimonial: 'Testimoni', ulasan: 'Ulasan', footer: 'Footer',
      features: 'Fitur', fitur: 'Fitur', section: 'Konten', article: 'Artikel', header: 'Header',
      div: 'Konten', ul: 'Daftar', ol: 'Daftar' }[kind] || 'Konten');
  }
  function resolveAutomatic(node, root, namespace) {
    let el = node?.nodeType === 1 ? node : node?.parentElement;
    let element = null, section = null, headerFallback = null;
    while (el && el !== root && root.contains(el)) {
      if (!element && automaticEligible(el, root)) {
        const id = identify(el, root, namespace, true);
        if (id) element = { element: el, id, kind: targetName(el) };
      }
      const kind = sectionKind(el);
      if (!section && kind && eligible(el, root)) {
        const id = identify(el, root, namespace);
        if (id) {
          const candidate = { element: el, id, kind };
          if (kind === 'header') headerFallback ||= candidate;
          else section = candidate;
        }
      }
      el = el.parentElement;
    }
    return { element, section: section || headerFallback };
  }
  function context(target, root, ids = null) {
    if (!target?.element?.isConnected || !root.contains(target.element)) return null;
    const matches = (ids || index(root)).get(target.id);
    if (matches?.length !== 1 || matches[0] !== target.element) return null;
    const el = target.element;
    return { id: target.id, kind: target.kind, tag: el.tagName.toLowerCase(),
      text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 500),
      childCount: el.children.length };
  }
  function stripMetadata(html) {
    return typeof html === 'string' ? html.replace(/\sdata-uig-(?:editor-id|target-selected|target-kind)=(?:"[^"]*"|'[^']*')/gi, '') : html;
  }
  function createPicker({ host, container, namespace, onActivate, onSelect, onClear, onKeyDown, keepActiveOnEscape = false, automatic = false }) {
    const toggle = host.querySelector('#targetPickerToggle');
    const controls = host.querySelector('#targetPickerControls');
    const mode = host.querySelector('#targetPickerMode');
    const status = host.querySelector('#targetPickerStatus');
    let active = false, root = null, selected = null, choices = null, scope = 'element', unbind = () => {}, frame = null;
    const watchedFrames = new WeakSet();
    function preparePreview() {
      if (!root) return;
      const pages = automatic ? [...root.querySelectorAll('[data-generated-page]')] : [];
      if (pages.length) pages.forEach(page => prepare(page, namespace()));
      else prepare(root, namespace());
    }
    const clear = () => {
      selected?.element?.removeAttribute(SELECTED); selected?.element?.removeAttribute('data-uig-target-kind'); selected = null;
      choices = null; scope = 'element';
      status.textContent = 'Pilih target pada pratinjau.';
      onClear?.();
    };
    function highlight(target, kind) {
      selected?.element?.removeAttribute(SELECTED); selected?.element?.removeAttribute('data-uig-target-kind');
      selected = target;
      if (!selected || !context(selected, root)) { selected = null; return; }
      selected.element.setAttribute(SELECTED, 'true');
      selected.element.setAttribute('data-uig-target-kind', kind);
      const info = context(selected, root);
      status.textContent = automatic ? (kind === 'section' ? sectionName(selected.kind) : selected.kind)
        : `${info.kind} · ${info.text.slice(0, 70) || info.tag}`;
      onSelect?.(selected);
    }
    function setScope(next) {
      if (!automatic || !choices || !['element', 'section'].includes(next) || !choices[next] || next === scope) return;
      scope = next; onClear?.(); highlight(choices[scope], scope);
    }
    function choose(node) {
      clear();
      if (automatic) {
        const pageRoot = node?.closest?.('[data-generated-page]');
        choices = resolveAutomatic(node, pageRoot && root.contains(pageRoot) ? pageRoot : root, namespace());
        if (choices.element) highlight(choices.element, 'element');
        else status.textContent = 'Target tidak valid atau ID duplikat.';
        return;
      }
      const target = resolve(node, root, mode?.value || 'element', namespace());
      if (!target || !context(target, root)) {
        status.textContent = 'Target tidak valid atau ID duplikat.'; return;
      }
      highlight(target, mode?.value || 'element');
    }
    function sync() {
      if (!active) return;
      const nextFrame = container.querySelector('iframe[data-bundled-template],iframe[data-ai-code-page]');
      if (nextFrame && !watchedFrames.has(nextFrame)) {
        watchedFrames.add(nextFrame); nextFrame.addEventListener('load', sync);
      }
      let doc = container.ownerDocument, nextRoot = container;
      if (nextFrame) {
        try { doc = nextFrame.contentDocument; nextRoot = doc?.body; } catch (_) { doc = null; nextRoot = null; }
        if (!doc || !nextRoot || !nextRoot.children.length || doc.URL === 'about:blank') {
          unbind(); unbind = () => {}; clear(); root = null; frame = nextFrame;
          status.textContent = 'Pratinjau target belum tersedia.'; return;
        }
      }
      if (root === nextRoot && frame === nextFrame) {
        if (selected && !root.contains(selected.element)) clear();
        preparePreview(); return;
      }
      unbind(); clear(); root = nextRoot; frame = nextFrame;
      preparePreview();
      if (!doc.getElementById('uig-target-picker-style')) {
        const style = doc.createElement('style'); style.id = 'uig-target-picker-style';
        style.setAttribute('data-uig-editor-ui', 'target-style');
        style.textContent = '[data-uig-target-selected="true"]{outline:2px solid #4f46e5!important;outline-offset:2px!important}[data-uig-target-selected="true"][data-uig-target-kind="section"]{outline:3px dashed #4f46e5!important;outline-offset:-3px!important}';
        doc.head?.appendChild(style);
      }
      const hit = event => {
        if (!active || !root?.contains(event.target) || event.target.closest('[data-uig-editor-ui]')) return;
        event.preventDefault(); event.stopImmediatePropagation();
        if (event.type === 'click') choose(event.target);
      };
      const key = event => {
        if (!active || !root?.contains(event.target)) return;
      if (onKeyDown?.(event)) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          if (keepActiveOnEscape) clear();
          else { reset(); toggle.focus(); }
        }
        else if (event.key !== 'Tab') { event.preventDefault(); event.stopImmediatePropagation(); }
      };
      ['pointerdown', 'click', 'submit'].forEach(type => doc.addEventListener(type, hit, true));
      doc.addEventListener('keydown', key, true);
      unbind = () => {
        ['pointerdown', 'click', 'submit'].forEach(type => doc.removeEventListener(type, hit, true));
        doc.removeEventListener('keydown', key, true);
      };
    }
    function reset() {
      active = false; unbind(); unbind = () => {}; clear(); root = null; frame = null;
      toggle.setAttribute('aria-pressed', 'false'); controls.hidden = true;
    }
    function step(direction) {
      if (!root) return;
      const ids = index(root);
      const nodes = [...root.querySelectorAll('[' + ID + ']')].filter(el => eligible(el, root)
        && (mode?.value !== 'section' || sectionKind(el)) && el.getClientRects().length
        && ids.get(el.getAttribute(ID))?.length === 1);
      if (!nodes.length) { clear(); status.textContent = 'Tidak ada target yang valid.'; return; }
      const position = nodes.indexOf(selected?.element);
      choose(nodes[position < 0 ? (direction > 0 ? 0 : nodes.length - 1) : (position + direction + nodes.length) % nodes.length]);
      selected?.element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    function enable() {
      if (active) return;
      active = true; toggle.setAttribute('aria-pressed', 'true'); controls.hidden = false;
      onActivate?.(); sync();
    }
    toggle.addEventListener('click', () => {
      if (active) { reset(); return; }
      enable();
    });
    mode?.addEventListener('change', clear);
    host.querySelector('#targetPickerPrev')?.addEventListener('click', () => step(-1));
    host.querySelector('#targetPickerNext')?.addEventListener('click', () => step(1));
    new MutationObserver(sync).observe(container, { childList: true, subtree: true });
    return { reset, enable, setScope, getScope: () => automatic ? scope : (mode?.value || 'element'),
      getChoices: () => choices, get active() { return active; }, getTarget: () => selected,
      getContext: () => root && context(selected, root) };
  }
  global.UIGEditorTargets = { ID, SELECTED, sectionKind, sectionName, targetName, eligible, identify, prepare, resolve, resolveAutomatic, context, index, stripMetadata, createPicker };
})(typeof window !== 'undefined' ? window : globalThis);
