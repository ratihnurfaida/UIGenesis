// Menguji pengeditan dan pratinjau desain.
// Bukti visual sintetis untuk warna tombol setelah serialisasi dan pemuatan ulang.
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'docs/final-audit/screenshots');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'uig-final-evidence-'));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let chrome, socket, server;
(async () => {
  const fixture = `<!doctype html><meta charset="utf-8"><style>
  body{margin:40px;background:#f1f5f9;color:#172033;font:16px system-ui}h1{font-size:26px}
  iframe{width:650px;height:250px;border:1px solid #cbd5e1;border-radius:12px;background:white}
  </style><h1 id="label">Sebelum perbaikan</h1><p>Fixture tombol dengan aturan warna teks bawaan.</p>
  <iframe id="frame" sandbox="allow-same-origin"></iframe><script src="/editor-ai-element.js"></script>
  <script>
  window.original='<button class="cta"><span>Pesan sekarang</span></button><p>Konten di luar target</p>';
  window.show = async function(fixed) {
    const id='uig_fixture_button-0';
    let html;
    if(fixed) html=UIGAiElement.apply(original,[0],'button',id,{text:null,styles:[{property:'background-color',value:'#008800'},{property:'color',value:'#ffffff'}]});
    else {const d=UIGAiElement.parse(original), b=d.firstElementChild;b.style.backgroundColor='#008800';b.style.setProperty('color','#ffffff','important');html=d.innerHTML;}
    document.querySelector('#label').textContent=fixed?'Sesudah perbaikan':'Sebelum perbaikan';
    const frame=document.querySelector('#frame');
    await new Promise(resolve=>{frame.onload=resolve;frame.srcdoc='<style>body{padding:24px;font:18px system-ui}.cta{padding:16px 24px;border:0;border-radius:8px;font:inherit}.cta span{color:#222222!important}</style>'+html;});
    const w=frame.contentWindow,d=frame.contentDocument;
    return w.getComputedStyle(d.querySelector('span')).color;
  }; window.show(false);
  </script>`;
  server = http.createServer((req, res) => {
    if (req.url === '/editor-ai-element.js') { res.setHeader('Content-Type', 'text/javascript'); return res.end(fs.readFileSync(path.join(root, 'public/assets/js/editor-ai-element.js'))); }
    if (req.url === '/') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(fixture); }
    res.writeHead(404).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  chrome = spawn(process.env.DRAFT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--remote-debugging-port=0',
      '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  let port;
  for(let i=0;i<100&&!port;i++){try{port=fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();}catch{} if(!port) await sleep(100);}
  if(!port) throw Error('Chrome tidak tersedia.');
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve, reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let seq=0; const pending=new Map();
  socket.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);};
  const send=(method, params={})=>new Promise((resolve, reject)=>{const id=++seq, timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'));}, 15000);pending.set(id, {resolve, reject, timer});socket.send(JSON.stringify({id, method, params}));});
  const evaluate=async expression=>{const r=await send('Runtime.evaluate', {expression, awaitPromise:true, returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', {width:780, height:440, deviceScaleFactor:1, mobile:false});
  await send('Page.navigate', {url:'http://127.0.0.1:'+server.address().port+'/'});
  for(let i=0;i<100;i++){if(await evaluate('typeof window.show === "function"'))break;await sleep(100);}
  fs.mkdirSync(output, {recursive:true});
  for(const [fixed, name, color] of [[false, 'warna-sebelum.png', 'rgb(34, 34, 34)'], [true, 'warna-sesudah.png', 'rgb(255, 255, 255)']]){
    assert.equal(await evaluate('window.show('+fixed+')'), color);
    const shot=await send('Page.captureScreenshot', {format:'png'});
    fs.writeFileSync(path.join(output, name), Buffer.from(shot.data, 'base64'));
  }
  console.log('PASS bukti warna sintetis sebelum dan sesudah');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{
  socket?.close(); chrome?.kill(); server?.close();
  setTimeout(()=>{try{fs.rmSync(profile, {recursive:true, force:true, maxRetries:5, retryDelay:200});}catch{}}, 1500);
});
