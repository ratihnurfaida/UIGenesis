// Menguji ringkasan katalog palet.
// Regenerate the catalog comparison without accessing application data.
const fs = require('node:fs');
const vm = require('node:vm');
const palette = require('../../public/assets/js/palette-system.js');
const dashboard = fs.readFileSync('public/assets/js/dashboard.js', 'utf8');
const mockups = fs.readFileSync('public/assets/js/mockups.js', 'utf8');
const source = mockups.slice(mockups.indexOf('const PRESETS ='), mockups.indexOf('const COLOR_ROLES'))
  + dashboard.slice(dashboard.indexOf('  const stylePalettes ='), dashboard.indexOf('  const paletteOverrideKey'))
  + ';({stylePalettes,legacyPaletteForStyle,paletteForStyle})';
const catalog = vm.runInNewContext(source);
const names = {modern:'Modern', playful:'Ceria & ekspresif', elegant:'Elegan', natural:'Natural', minimal:'Minimalis'};
const format = p => p ? p.name+' · '+palette.roles.map(r=>p.colors[r].toUpperCase()).join(' / ') : '—';
const lines = ['# Katalog palet sebelum dan sesudah', '',
  'Urutan HEX adalah Primary / Secondary / Accent / Background / Text. Baris baru belum tersedia sebelumnya.', '',
  '| Gaya | Sebelum | Sesudah |', '| --- | --- | --- |'];
for (const [style, indexes] of Object.entries(catalog.stylePalettes)) {
  indexes.forEach((index, position) => {
    const old = position < 3 ? catalog.legacyPaletteForStyle(style, index) : null;
    lines.push('| '+names[style]+' | '+format(old)+' | '+format(catalog.paletteForStyle(style, index))+' |');
  });
}
fs.writeFileSync('docs/design-creation-refinement/palette-system-refinement/catalog.md', lines.join('\n')+'\n');
