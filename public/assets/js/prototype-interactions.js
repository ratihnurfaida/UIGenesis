// Menghubungkan pengaturan interaksi dengan prototype.
/* User-authored prototype actions. The attributes travel with the design. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.UIGPrototypeInteractions = api;
})(typeof window !== 'undefined' ? window : null, function () {
  const RULE = 'data-uig-interaction', ID = 'data-uig-interaction-id';
  const actions = ['none', 'page', 'scroll', 'modal', 'back'];
  function read(el) {
    try {
      const rule = JSON.parse(el?.getAttribute(RULE) || 'null');
      return rule && actions.includes(rule.action)
        && (['none', 'back'].includes(rule.action) || typeof rule.target === 'string' && rule.target.length <= 200) ? rule : null;
    } catch { return null; }
  }
  function write(el, rule) {
    if (!rule) { el.removeAttribute(RULE); return; }
    if (!actions.includes(rule.action) || (!['none', 'back'].includes(rule.action) && (typeof rule.target !== 'string' || !rule.target || rule.target.length > 200))) throw Error('Tujuan tidak valid.');
    el.setAttribute(RULE, JSON.stringify(['none', 'back'].includes(rule.action) ? { action: rule.action } : { action: rule.action, target: rule.target }));
  }
  function ensureId(el) {
    if (!el.hasAttribute(ID)) el.setAttribute(ID, 'uig-' + crypto.randomUUID());
    return el.getAttribute(ID);
  }
  function find(doc, id) {
    if (!id) return null;
    const matches = [...doc.querySelectorAll('[' + ID + ']')].filter(el => el.getAttribute(ID) === id);
    return matches.length === 1 ? matches[0] : null;
  }
  function eligible(el) {
    return Boolean(el && (el.matches('a,button,img,figure,[role="button"],article,[data-card],.mk-card,.mk-prod,.mk-post,.mk-work,.card')
      || /(?:^|[-_\s])card(?:$|[-_\s])/i.test(el.className?.baseVal || el.className || '')));
  }
  function destinations(root, action) {
    if (!root) return [];
    const selector = action === 'modal' ? 'dialog,[role="dialog"],.modal' : 'section,article,header,nav,footer,[data-section]';
    return [...root.querySelectorAll(selector)].slice(0, 80).map((el, i) => ({ element: el,
      label: (el.querySelector('h1,h2,h3,[aria-label]')?.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 48)
        || (action === 'modal' ? 'Dialog ' : 'Bagian ') + (i + 1) }));
  }
  return { RULE, ID, actions, read, write, ensureId, find, eligible, destinations };
});
