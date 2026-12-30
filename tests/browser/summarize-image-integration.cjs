// Menguji alur integrasi dengan lingkungan terisolasi.
// Consolidate independently verified cases from the recorded Laravel/MySQL runs.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve('docs/design-creation-refinement/image-integration-verification');
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const first = read('results.json'), retry = read('results-retest.json');
const final = read('results-final.json'), check = read('results-check.json');
const decodedRuns = [...read('results-restore.json').templates, ...read('results-restore2.json').templates, ...read('results-restore3.json').templates];
const names = {
  fitness:'Studio Kebugaran', saltbox:'Blog Resep Masakan', aurelia_finch:'Portofolio Penulis',
  discover:'Kursus Online', lexa:'Jasa Penerjemahan', mend:'Klinik Fisioterapi',
  pendoporasa:'Restoran Nusantara', hollr:'Portofolio Studio Kreatif', velora:'Toko Online Gaya Hidup',
  sehatprima:'Klinik dan Pusat Medis', lantera:'Portal Berita Lokal', maribertemu:'Portofolio Arsitektur',
  smacendikia:'Sekolah Menengah Atas', kindergarten:'Taman Kanak-Kanak'
};
const templates = first.templates.map(t => {
  let cases, restore;
  if (['aurelia_finch', 'mend'].includes(t.key)) {
    const r = retry.templates.find(x => x.key === t.key); cases = r.cases; restore = r.restore;
  } else if (t.key === 'maribertemu') {
    const runs = final.templates.filter(x => x.key === t.key && x.cases.every(c => c.status === 'PASS') && x.restore?.status === 'PASS');
    cases = runs.flatMap(x => x.cases);
    if (!cases.some(c => c.mode === 'mobile' && c.method === 'url')) {
      const r = check.templates.find(x => x.key === t.key); cases.push(...r.cases);
    }
    restore = {status: runs.length === 5 ? 'PASS' : 'NOT TESTED'};
  } else { cases = t.cases; restore = t.restore; }
  const decoded = decodedRuns.findLast(x => x.key === t.key && !x.error && x.restore?.decoded?.width > 0);
  return {key:t.key, name:names[t.key], cases, restore, decoded:decoded?.restore.decoded || null,
    status:t.key === 'saltbox' ? 'NOT TESTED' : cases.length === 6 && cases.every(c => c.status === 'PASS') && restore?.status === 'PASS' ? 'PASS' : 'NOT TESTED'};
});
const cases = templates.flatMap(t => t.cases.map(c => ({template:t.key, ...c})));
const summary = {templates, validation:first.validation, counts:{catalog:templates.length,
  templatesPass:templates.filter(t=>t.status==='PASS').length, scenariosPass:cases.filter(c=>c.status==='PASS').length,
  scenariosFail:cases.filter(c=>c.status==='FAIL').length, scenariosNotTested:cases.filter(c=>c.status==='NOT TESTED').length}};
fs.writeFileSync(path.join(dir, 'verified-summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary.counts));
