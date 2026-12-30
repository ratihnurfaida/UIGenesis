// Memeriksa dan menyarankan kombinasi warna palet.
/* Palette checks and suggestions shared by the picker and editor. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PaletteSystem = api;
})(globalThis, function () {
  const roles = ['primary', 'secondary', 'accent', 'background', 'text'];
  const validHex = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  const rgb = hex => {
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  };
  const hex = channels => '#' + channels.map(n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, amount) => hex(rgb(a).map((n, i) => n * (1 - amount) + rgb(b)[i] * amount));
  function luminance(color) {
    const [r, g, b] = rgb(color).map(n => {
      const s = n / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function readableOn(bg) {
    // Same foreground selection used by Color.on in the existing mockup engine.
    return contrast('#ffffff', bg) >= contrast('#14121c', bg) ? '#ffffff' : '#14121c';
  }
  function suggestForeground(fg, bg, minimum = 4.5) {
    if (contrast(fg, bg) >= minimum) return fg;
    const candidates = ['#000000', '#ffffff'].map(end => {
      if (contrast(end, bg) < minimum) return null;
      for (let step = 1; step <= 100; step++) {
        const candidate = mix(fg, end, step / 100);
        if (contrast(candidate, bg) >= minimum) return { candidate, step };
      }
      return null;
    }).filter(Boolean).sort((a, b) => a.step - b.step);
    return candidates[0]?.candidate || readableOn(bg);
  }
  function checks(colors) {
    const { primary, secondary, accent, background, text } = colors;
    // Matches the existing --muted mix in mockupVars.
    const supporting = mix(text, background, 0.38);
    return [
      { label: 'Teks pada latar', fg: text, bg: background, role: 'text', minimum: 4.5 },
      { label: 'Teks pendukung', fg: supporting, bg: background, minimum: 4.5, derived: true },
      ...[['Tombol utama', primary, 'primary'], ['Tombol sekunder', secondary, 'secondary'], ['Tombol aksen', accent, 'accent']]
        .map(([label, bg, role]) => ({ label, fg: readableOn(bg), bg, role, minimum: 4.5, derived: true }))
    ].map(c => ({ ...c, ratio: contrast(c.fg, c.bg), pass: contrast(c.fg, c.bg) >= c.minimum }));
  }
  function suggestButtonColor(color) {
    for (let step = 0; step <= 100; step++) {
      for (const end of ['#000000', '#ffffff']) {
        const candidate = mix(color, end, step / 100);
        if (contrast(readableOn(candidate), candidate) >= 4.5) return candidate;
      }
    }
    return color;
  }
  function suggestSupportingText(text, background) {
    for (let step = 0; step <= 100; step++) {
      for (const end of ['#000000', '#ffffff']) {
        const candidate = mix(text, end, step / 100);
        if (contrast(mix(candidate, background, 0.38), background) >= 4.5) return candidate;
      }
    }
    return suggestForeground(text, background);
  }
  function validPalette(p) {
    return !!p && typeof p.name === 'string' && p.name.trim().length > 0
      && !!p.colors && roles.every(role => validHex(p.colors[role]));
  }
  function signature(p) { return roles.map(role => p.colors[role].toLowerCase()).join('|'); }
  function distance(a, b) {
    return roles.reduce((total, role) => {
      const x = rgb(a.colors[role]), y = rgb(b.colors[role]);
      return total + Math.sqrt(x.reduce((sum, n, i) => sum + (n - y[i]) ** 2, 0) / 3);
    }, 0) / roles.length;
  }
  function uniquePalettes(list) {
    const seen = [];
    return Array.isArray(list) ? list.filter(p => {
      if (!validPalette(p)) return false;
      if (seen.some(previous => distance(previous, p) < 12)) return false;
      seen.push(p);
      return true;
    }) : [];
  }
  return { roles, validHex, mix, luminance, contrast, readableOn, suggestForeground, suggestSupportingText, suggestButtonColor, checks, validPalette, signature, distance, uniquePalettes };
});
