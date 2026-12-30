// Menguji pemilihan dan penerapan warna.
// Run palette interaction checks with evidence stored separately from Stage 4C.
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'palette-refinement.cjs'), 'utf8')
  .replace('docs/design-creation-refinement/palette-system-refinement/screenshots',
    'docs/design-creation-refinement/palette-system-refinement/ui-refinement/screenshots');
new Function('require', '__dirname', 'process', source)(require, __dirname, process);
