// Memeriksa kontras warna pada mockup.
/* Contextual checks for rendered AI previews. No styles are changed by inspection. */
(function (root, factory) {
  const api = factory(typeof module === 'object' && module.exports ? require('./palette-system.js') : root.PaletteSystem);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MockupContrast = api;
})(globalThis, function (palette) {
  function rgba(value) {
    const srgb = /^color\(srgb\s+([^)]+)\)$/i.exec(value || '');
    if (srgb) {
      const parts = srgb[1].trim().split(/[\s/]+/).map(Number);
      if (parts.length < 3 || parts.some(n => !Number.isFinite(n))) return null;
      return [...parts.slice(0, 3).map(n => n * 255), parts[3] ?? 1];
    }
    const match = /^rgba?\(([^)]+)\)$/i.exec(value || '');
    if (!match) return null;
    const parts = match[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.some(n => !Number.isFinite(n))) return null;
    return [...parts.slice(0, 3), parts[3] ?? 1];
  }
  function hex(rgb) {
    return '#' + rgb.slice(0, 3).map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
  }
  function over(fg, bg) {
    return fg.slice(0, 3).map((n, i) => n * fg[3] + bg[i] * (1 - fg[3]));
  }
  function background(el, view) {
    const layers = [];
    for (let node = el; node; node = node.parentElement) {
      const css = view.getComputedStyle(node);
      if (Number(css.opacity) !== 1 || css.filter !== 'none' || css.mixBlendMode !== 'normal') return null;
      const color = rgba(css.backgroundColor);
      if (!color || css.backgroundImage !== 'none') return null;
      layers.push(color);
      if (color[3] === 1) break;
    }
    if (!layers.length || layers.at(-1)[3] !== 1) return null;
    let result = layers.pop().slice(0, 3);
    while (layers.length) result = over(layers.pop(), result);
    // An ancestor can affect even an opaque child.
    for (let node = el.parentElement; node; node = node.parentElement) {
      const css = view.getComputedStyle(node);
      if (Number(css.opacity) !== 1 || css.filter !== 'none' || css.mixBlendMode !== 'normal') return null;
    }
    return hex(result);
  }
  function inspect(doc) {
    const view = doc.defaultView;
    const results = [];
    let unknown = 0;
    for (const el of doc.body.querySelectorAll('*')) {
      if (!Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      const css = view.getComputedStyle(el);
      if (css.visibility === 'hidden' || css.display === 'none' || !el.getClientRects().length) continue;
      const fg = rgba(css.color), bg = background(el, view);
      if (!fg || fg[3] !== 1 || !bg) { unknown++; continue; }
      const large = parseFloat(css.fontSize) >= 24 || (parseFloat(css.fontSize) >= 18.66 && Number(css.fontWeight) >= 700);
      const minimum = large ? 3 : 4.5;
      const color = hex(fg), ratio = palette.contrast(color, bg);
      results.push({ el, color, bg, ratio, minimum, pass: ratio >= minimum,
        suggestion: ratio < minimum ? palette.suggestForeground(color, bg, minimum) : null });
    }
    const indicators = [];
    for (const el of doc.body.querySelectorAll('button, a[href], input, select, textarea, [role="button"]')) {
      const css = view.getComputedStyle(el);
      if (!el.getClientRects().length || css.visibility === 'hidden' || !el.parentElement) continue;
      const outside = background(el.parentElement, view);
      const border = rgba(css.borderTopColor);
      if (!outside || !border || border[3] !== 1 || css.borderTopStyle === 'none' || parseFloat(css.borderTopWidth) === 0) continue;
      indicators.push({ el, ratio: palette.contrast(hex(border), outside) });
    }
    return { results, unknown, indicators };
  }
  return { rgba, hex, over, background, inspect };
});
