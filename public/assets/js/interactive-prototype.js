// Menjalankan interaksi prototype yang diizinkan.
/* Controlled prototype interactions. This function is also included in exports. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.UIGInteractivePrototype = api;
})(typeof window !== 'undefined' ? window : null, function () {
  function attach(doc, options = {}) {
    const win = doc.defaultView;
    if (!win || doc.__uigInteractiveAttached) return;
    doc.__uigInteractiveAttached = true;
    const pages = options.pages || [];
    const files = options.files || {};
    const page = options.page || '';
    const findId = id => id ? doc.getElementById(id.replace(/^#/, '')) : null;
    const visible = (el, show) => {
      if (!el) return;
      if (show) { el.hidden = false; el.style.removeProperty('display'); }
      else { el.hidden = true; el.style.display = 'none'; }
    };
    const controlled = el => findId(el.getAttribute('aria-controls') || el.getAttribute('data-target') || el.getAttribute('data-bs-target'));
    const route = el => {
      const explicit = el.getAttribute('data-proto-goto') || el.getAttribute('data-prototype-page');
      if (explicit) return pages.includes(explicit) ? explicit : null;
      const href = el.getAttribute('href');
      if (href && href !== '#') try {
        const base = options.base || doc.baseURI;
        const dest = new URL(href, base);
        const norm = url => url.pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '') + url.search + url.hash;
        const matches = pages.filter(name => files[name] && norm(new URL(files[name], base)) === norm(dest) && new URL(files[name], base).origin === dest.origin);
        if (matches.length === 1) return matches[0];
      } catch { return null; }
      if (href?.startsWith('#') && href.length > 1 && findId(href.slice(1))) return null;
      if (el.matches('nav a,header a,.mk-links a')) {
        const label = el.textContent.trim().toLocaleLowerCase();
        const matches = pages.filter(name => name.toLocaleLowerCase() === label);
        if (matches.length === 1) return matches[0];
      }
      return null;
    };
    function click(event) {
      const configured = event.target.closest('[data-uig-interaction]');
      if (configured) {
        let rule;
        try { rule = JSON.parse(configured.getAttribute('data-uig-interaction')); } catch { return; }
        if (!rule || !['none', 'page', 'scroll', 'modal', 'back'].includes(rule.action)) return;
        event.preventDefault(); event.stopImmediatePropagation();
        if (rule.action === 'page' && pages.includes(rule.target)) options.navigate?.(rule.target);
        if (rule.action === 'back') options.back?.();
        if (rule.action === 'scroll' || rule.action === 'modal') {
          const matches = [...doc.querySelectorAll('[data-uig-interaction-id]')].filter(el => el.getAttribute('data-uig-interaction-id') === rule.target);
          if (matches.length !== 1) return;
          const target = matches[0];
          if (rule.action === 'scroll') target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          else if (target.tagName === 'DIALOG' && typeof target.showModal === 'function') { if (!target.open) target.showModal(); }
          else if (target.matches('[role="dialog"],.modal')) { target.hidden = false; target.style.display = 'block'; target.classList.add('show'); }
        }
        return;
      }
      const el = event.target.closest('a,area,button,[role="tab"],[data-proto-goto],[data-prototype-page],[data-proto-action],[data-bs-toggle],[data-bs-dismiss],summary');
      if (!el) return;
      if (el.getAttribute('data-bs-dismiss') === 'modal') {
        event.preventDefault();
        const modal = el.closest('dialog,[role="dialog"],.modal');
        if (modal?.tagName === 'DIALOG') modal.close();
        else if (modal) { modal.hidden = true; modal.style.display = 'none'; modal.classList.remove('show'); }
        return;
      }
      const target = route(el);
      if (target) { event.preventDefault(); event.stopImmediatePropagation(); options.navigate?.(target); return; }
      const action = el.getAttribute('data-proto-action');
      if (action) {
        event.preventDefault(); event.stopImmediatePropagation();
        if (action === 'add-cart' || action === 'complete-order') options.action?.(action);
        return;
      }
      const toggle = el.getAttribute('data-bs-toggle') || el.getAttribute('data-toggle');
      const panel = controlled(el);
      const slide = el.getAttribute('data-bs-slide') || el.getAttribute('data-carousel-direction');
      const carousel = panel || el.closest('[data-carousel],.carousel');
      if (slide && carousel) {
        const items = [...carousel.querySelectorAll('[data-slide],.carousel-item')];
        if (items.length) {
          event.preventDefault();
          const index = items.findIndex(item => item.classList.contains('active') || !item.hidden && item.hasAttribute('data-current'));
          const next = (Math.max(0, index) + (slide === 'prev' ? items.length - 1 : 1)) % items.length;
          items.forEach((item, i) => { item.classList.toggle('active', i === next); visible(item, i === next); });
          return;
        }
      }
      if (el.getAttribute('role') === 'tab' && panel) {
        event.preventDefault();
        const list = el.closest('[role="tablist"]') || el.parentElement;
        list.querySelectorAll('[role="tab"]').forEach(tab => {
          const active = tab === el; tab.setAttribute('aria-selected', String(active)); visible(controlled(tab), active);
        });
        return;
      }
      if (panel && (toggle || el.hasAttribute('aria-expanded'))) {
        event.preventDefault();
        if (toggle === 'modal' && typeof panel.showModal === 'function') {
          if (!panel.open) panel.showModal(); else panel.close();
        } else {
          const open = el.getAttribute('aria-expanded') !== 'true';
          el.setAttribute('aria-expanded', String(open)); visible(panel, open);
        }
        return;
      }
      if (el.matches('a[href^="#"]')) {
        const id = el.getAttribute('href').slice(1);
        event.preventDefault();
        if (id) {
          let decoded = id; try { decoded = decodeURIComponent(id); } catch { /* Keep literal ID. */ }
          findId(decoded)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else if (el.matches('a,area') && options.prototype) {
        // Unresolved and external links must never leave the prototype.
        event.preventDefault();
      }
    }
    const submit = event => {
      event.preventDefault(); event.stopImmediatePropagation(); options.action?.('form');
    };
    const keydown = event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      const tab = event.target.closest('[role="tab"]');
      if (!tab) return;
      const tabs = [...(tab.closest('[role="tablist"]') || tab.parentElement).querySelectorAll('[role="tab"]')];
      const next = tabs[(tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      if (next) { event.preventDefault(); next.focus(); next.click(); }
    };
    doc.addEventListener('click', click, true);
    doc.addEventListener('submit', submit, true);
    doc.addEventListener('keydown', keydown);
    doc.__uigInteractiveDetach = () => {
      doc.removeEventListener('click', click, true);
      doc.removeEventListener('submit', submit, true);
      doc.removeEventListener('keydown', keydown);
      delete doc.__uigInteractiveAttached;
      delete doc.__uigInteractiveDetach;
    };
  }

  function sanitize(html, base) {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    parsed.querySelectorAll('script,iframe,frame,frameset,object,embed,base,meta[http-equiv],link:not([rel="stylesheet"])').forEach(el => el.remove());
    const origin = location.origin;
    parsed.querySelectorAll('*').forEach(el => {
      [...el.attributes].forEach(attr => {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || ['srcdoc', 'contenteditable', 'draggable', 'formaction', 'action', 'autofocus', 'srcset'].includes(name)) el.removeAttribute(attr.name);
        else if (['href', 'src', 'poster', 'xlink:href'].includes(name)) {
          const value = attr.value.trim();
          if (value.startsWith('#')) return;
          try {
            const url = new URL(value, base);
            const resource = name === 'src' || name === 'poster' || el.tagName === 'LINK';
            if (!['http:', 'https:', 'data:', 'blob:'].includes(url.protocol) || (url.protocol === 'data:' && !/^data:image\//i.test(value))
              || (resource && url.origin === origin && !/^\/(assets|storage|uploads|generated-ai)\//.test(url.pathname))) el.removeAttribute(attr.name);
            else el.setAttribute(attr.name, url.href);
          } catch { el.removeAttribute(attr.name); }
        }
      });
    });
    const policy = parsed.createElement('meta');
    policy.httpEquiv = 'Content-Security-Policy';
    const remote = new Set();
    for (const match of html.matchAll(/https:\/\/[^\s"'<>\\)]+/gi)) {
      try { const url = new URL(match[0]); if (url.origin !== origin) remote.add(url.origin); } catch { /* Ignore invalid URLs. */ }
      if (remote.size >= 50) break;
    }
    const sources = [...remote, ...['assets', 'storage', 'uploads', 'generated-ai'].map(path => origin + '/' + path + '/')].join(' ');
    policy.content = `default-src 'none'; script-src 'none'; style-src 'unsafe-inline' ${sources}; img-src ${sources} data: blob:; font-src ${sources} data:; form-action 'none'; base-uri 'none'; frame-src 'none'`;
    parsed.head.prepend(policy);
    return '<!doctype html>' + parsed.documentElement.outerHTML;
  }
  function open({ pages, initialPage, device, render, files, labels: optionsLabels = {}, singlePage = false, onClose }) {
    const dialog = document.createElement('dialog');
    dialog.className = 'uig-prototype-dialog';
    dialog.setAttribute('aria-label', 'Coba prototype');
    dialog.innerHTML = `<header class="uig-prototype-toolbar"><div><strong>Prototype</strong><span>Mode interaksi</span></div>
      <button type="button" data-proto-back>← Sebelumnya</button><label>Halaman <select data-proto-page-select></select></label><span data-proto-current role="status"></span>
      <div class="uig-prototype-devices" role="group" aria-label="Ukuran perangkat">
      <button type="button" data-size="desktop">Desktop</button><button type="button" data-size="tablet">Tablet</button><button type="button" data-size="mobile">Mobile</button></div>
      <button type="button" data-proto-close>Kembali ke editor</button></header>
      <div class="uig-prototype-canvas"><iframe title="Prototype interaktif" sandbox="allow-same-origin"></iframe></div>`;
    document.body.appendChild(dialog);
    const frame = dialog.querySelector('iframe');
    const back = dialog.querySelector('[data-proto-back]');
    let current = pages.includes(initialPage) ? initialPage : pages[0], stack = [], size = device || 'desktop', sequence = 0, closed = false;
    const pageSelect = dialog.querySelector('[data-proto-page-select]');
    const label = page => optionsLabels?.[page] || page;
    pages.forEach(page => { const option = document.createElement('option'); option.value = page; option.textContent = label(page); pageSelect.appendChild(option); });
    pageSelect.parentElement.hidden = pages.length < 2;
    const resize = next => {
      size = next; dialog.dataset.device = size;
      dialog.querySelectorAll('[data-size]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.size === size)));
    };
    // Mengambil data yang dipilih pengguna.
    async function show(page, remember) {
      if (!pages.includes(page)) return;
      const ticket = ++sequence;
      if (remember && page !== current) stack.push(current);
      current = page; back.disabled = !stack.length;
      pageSelect.value = page;
      dialog.querySelector('[data-proto-current]').textContent = page;
      try {
        const snapshot = await render(page);
        if (closed || ticket !== sequence) return;
        frame.onload = () => {
          if (closed || ticket !== sequence) return;
          const doc = frame.contentDocument;
          if (singlePage && doc) [...doc.querySelectorAll('[data-generated-page]')].find(el => el.dataset.generatedPage === page)?.scrollIntoView();
          if (doc) attach(doc, { pages, files, page, base: snapshot.base, prototype: true,
            navigate: target => { if (target !== current) show(target, true); },
            back: () => { if (stack.length) show(stack.pop(), false); },
            action: action => {
              if (action === 'add-cart') {
                const cart = pages.find(name => /^(cart|keranjang)$/i.test(name));
                if (cart) { show(cart, true); return; }
              }
              dialog.querySelector('[data-proto-current]').textContent = page + ' · Simulasi berhasil';
            } });
        };
        frame.srcdoc = sanitize(snapshot.html, snapshot.base || location.href);
      } catch {
        if (!closed && ticket === sequence) dialog.querySelector('[data-proto-current]').textContent = page + ' · Pratinjau tidak tersedia';
      }
    }
    dialog.querySelectorAll('[data-size]').forEach(button => button.addEventListener('click', () => resize(button.dataset.size)));
    pageSelect.addEventListener('change', () => { if (pageSelect.value !== current) show(pageSelect.value, true); });
    back.addEventListener('click', () => { if (stack.length) show(stack.pop(), false); });
    dialog.querySelector('[data-proto-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { closed = true; sequence++; dialog.remove(); onClose?.(); }, { once: true });
    resize(size); dialog.showModal(); show(current, false);
  }
  return { attach, sanitize, open };
});
