// Menguji validasi palet warna.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const palette = require('../../public/assets/js/palette-system.js');

const dashboard = fs.readFileSync('public/assets/js/dashboard.js', 'utf8');
const mockups = fs.readFileSync('public/assets/js/mockups.js', 'utf8');
const presetSource = mockups.slice(mockups.indexOf('const PRESETS ='), mockups.indexOf('const COLOR_ROLES'));
const themeSource = dashboard.slice(dashboard.indexOf('  const stylePalettes ='), dashboard.indexOf('  const paletteOverrideKey'));
const catalog = vm.runInNewContext(presetSource + themeSource + ';({stylePalettes,paletteForStyle})');

test('all five styles have five valid, visually distinct palettes', () => {
  for (const [style, indexes] of Object.entries(catalog.stylePalettes)) {
    const list = indexes.map(index => catalog.paletteForStyle(style, index));
    assert.equal(list.length, 5, style);
    assert.equal(palette.uniquePalettes(list).length, 5, style);
    for (const p of list) {
      assert.ok(palette.validPalette(p), style);
      assert.ok(palette.checks(p.colors).every(c => Number.isFinite(c.ratio)));
    }
  }
});
test('WCAG thresholds use unrounded ratios and suggestions require explicit application', () => {
  assert.equal(palette.contrast('#000000', '#ffffff'), 21);
  assert.ok(palette.contrast('#777777', '#ffffff') < 4.5);
  assert.ok(palette.contrast('#767676', '#ffffff') >= 4.5);
  const original = {primary:'#555555', secondary:'#888888', accent:'#aa0000', background:'#ffffff', text:'#aaaaaa'};
  const copy = {...original};
  const suggestion = palette.suggestForeground(original.text, original.background);
  assert.ok(palette.contrast(suggestion, original.background) >= 4.5);
  assert.deepEqual(original, copy);
  assert.equal(palette.checks(original)[0].pass, false);
  assert.equal(palette.checks({...original, text:suggestion})[0].pass, true);
});
test('invalid and near duplicate responses are rejected', () => {
  const p = {name:'A', colors:{primary:'#123456', secondary:'#567890', accent:'#adbeef', background:'#ffffff', text:'#222222'}};
  assert.equal(palette.uniquePalettes([p, {...p, name:'B'}, {name:'invalid', colors:{}}]).length, 1);
  assert.equal(palette.validPalette({...p, colors:{...p.colors, text:'red'}}), false);
});
test('derived button contrast is measured and suggestions fix failing colors', () => {
  for (const indexes of Object.values(catalog.stylePalettes)) {
    for (const index of indexes) {
      const style = Object.keys(catalog.stylePalettes).find(key => catalog.stylePalettes[key] === indexes);
      const p = catalog.paletteForStyle(style, index);
      for (const role of ['primary', 'secondary', 'accent']) {
        const color = p.colors[role];
        const suggested = palette.suggestButtonColor(color);
        assert.ok(palette.contrast(palette.readableOn(suggested), suggested) >= 4.5);
      }
    }
  }
});
