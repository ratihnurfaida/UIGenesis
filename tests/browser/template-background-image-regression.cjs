// Menguji tampilan dan penggunaan template.
// Run the existing image regression against the background changes, keeping
// this run's artifacts separate from the earlier audit.
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'template-image-regression.cjs'), 'utf8')
  .replace('docs/design-creation-refinement/template-image-regression/screenshots',
    'docs/design-creation-refinement/template-background-fix/image-regression')
  .replace("path.join(shots,'measurements-before.json')",
    "path.join(root,'docs/design-creation-refinement/template-image-regression/screenshots/measurements-before.json')")
  .replaceAll('await client.shot(', 'await Promise.resolve(');
process.env.AUDIT_PHASE = 'after';
new Function('require', '__dirname', source)(require, __dirname);
