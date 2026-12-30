// Menguji penggunaan gambar desain.
// Bukti visual logo sintetis tanpa API atau database.
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'uig-logo-'));
const output = path.join(root, 'docs/final-release/screenshots');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let chrome, socket, server, image;
const fixture = `<!doctype html><meta charset="utf-8"><style>
body{margin:28px;background:#f1f5f9;color:#172033;font:16px system-ui}
h1{font-size:26px;margin:0 0 8px}p{margin:0 0 18px}
#canvas iframe{width:100%!important;height:440px!important;border:1px solid #cbd5e1;border-radius:12px;background:white}
</style><h1>Verifikasi logo unggahan</h1><p>Fixture desain AI dengan logo pengguna.</p>
<div id="canvas"></div><script>
function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])}
</script><script src="/brand-logo.js"></script><script src="/mockups.js"></script><script>
window.runLogo = async function(mode) {
  const c=document.createElement('canvas');c.width=64;c.height=44;
  const x=c.getContext('2d');x.fillStyle='#3159d4';x.beginPath();x.roundRect(0,0,44,44,12);x.fill();
  x.fillStyle='#fff';x.font='bold 20px system-ui';x.fillText('NS',8,29);
  x.fillStyle='#7693f0';x.beginPath();x.moveTo(48,7);x.lineTo(64,22);x.lineTo(48,37);x.closePath();x.fill();
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
  await fetch('/image',{method:'POST',body:blob});
  const logo='/uploads/uigenesis/USR-TEST/logo.png';
  const page={name:'Home',html:'<header><a class="brand" href="#home"><i>NS</i>Nusa Studio</a><nav><a href="#menu">Menu</a></nav></header><main><h1>Ruang untuk karya kreatif</h1><p>Identitas visual menggunakan logo asli yang diunggah.</p></main>',
    css:'header{display:flex;align-items:center;justify-content:space-between;padding:12px 20px;border-bottom:1px solid #ddd}main{padding:30px 20px}.brand{display:flex;align-items:center;gap:8px}'};
  const st={brand:'Nusa Studio',logo,application:{site_structure:mode==='single'?'single_page':'multi_page',pages:['Home'],aiMockup:{pages:[page]}}};
  const box=document.querySelector('#canvas');box.innerHTML=renderAiPrototypePage(st,'Home',page);
  const f=box.querySelector('iframe');await new Promise(resolve=>f.addEventListener('load',resolve,{once:true}));
  const d=f.contentDocument, img=d.querySelector('[data-uig-brand-image]');await img.decode();
  if(img.naturalWidth!==64 || d.querySelector('.brand i') || d.querySelector('.brand').getAttribute('href')!=='#home')throw Error('Logo or navigation invalid');
  if(!mkBrandLogo('Nusa Studio',logo).includes('<img') || !mkBrandLogo('Nusa Studio',null).includes('<i'))throw Error('Template logo invalid');
  return {width:img.naturalWidth,height:img.naturalHeight};
};</script>`;
(async () => {
  server = http.createServer((req, res) => {
    if (req.url === '/image' && req.method === 'POST') {
      const chunks=[]; req.on('data', c=>chunks.push(c)); req.on('end', ()=>{image=Buffer.concat(chunks);res.end('ok');}); return;
    }
    if (req.url === '/uploads/uigenesis/USR-TEST/logo.png') {res.setHeader('Content-Type', 'image/png');return res.end(image);}
    if (['/brand-logo.js', '/mockups.js'].includes(req.url)) {
      res.setHeader('Content-Type', 'text/javascript');return res.end(fs.readFileSync(path.join(root, 'public/assets/js', req.url.slice(1))));
    }
    if (req.url === '/') {res.setHeader('Content-Type', 'text/html; charset=utf-8');return res.end(fixture);}
    res.writeHead(404).end();
  });
  await new Promise(resolve=>server.listen(0, '127.0.0.1', resolve));
  chrome=spawn(process.env.DRAFT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--no-proxy-server', '--disable-background-networking',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--remote-debugging-port=0',
      '--user-data-dir='+profile, 'about:blank'], {windowsHide:true, stdio:'ignore'});
  let port;
  for(let i=0;i<100&&!port;i++){try{port=fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();}catch{} if(!port)await sleep(100);}
  if(!port)throw Error('Chrome tidak tersedia.');
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve, reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let seq=0; const pending=new Map();
  socket.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);};
  const send=(method, params={})=>new Promise((resolve, reject)=>{const id=++seq, timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'));}, 15000);pending.set(id, {resolve, reject, timer});socket.send(JSON.stringify({id, method, params}));});
  const evaluate=async expression=>{const r=await send('Runtime.evaluate', {expression, awaitPromise:true, returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);return r.result.value;};
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', {width:1000, height:600, deviceScaleFactor:1, mobile:false});
  await send('Page.navigate', {url:'http://127.0.0.1:'+server.address().port+'/'});
  for(let i=0;i<100;i++){if(await evaluate('typeof window.runLogo === "function"'))break;await sleep(100);}
  fs.mkdirSync(output, {recursive:true});
  for(const mode of ['multi', 'single']){
    assert.deepEqual(await evaluate('window.runLogo('+JSON.stringify(mode)+')'), {width:64, height:44});
    const shot=await send('Page.captureScreenshot', {format:'png'});
    fs.writeFileSync(path.join(output, 'logo-'+mode+'.png'), Buffer.from(shot.data, 'base64'));
  }
  console.log('PASS logo unggahan AI single/multipage, template fallback, navigasi dan gambar terdekode');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{
  socket?.close();chrome?.kill();server?.close();
  setTimeout(()=>{try{fs.rmSync(profile, {recursive:true, force:true, maxRetries:5, retryDelay:200});}catch{}}, 1500);
});
