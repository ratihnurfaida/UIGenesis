// Menguji pemilihan dan penerapan warna.
// Run existing UI fixtures with their outputs confined to the integration report.
const fs = require('node:fs');
const path = require('node:path');
const output = process.env.UIG_FINAL_FIXTURE_DIR || 'docs/design-creation-refinement/mockup-color-consistency/integration-verification/fixtures';
const name = process.argv[2];
const paths = {
  palette: ['palette-refinement.cjs', 'docs/design-creation-refinement/palette-system-refinement/screenshots'],
  flow: ['stage-4b.cjs', 'docs/design-creation-refinement/stage-4b/screenshots'],
  image: ['template-image-regression.cjs', 'docs/design-creation-refinement/template-image-regression/screenshots'],
  background: ['template-background-fix.cjs', 'docs/design-creation-refinement/template-background-fix/screenshots'],
};
if (!paths[name]) throw Error('Unknown fixture');
const [file, original] = paths[name];
let source = fs.readFileSync(path.join(__dirname, file), 'utf8');
if (name === 'background') {
  source = source.replace(original, output + '/background');
} else {
  source = source.replace(original, output + '/' + name);
  if (name === 'image') source = source.replace("path.join(shots,'measurements-before.json')", "path.join(root,'docs/design-creation-refinement/template-image-regression/screenshots/measurements-before.json')");
}
new Function('require', '__dirname', 'process', source)(require, __dirname, process);
