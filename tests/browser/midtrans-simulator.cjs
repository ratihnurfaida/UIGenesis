// Menguji pembayaran dan langganan.
// Drive only the official QRIS Sandbox simulator in a temporary Chrome profile.
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const dir = process.env.DRAFT_TEST_DIR;
if (!dir || process.env.MIDTRANS_LIVE_SANDBOX_TEST !== '1') throw Error('Isolated test required');
const fixture = JSON.parse(fs.readFileSync(path.join(dir, 'midtrans-activation-fixture.json'), 'utf8'));
const qr = new URL(fixture.qr_url);
if (qr.protocol !== 'https:' || qr.hostname !== 'api.sandbox.midtrans.com' || !/^\/v[24]\/qris\/[A-Za-z0-9-]+\/qr-code$/.test(qr.pathname)) throw Error('Invalid sandbox QR');
const profile = path.join(dir, 'midtrans-simulator-chrome-' + Date.now());
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir='+profile, 'about:blank'],
  {windowsHide:true, stdio:'ignore'});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let ws;
async function until(fn) {
  for (let i=0;i<150;i++) { try { const value=await fn(); if(value) return value; } catch {} await sleep(200); }
  throw Error('Simulator wait timed out');
}
(async () => {
  const port = await until(() => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0]);
  const targets = await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen=resolve; ws.onerror=reject; });
  let sequence=0; const pending=new Map();
  ws.onmessage=e => { const m=JSON.parse(e.data), p=pending.get(m.id); if(p) { pending.delete(m.id); clearTimeout(p.timer); m.error?p.reject(Error('CDP error')):p.resolve(m.result); } };
  const send=(method, params={})=>new Promise((resolve, reject)=>{const id=++sequence;
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout'));}, 30000);
    pending.set(id, {resolve, reject, timer}); ws.send(JSON.stringify({id, method, params}));});
  const evaluate=async expression => {const r=await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});
    if(r.exceptionDetails) throw Error('Simulator evaluation failed'); return r.result.value;};
  await send('Page.enable');
  await send('Page.navigate', {url:'https://simulator.sandbox.midtrans.com/v2/qris/index'});
  await until(()=>evaluate('location.hostname === "simulator.sandbox.midtrans.com" && document.readyState === "complete" && !!document.querySelector("input")'));
  const form=await evaluate('Array.from(document.querySelectorAll("input,button")).map(e=>({tag:e.tagName,type:e.type,id:e.id,text:(e.textContent||"").trim().slice(0,60),placeholder:e.placeholder||""}))');
  // Emit only control types and captions, never the QR URL or page contents.
  const input=await evaluate('!!document.querySelector("input[type=url],input[type=text],input:not([type])")');
  if(!input) throw Error('QR input unavailable');
  await evaluate('(()=>{const e=document.querySelector("input[type=url],input[type=text],input:not([type])"); e.focus(); e.value='+JSON.stringify(qr.href)+'; e.dispatchEvent(new Event("input",{bubbles:true})); e.dispatchEvent(new Event("change",{bubbles:true})); return true;})()');
  const clicked=await evaluate('(()=>{const input=document.querySelector("input[type=url],input[type=text],input:not([type])"); const b=input?.form?.querySelector("input[type=submit],button[type=submit]") || document.querySelector("input[type=submit]") || Array.from(document.querySelectorAll("button")).find(e=>/pay|submit|simulate/i.test((e.textContent||"")+" "+(e.value||""))); if(!b)return false; b.click();return true;})()');
  if(!clicked) { console.log('Simulator controls: '+JSON.stringify(form.map(({tag, type, text})=>({tag, type, text})))); throw Error('Submit control unavailable'); }
  await until(()=>evaluate('location.hostname === "simulator.sandbox.midtrans.com" && location.pathname === "/v2/qris/payment" && !!Array.from(document.querySelectorAll("input[type=submit],button")).find(e=>e.value==="Pay" || e.textContent.trim()==="Pay")'));
  const paid=await evaluate('(()=>{const b=Array.from(document.querySelectorAll("input[type=submit],button")).find(e=>e.value==="Pay" || e.textContent.trim()==="Pay");if(!b)return false;b.click();return true;})()');
  if(!paid) throw Error('Sandbox confirmation unavailable');
  await sleep(4000);
  console.log('Official simulator confirmation submitted.');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{if(ws)ws.close();chrome.kill();});
