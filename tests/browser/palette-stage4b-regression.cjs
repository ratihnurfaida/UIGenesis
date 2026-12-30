// Menguji pemilihan dan penerapan warna.
// Run the existing read-only Stage 4B browser checks without overwriting its evidence.
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'stage-4b.cjs'), 'utf8')
  .replace('docs/design-creation-refinement/stage-4b/screenshots',
    'docs/design-creation-refinement/palette-system-refinement/stage-4b-regression');
new Function('require', '__dirname', 'process', source)(require, __dirname, process);
