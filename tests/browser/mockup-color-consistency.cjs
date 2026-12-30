// Menguji pemilihan dan penerapan warna.
// Local Chromium fixture. No AI requests or database connections.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'docs/design-creation-refinement/mockup-color-consistency/screenshots');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'uig-color-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const palettes = [
  {primary:'#2855a5', secondary:'#849cce', accent:'#e49b45', background:'#f4f6fa', text:'#192a48'},
  {primary:'#9a91b8', secondary:'#779995', accent:'#d3a47d', background:'#1f2028', text:'#f1eee8'},
  {primary:'#a54e36', secondary:'#cf9174', accent:'#356c68', background:'#f4e5d8', text:'#392721'}
];
const server = http.createServer((req, res) => {
  if (['/palette-system.js', '/mockup-contrast.js'].includes(req.url)) {
    res.setHeader('Content-Type', 'text/javascript');
    return res.end(fs.readFileSync(path.join(root, 'public/assets/js', req.url.slice(1))));
  }
  res.setHeader('Content-Type', 'text/html');
  res.end(`<!doctype html><html><head><script src="/palette-system.js"></script><script src="/mockup-contrast.js"></script><style>
    body{margin:0;padding:28px;background:var(--background);color:var(--text);font:16px system-ui}
    nav,article{padding:20px;border:1px solid color-mix(in srgb,var(--text) 18%,transparent);border-radius:14px}
    article{margin-top:16px;background:color-mix(in srgb,var(--text) 5%,var(--background))}
    button{padding:12px;background:var(--primary);color:white;border:1px solid var(--primary);border-radius:8px}
    .bad{color:#eeeeee;background:#ffffff}.gradient{background:linear-gradient(red,blue)}
  </style></head><body><nav>Navigasi proyek</nav><article><h1>Pratinjau desain</h1><p>Warna pendukung dari palet.</p><button>Mulai</button></article>
  <article class="bad">Contoh teks sulit dibaca</article><article class="gradient">Latar gradasi</article>
  <script>window.setFixture=(p,style,structure)=>{for(const [k,v] of Object.entries(p))document.documentElement.style.setProperty('--'+k,v);document.body.dataset.style=style;document.body.dataset.structure=structure;};</script></body></html>`);
});
async function until(fn) { for(let i=0;i<100;i++){try{const v=await fn();if(v)return v;}catch{}await sleep(100);}throw Error('Timeout'); }
let browser, ws;
(async()=>{
  fs.mkdirSync(out, {recursive:true});
  await new Promise(r=>server.listen(0, '127.0.0.1', r));
  const chrome=process.env.STAGE4B_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  browser=spawn(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-proxy-server', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'], {stdio:'ignore', windowsHide:true});
  const port=await until(()=>fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]);
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r, j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};
  const send=(method, params={})=>new Promise((resolve, reject)=>{pending.set(++id, {resolve, reject});ws.send(JSON.stringify({id, method, params}));});
  const evaluate=async expression=>{const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  await send('Page.enable');
  await send('Page.navigate', {url:'http://127.0.0.1:'+server.address().port});
  await until(()=>evaluate('!!window.MockupContrast && !!window.setFixture'));
  let cases=0;
  for(const width of [1440, 768, 390]) {
    await send('Emulation.setDeviceMetricsOverride', {width, height:800, deviceScaleFactor:1, mobile:false});
    for(const style of ['modern', 'playful', 'elegant', 'natural', 'minimal'])
      for(const structure of ['single_page', 'multi_page'])
        for(const palette of palettes) {
          const result=await evaluate(`(()=>{setFixture(${JSON.stringify(palette)},${JSON.stringify(style)},${JSON.stringify(structure)});const x=MockupContrast.inspect(document);return {bad:x.results.filter(r=>!r.pass).length,unknown:x.unknown,colors:getComputedStyle(document.body).backgroundColor};})()`);
          assert.ok(result.bad >= 1 && result.unknown >= 1);
          cases++;
        }
  }
  await evaluate(`setFixture(${JSON.stringify(palettes[0])},'modern','multi_page')`);
  const shot=async name=>{const r=await send('Page.captureScreenshot', {format:'png'});fs.writeFileSync(path.join(out, name+'.png'), Buffer.from(r.data, 'base64'));};
  await shot('fixture-sebelum');
  const fixed=await evaluate(`(()=>{const x=MockupContrast.inspect(document).results.find(r=>r.el.classList.contains('bad'));x.el.style.color=x.suggestion;return MockupContrast.inspect(document).results.find(r=>r.el===x.el).pass;})()`);
  assert.equal(fixed, true);
  await shot('fixture-sesudah');
  console.log('LULUS '+cases+' kombinasi fixture dan koreksi foreground eksplisit.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{ws?.close();browser?.kill();server.close();});
