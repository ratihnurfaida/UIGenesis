// Generate a deterministic multipage export fixture inside the guarded test instance.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dir = process.env.DRAFT_TEST_DIR, run = process.env.DRAFT_SECTION_STORAGE;
if (!dir || !/^section-run-[a-f0-9]{32}$/.test(run || '') || process.env.SECTION_TEST_SIMULATION !== '1') throw Error('Isolated runner required');
const ctx = vm.createContext({ console, URL }); ctx.window = ctx;
const helpers = fs.readFileSync('public/assets/js/app.js', 'utf8');
vm.runInContext(helpers.slice(helpers.indexOf('const Color ='), helpers.indexOf('/* ---------- Storage')), ctx);
vm.runInContext(helpers.slice(helpers.indexOf('function escapeHtml('), helpers.indexOf('function timeAgo(')), ctx);
for (const file of ['public/assets/js/interactive-prototype.js', 'public/assets/js/mockups.js'])
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
const attr = rule => 'data-uig-interaction="' + JSON.stringify(rule).replaceAll('"', '&quot;') + '"';
ctx.fixture = {
  brand: 'Prototype runtime', type: 'kindergarten', font: 'Inter', radius: 'rounded',
  colors: { primary: '#3344aa', secondary: '#aabbcc', accent: '#cc7744', background: '#ffffff', text: '#222222' },
  application: { generationMode: 'ai', site_structure: 'multi_page', pages: ['Home', 'Product'] }, currentPage: 'Home',
  customPages: {
    Home: `<style>.runtime-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.runtime-grid img{width:80px}@media(max-width:600px){.runtime-grid{grid-template-columns:1fr}}</style>
      <main class="runtime-grid"><h1>Home runtime</h1><img alt="Fixture" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='50'%3E%3Crect width='80' height='50' fill='blue'/%3E%3C/svg%3E">
      <button ${attr({ action: 'page', target: 'Product' })}>Product</button>
      <button ${attr({ action: 'scroll', target: 'section-1' })}>Scroll</button>
      <button ${attr({ action: 'modal', target: 'modal-1' })}>Modal</button>
      <dialog data-uig-interaction-id="modal-1"><button data-bs-dismiss="modal">Close</button></dialog>
      <section data-uig-interaction-id="section-1" style="margin-top:1000px">Section target</section></main>`,
    Product: `<h1>Product runtime</h1><button ${attr({ action: 'back' })}>Back</button>`
  }
};
const html = vm.runInContext('buildMockupHtml(fixture)', ctx);
fs.writeFileSync(path.join(dir, run, 'prototype-export.html'), html);
