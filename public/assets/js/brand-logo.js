// Memasang logo unggahan pada identitas merek desain.
/* Apply an uploaded brand image locally, without asking a provider to redraw it. */
(function (root) {
  function source(value, base) {
    if (typeof value !== 'string') return null;
    if (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) return value;
    if (/^(?:(?:\.\.\/)+uigenesis\/|assets\/uigenesis\/|\/assets\/uigenesis\/)[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp)$/i.test(value)) return value;
    try {
      const url = new URL(value, base);
      if (!/^\/uploads\/uigenesis\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp)$/i.test(url.pathname)) return null;
      // Old projects may contain the previous local host. Use the current host.
      return new URL(url.pathname, base).href;
    } catch (_) { return null; }
  }
  // Menerapkan perubahan yang sudah divalidasi.
  function apply(doc, value, brand, fallback = true) {
    const logo = source(value, /^https?:|^file:/.test(doc.baseURI) ? doc.baseURI : root.location.href);
    if (!logo || !doc.body) return false;
    const label = String(brand || '').trim();
    const normalize = text => String(text || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const initials = label.split(/\s+/).filter(Boolean).map(s => s[0]).join('').slice(0, 4);
    const regions = [...doc.querySelectorAll('header,nav,footer,[role="banner"]')];
    const candidates = [...doc.querySelectorAll('[data-uig-brand-logo],.mk-logo,[class~="logo"],[class~="brand"],[class~="brand-logo"],[class~="site-logo"],[class~="navbar-brand"],[class~="ug-brand"],[data-brand]')];
    for (const region of regions) {
      for (const link of region.querySelectorAll('a,button')) {
        const text = normalize(link.textContent);
        if (label && (text === normalize(label) || text === normalize(initials))) candidates.push(link);
      }
    }
    const targets = [...new Set(candidates)].filter(el => !el.closest('[data-uig-brand-image]') &&
      !candidates.some(other => other !== el && other.contains(el)));
    if (!targets.length && fallback) {
      const host = doc.querySelector('header,nav,[role="banner"]');
      const target = doc.createElement('span');
      target.className = 'uig-brand-identity';
      if (label) target.append(doc.createTextNode(label));
      (host || doc.body).prepend(target);
      targets.push(target);
    }
    for (const target of targets) {
      let image = target.querySelector('[data-uig-brand-image]');
      if (target.matches('img,svg')) {
        image = doc.createElement('img');
        image.className = target.getAttribute('class') || '';
        image.setAttribute('data-uig-brand-image', '');
        target.replaceWith(image);
      }
      if (!image) {
        image = doc.createElement('img');
        image.setAttribute('data-uig-brand-image', '');
        // Replace only the mark within a recognized brand container.
        const mark = target.querySelector('img,svg,i,[aria-hidden="true"]');
        if (mark) mark.replaceWith(image);
        else if (normalize(target.textContent) === normalize(initials) && initials) {
          target.textContent = label;
          target.prepend(image);
        } else {
          const initialMark = [...target.children].find(child => normalize(child.textContent) === normalize(initials) && initials);
          if (initialMark) initialMark.replaceWith(image);
          else target.prepend(image);
        }
      }
      image.src = logo;
      image.alt = label ? label + ' logo' : 'Logo';
      image.style.cssText = 'display:inline-block!important;width:auto!important;height:auto!important;max-width:min(120px,35vw)!important;max-height:40px!important;object-fit:contain!important;background:transparent!important;border:0!important;padding:0!important;vertical-align:middle!important;flex:none!important;';
      target.setAttribute('data-uig-brand-logo', '');
      if (!target.style.display || target.style.display === 'inline') {
        target.style.display = 'inline-flex';
        target.style.alignItems = 'center';
        target.style.gap = '8px';
      }
    }
    return targets.length > 0;
  }
  function html(markup, logo, brand, fallback = true) {
    if (!logo || !markup) return markup;
    const doc = new DOMParser().parseFromString(markup, 'text/html');
    return apply(doc, logo, brand, fallback) ? doc.body.innerHTML : markup;
  }
  root.UIGBrandLogo = { source, apply, html };
})(window);
