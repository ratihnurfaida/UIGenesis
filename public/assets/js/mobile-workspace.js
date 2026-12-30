// Mengatur panel workspace pada layar kecil.
/* Mobile controls for the existing editor. No design data is stored here. */
(() => {
  const flow = document.querySelector('#generatorFlow');
  const section = document.querySelector('#mockupSection');
  const screen = section?.querySelector('.device-screen');
  if (!flow || !section || !screen) return;
  const mobile = matchMedia('(max-width: 820px)');
  const tools = [...section.querySelectorAll('[data-mobile-tool]')];
  const backdrop = document.createElement('button');
  backdrop.type = 'button';
  backdrop.className = 'workspace-sheet-backdrop';
  backdrop.setAttribute('aria-label', 'Tutup panel');
  backdrop.hidden = true;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'workspace-sheet-close';
  close.setAttribute('aria-label', 'Tutup panel');
  close.textContent = '×';
  close.hidden = true;
  section.append(backdrop, close);
  let active = null;
  const classes = { pages: 'workspace-pages-open', panel: 'workspace-panel-open' };
  const toggles = { pages: '#workspacePagesToggle', panel: '#workspacePanelToggle' };
  const panel = () => active === 'pages' ? section.querySelector('#prototypePages')
    : section.querySelector('.canvas-inspector:not([hidden]), .workspace-ai-panel:not([hidden])');
  function sync() {
    if (!mobile.matches || !flow.classList.contains('stage-edit')) active = null;
    const visible = Boolean(active && flow.classList.contains(classes[active]));
    if (!visible) active = null;
    backdrop.hidden = close.hidden = !visible;
    tools.forEach(button => {
      if (button.dataset.mobileTool in classes) {
        button.setAttribute('aria-expanded', String(visible && active === button.dataset.mobileTool));
      }
    });
  }
  function dismiss() {
    const previous = active;
    if (previous) {
      flow.classList.remove(classes[previous]);
      document.querySelector(toggles[previous])?.setAttribute('aria-expanded', 'false');
    }
    active = null;
    sync();
    tools.find(button => button.dataset.mobileTool === previous)?.focus();
  }
  tools.forEach(button => button.addEventListener('click', () => {
    if (!mobile.matches) return;
    const key = button.dataset.mobileTool;
    if (key === 'prototype') {
      dismiss();
      document.querySelector('#previewPlay')?.click();
      return;
    }
    const wasOpen = active === key;
    dismiss();
    if (wasOpen) return;
    Object.keys(classes).forEach(name => {
      flow.classList.remove(classes[name]);
      document.querySelector(toggles[name])?.setAttribute('aria-expanded', 'false');
    });
    active = key;
    flow.classList.add(classes[key]);
    document.querySelector(toggles[key])?.setAttribute('aria-expanded', 'true');
    sync();
    close.focus();
  }));
  close.addEventListener('click', dismiss);
  backdrop.addEventListener('click', dismiss);
  document.addEventListener('keydown', event => {
    if (!active || !mobile.matches) return;
    if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
    if (event.key !== 'Tab') return;
    const focusable = [close, ...((panel()?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')) || [])]
      .filter(el => el.getClientRects().length && !el.hidden);
    if (!focusable.length) return;
    if (event.shiftKey && (document.activeElement === focusable[0] || !focusable.includes(document.activeElement))) {
      event.preventDefault(); focusable.at(-1).focus();
    } else if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
      event.preventDefault(); focusable[0].focus();
    }
  });
  new MutationObserver(sync).observe(flow, { attributes: true, attributeFilter: ['class'] });
  mobile.addEventListener('change', () => {
    if (active) dismiss();
    Object.keys(classes).forEach(key => {
      flow.classList.remove(classes[key]);
      document.querySelector(toggles[key])?.setAttribute('aria-expanded', 'false');
    });
    sync();
  });

  // Only two-finger gestures on the canvas change editor zoom. Single touches
  // retain native scrolling, and browser zoom remains available outside it.
  function attachPinch(target) {
    if (!target || target.__uigPinchAttached) return;
    target.__uigPinchAttached = true;
    let start = null;
    const distance = touches => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    const value = () => document.querySelector('#workspaceZoomValue');
    target.addEventListener('touchstart', event => {
      if (!mobile.matches || !flow.classList.contains('stage-edit') || event.touches.length !== 2) return;
      if (event.target.closest?.('[data-uig-editor-ui]')) return;
      const input = value();
      if (!input) return;
      start = { distance: distance(event.touches), zoom: Number(input.value) };
      if (event.cancelable) event.preventDefault();
    }, { passive: false, capture: true });
    target.addEventListener('touchmove', event => {
      if (!start || event.touches.length !== 2) return;
      if (event.cancelable) event.preventDefault();
      if (!start.distance) return;
      const input = value();
      const next = Math.round(Math.min(200, Math.max(10, start.zoom * distance(event.touches) / start.distance)));
      if (input && Number(input.value) !== next) {
        input.value = String(next);
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, { passive: false, capture: true });
    const end = () => { start = null; };
    target.addEventListener('touchend', end, true);
    target.addEventListener('touchcancel', end, true);
  }
  attachPinch(screen);
  const attachFrames = () => screen.querySelectorAll('iframe').forEach(frame => {
    const bind = () => { try { attachPinch(frame.contentDocument); } catch (_) { /* isolated frame */ } };
    if (!frame.__uigPinchBound) {
      frame.__uigPinchBound = true;
      frame.addEventListener('load', bind);
    }
    bind();
  });
  new MutationObserver(attachFrames).observe(screen, { childList: true, subtree: true });
  attachFrames();
})();
