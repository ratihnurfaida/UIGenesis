// Mengelola penghapusan dan pemulihan elemen editor.
/* Deletion rules for the manual template canvas. Never remove stored assets. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.UIGEditorDeletion = api;
})(globalThis, function () {
  const cards = 'article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*="product-card"],[class*="post-card"]';
  const sections = 'section,main > header,main > footer';
  const balanceAttr = 'data-uig-balanced-cards';
  const manualAttr = 'data-uig-manual-card-layout';
  const balanceViews = new WeakMap();

  // Restrict balancing to a single, uniform row-major card group. Explicit
  // placement, unequal tracks and user-positioned cards keep their layout.
  function cardGroup(parent, expected = null) {
    if (!parent || parent.hasAttribute(manualAttr)) return null;
    const children = [...parent.children].filter(el => !el.matches('script,style,[data-uig-editor-ui]'));
    if (!children.length || (expected && !children.includes(expected)) || children.some(el => !el.matches(cards))) return null;
    const first = children[0];
    if (children.some(el => el.tagName !== first.tagName || el.className !== first.className
      || el.style.translate || el.style.order || el.style.gridColumn || el.style.gridRow)) return null;
    const view = parent.ownerDocument.defaultView, style = view.getComputedStyle(parent);
    if (style.direction !== 'ltr') return null;
    const styles = children.map(el => view.getComputedStyle(el));
    if (styles.some(s => !['static', 'relative'].includes(s.position) || s.left !== 'auto' || s.right !== 'auto'
      || s.translate !== 'none' || s.order !== '0' || s.gridColumnStart !== 'auto' || s.gridColumnEnd !== 'auto'
      || s.gridRowStart !== 'auto' || s.gridRowEnd !== 'auto'
      || parseFloat(s.marginLeft) || parseFloat(s.marginRight))) return null;
    if (style.display === 'grid' || style.display === 'inline-grid') {
      const tracks = style.gridTemplateColumns.trim().split(/\s+/);
      if (style.gridAutoFlow !== 'row' || tracks.length < 2 || tracks.some(t => !/^\d+(?:\.\d+)?px$/.test(t))) return null;
      const widths = tracks.map(parseFloat);
      if (widths.some(w => Math.abs(w - widths[0]) > 1)) return null;
      return { children, columns: tracks.length, gap: parseFloat(style.columnGap) || 0, mode: 'grid' };
    }
    if ((style.display === 'flex' || style.display === 'inline-flex') && style.flexDirection === 'row'
      && style.flexWrap === 'wrap' && styles.every(s => s.flexGrow === '0')) {
      const widths = children.map(el => el.getBoundingClientRect().width);
      if (widths.some(w => Math.abs(w - widths[0]) > 1)) return null;
      return { children, mode: 'flex' };
    }
    return null;
  }
  function refreshCardBalance(doc) {
    let sheet = balanceViews.get(doc);
    if (!sheet) {
      sheet = doc.createElement('style');
      sheet.setAttribute('data-uig-editor-ui', 'card-balance');
      doc.head.append(sheet);
      balanceViews.set(doc, sheet);
    }
    // Remove our rules while inspecting the original computed layout.
    sheet.textContent = '';
    const rules = [];
    doc.querySelectorAll('[' + balanceAttr + ']').forEach(group => {
      const info = cardGroup(group);
      if (!info) return;
      const id = group.getAttribute(balanceAttr);
      if (!/^[a-z0-9-]+$/i.test(id)) return;
      const selector = '[' + balanceAttr + '="' + id + '"]';
      if (info.mode === 'flex') {
        rules.push(selector + '{justify-content:center!important}');
        return;
      }
      const remainder = info.children.length % info.columns;
      if (!remainder) return;
      const missing = info.columns - remainder;
      for (const child of info.children.slice(-remainder)) {
        const index = [...group.children].indexOf(child) + 1;
        const offset = 'calc(' + (missing * 50) + '% + ' + (missing * info.gap / 2) + 'px)';
        rules.push(selector + '> :nth-child(' + index + '){position:relative;left:' + offset + '}');
      }
    });
    sheet.textContent = rules.join('\n');
  }
  function attachCardBalance(root) {
    const doc = root.ownerDocument, view = doc.defaultView;
    if (!balanceViews.has(doc)) {
      refreshCardBalance(doc);
      let frame = 0;
      view.addEventListener('resize', () => {
        view.cancelAnimationFrame(frame);
        frame = view.requestAnimationFrame(() => refreshCardBalance(doc));
      });
    } else refreshCardBalance(doc);
  }
  function markManualCardLayout(el) {
    const card = el?.closest(cards), group = card?.parentElement;
    if (!group) return;
    // Preserve the visible offsets when a balanced group becomes user-managed.
    if (group.hasAttribute(balanceAttr)) {
      const view = group.ownerDocument.defaultView;
      if (view.getComputedStyle(group).display.includes('flex')) group.style.justifyContent = 'center';
      for (const child of group.children) {
        if (!child.matches(cards)) continue;
        const left = view.getComputedStyle(child).left;
        if (left !== 'auto' && parseFloat(left)) {
          child.style.position = 'relative';
          child.style.left = left;
        }
      }
    }
    group.setAttribute(manualAttr, '');
    group.removeAttribute(balanceAttr);
    refreshCardBalance(group.ownerDocument);
  }
  function kind(el, root) {
    if (!el || !root || el === root || !root.contains(el) || el.closest('[data-uig-editor-ui],svg,nav,header,footer')
        || el.matches('html,body,main,script,style,link,form,iframe,input,textarea,select')) return null;
    if (el.matches(cards)) return 'card';
    if (el.matches(sections)) return 'section';
    if (el.matches('img,.mk-img')) return 'image';
    if (el.matches('button,a')) return el.querySelector('section,article,main,nav,header,footer,form') ? null : 'button';
    if (el.matches('h1,h2,h3,h4,h5,h6,p,span,strong,b,li') && !el.querySelector('section,article,main,nav,header,footer')) return 'text';
    if (el.matches('div,figure') && el.ownerDocument.defaultView.getComputedStyle(el).backgroundImage.includes('url(')) return 'image';
    return null;
  }
  function remove(el, root) {
    const type = kind(el, root);
    if (!type) return false;
    // Remove an image-only frame when it has no other content. Keep card
    // containers and shared layout slots intact.
    let target = el;
    if (type === 'image') {
      if (el.tagName !== 'IMG' && (el.children.length || el.textContent.trim() || !el.matches('.mk-img,[class*="photo"],[class*="image"],[class*="media"],figure'))) {
        const background = el.ownerDocument.defaultView.getComputedStyle(el).backgroundImage;
        if (background.includes('url(')) {
          // Keep text and controls in a shared background container.
          el.style.backgroundImage = background.replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/, 'none');
          return true;
        }
        if (el.children.length || el.textContent.trim()) return false;
      }
      for (let parent = target.parentElement; parent && parent !== root; parent = target.parentElement) {
        if (parent.tagName === 'PICTURE' && [...parent.children].every(n => n === target || n.tagName === 'SOURCE')) {
          target = parent;
          continue;
        }
        if (!parent.matches('picture,div') || parent.matches(cards) || parent.children.length !== 1
            || [...parent.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
            || !(parent.tagName === 'PICTURE' || /(?:image|photo|visual|media|aspect|img)/i.test(parent.className))) break;
        target = parent;
      }
    }
    const parent = target.parentElement;
    const sheet = parent && balanceViews.get(parent.ownerDocument);
    // Inspect the template's own layout, without our previous offsets.
    const previousRules = sheet?.textContent;
    if (sheet) sheet.textContent = '';
    const balance = type === 'card' && cardGroup(parent, target);
    if (sheet) sheet.textContent = previousRules;
    target.remove();
    if (balance && parent.children.length) {
      if (!parent.hasAttribute(balanceAttr)) {
        const id = globalThis.crypto?.randomUUID?.() || ('cards-' + Date.now() + '-' + Math.random().toString(36).slice(2));
        parent.setAttribute(balanceAttr, id);
      }
      refreshCardBalance(parent.ownerDocument);
    }
    // Empty grid wrappers have no visible content, but can retain padding.
    if (parent && parent !== root && parent.matches('div') && !parent.children.length && !parent.textContent.trim()
        && !parent.matches(cards) && /(?:grid|slot|item|card|col)/i.test(parent.className)) parent.remove();
    return true;
  }
  function canDeletePage(pages, page) {
    return Array.isArray(pages) && pages.length > 1 && pages.includes(page) && pages[0] !== page;
  }
  function targetFor(el, root, type) {
    if (!el || !root?.contains(el)) return null;
    for (let node = el; node && node !== root; node = node.parentElement) {
      const k = kind(node, root);
      if ((type === 'element' && k) || k === type) return node;
      if (type === 'element') return null;
    }
    return null;
  }
  function pageTarget(link, files, base) {
    const explicit = link.getAttribute('data-proto-goto') || link.getAttribute('data-prototype-page');
    if (explicit) return Object.hasOwn(files, explicit) ? explicit : null;
    const href = link.getAttribute('href');
    if (!href || /^(?:mailto:|tel:|javascript:)/i.test(href)) return null;
    if (href === '/' && base.includes('/assets/template-sites/pendoporasa-preview/')) {
      return Object.keys(files).find(name => !new URL(files[name], base).searchParams.has('route')) || null;
    }
    let url;
    try { url = new URL(href, base); } catch { return null; }
    const normalize = u => u.pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '') + u.search + u.hash;
    const matches = Object.entries(files).filter(([, path]) => {
      try {
        const candidate = new URL(path, base);
        // Bundle file paths are relative to the bundle root, supplied by caller.
        if (candidate.origin !== url.origin) return false;
        if (normalize(candidate) === normalize(url)) return true;
        // React routers may use /menu while the preview file stores ?route=/menu
        // or #/menu. Match only explicit routes from this template's catalog.
        const route = candidate.searchParams.get('route') || (candidate.hash.startsWith('#/') ? candidate.hash.slice(1) : null);
        return !!route && (href === route || href === '#' + route);
      } catch { return false; }
    });
    return matches.length === 1 ? matches[0][0] : null;
  }
  function pruneLinks(root, files, base, removed) {
    const changed = [];
    root.querySelectorAll('a[href],[data-proto-goto],[data-prototype-page]').forEach(link => {
      const page = pageTarget(link, files, base);
      if (!page || !removed.includes(page)) return;
      changed.push(page);
      if (link.closest('nav,header,[role=navigation]')) link.remove();
      else {
        // Preserve surrounding copy and do not redirect visitors to another page.
        link.removeAttribute('href'); link.removeAttribute('data-proto-goto');
        link.removeAttribute('data-prototype-page'); link.setAttribute('aria-disabled', 'true');
      }
    });
    return changed;
  }
  return { kind, remove, targetFor, canDeletePage, pageTarget, pruneLinks, attachCardBalance, markManualCardLayout, cardGroup };
});
