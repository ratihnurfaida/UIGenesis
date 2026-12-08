/* =========================================================
   UIGenesis — Palette engine + Mockup templates
   Mockups are pure HTML strings styled by MOCKUP_CSS and
   driven by CSS variables, so the same output can be exported.
   ========================================================= */

const FONTS = {
  'Inter': 'Inter:wght@400;500;600;700;800',
  'Poppins': 'Poppins:wght@400;500;600;700;800',
  'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
  'Space Grotesk': 'Space+Grotesk:wght@400;500;600;700',
  'DM Sans': 'DM+Sans:wght@400;500;700;800',
  'Playfair Display': 'Playfair+Display:wght@500;600;700;800'
};

const RADIUS = {
  sharp: { r: '2px', rb: '2px', label: 'Tajam' },
  soft: { r: '10px', rb: '8px', label: 'Lembut' },
  rounded: { r: '20px', rb: '999px', label: 'Bulat' }
};

const PRESETS = [
  { name: 'Nusantara', colors: { primary: '#718477', secondary: '#c6b79e', accent: '#b57d6b', background: '#f7f5ef', text: '#30342f' } },
  { name: 'Kopi', colors: { primary: '#7a5d4a', secondary: '#c6a98e', accent: '#b77d69', background: '#f7f2eb', text: '#332a24' } },
  { name: 'Laut', colors: { primary: '#557d86', secondary: '#9cb8b5', accent: '#c69a72', background: '#f3f7f6', text: '#263638' } },
  { name: 'Hutan', colors: { primary: '#62755f', secondary: '#aab69f', accent: '#bea37b', background: '#f5f6f0', text: '#2e352e' } },
  { name: 'Sakura', colors: { primary: '#b57990', secondary: '#d6b3be', accent: '#92819c', background: '#fbf5f7', text: '#3b2e36' } },
  { name: 'Senja', colors: { primary: '#b87559', secondary: '#d4a48a', accent: '#a97983', background: '#fcf5f0', text: '#3b2d29' } },
  { name: 'Midnight', colors: { primary: '#8582a8', secondary: '#7ba5a7', accent: '#c49283', background: '#1f202a', text: '#f3f0ea' } },
  { name: 'Mono', colors: { primary: '#4e5054', secondary: '#92918c', accent: '#aa9672', background: '#f5f5f2', text: '#2e2f2c' } }
];

const COLOR_ROLES = [
  { key: 'primary', label: 'Primary' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'accent', label: 'Accent' },
  { key: 'background', label: 'Background' },
  { key: 'text', label: 'Text' }
];

const HARMONIES = {
  analogous: 'Analog',
  complementary: 'Komplementer',
  triadic: 'Triadik',
  split: 'Split',
  monochrome: 'Monokrom'
};

/* ---------- Palette generation ---------- */
function generatePalette(base, harmony, mode, current = {}, locks = {}) {
  const [h, s0] = Color.toHsl(base);
  const s = Math.max(48, Math.min(78, s0));
  let h2 = h + 30, h3 = h - 35;
  if (harmony === 'complementary') { h2 = h + 180; h3 = h + 35; }
  if (harmony === 'triadic') { h2 = h + 120; h3 = h + 240; }
  if (harmony === 'split') { h2 = h + 150; h3 = h + 210; }
  const mono = harmony === 'monochrome';
  const dark = mode === 'dark';

  const next = {
    primary: Color.fromHsl(h, s, dark ? 62 : 48),
    secondary: mono ? Color.fromHsl(h, s * 0.55, dark ? 74 : 64) : Color.fromHsl(h2, s * 0.8, dark ? 60 : 46),
    accent: mono ? Color.fromHsl(h, s * 0.9, dark ? 82 : 30) : Color.fromHsl(h3, Math.min(95, s + 8), dark ? 66 : 56),
    background: dark ? Color.fromHsl(h, 28, 8) : Color.fromHsl(h, 40, 98.5),
    text: dark ? Color.fromHsl(h, 20, 94) : Color.fromHsl(h, 30, 12)
  };
  const out = {};
  COLOR_ROLES.forEach(({ key }) => { out[key] = locks[key] && current[key] ? current[key] : next[key]; });
  return out;
}

function randomBase() {
  const h = Math.floor(Math.random() * 360);
  return Color.fromHsl(h, 60 + Math.random() * 25, 45 + Math.random() * 10);
}

/* ---------- CSS variables for a design state ---------- */
function mockupVars(st) {
  const c = st.colors;
  const rad = RADIUS[st.radius] || RADIUS.rounded;
  const vars = {
    '--p': c.primary, '--s': c.secondary, '--a': c.accent, '--bg': c.background, '--tx': c.text,
    '--on-p': Color.on(c.primary), '--on-s': Color.on(c.secondary), '--on-a': Color.on(c.accent),
    '--surface': Color.mix(c.text, c.background, 0.04),
    '--surface-2': Color.mix(c.text, c.background, 0.08),
    '--border': Color.mix(c.text, c.background, 0.12),
    '--muted': Color.mix(c.text, c.background, 0.62),
    '--p-soft': Color.mix(c.primary, c.background, 0.12),
    '--s-soft': Color.mix(c.secondary, c.background, 0.14),
    '--a-soft': Color.mix(c.accent, c.background, 0.14),
    '--card': Color.isDark(c.background) ? Color.mix('#ffffff', c.background, 0.05) : '#ffffff',
    '--r': rad.r, '--rb': rad.rb,
    '--font': `"${st.font}", system-ui, sans-serif`
  };
  return Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');
}

function fontHref(font) {
  return `https://fonts.googleapis.com/css2?family=${FONTS[font] || FONTS.Inter}&display=swap`;
}

/* ---------- Mockup stylesheet (scoped to .mk) ---------- */
const MOCKUP_CSS = `
.mk{font-family:var(--font);background:var(--bg);color:var(--tx);container-type:inline-size;line-height:1.55;font-size:15px;min-height:100%}
.mk *{box-sizing:border-box;margin:0;padding:0}
.mk a{color:inherit;text-decoration:none}
.mk h1,.mk h2,.mk h3,.mk h4{line-height:1.12;letter-spacing:-.02em}
.mk .w{max-width:1140px;margin:0 auto;padding:0 32px}
.mk svg{width:20px;height:20px;flex:none}
.mk-nav{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:18px 32px;border-bottom:1px solid var(--border)}
.mk-logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px;white-space:nowrap}
.mk-logo i,.mk-logo img{width:30px;height:30px;flex:none;border-radius:calc(var(--r)*.5 + 4px);object-fit:contain}
 .mk-logo i{background:var(--p);display:block}
.mk-logo img{padding:2px;background:#fff;border:1px solid var(--border)}
.mk-links{display:flex;gap:28px;font-size:14px;font-weight:500;color:var(--muted)}
.mk-links a:first-child{color:var(--tx);font-weight:600}
.mk-navr{display:flex;align-items:center;gap:10px}
.mk-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 22px;border-radius:var(--rb);font-weight:600;font-size:14px;background:var(--p);color:var(--on-p);border:2px solid var(--p);white-space:nowrap;cursor:pointer}
.mk-btn.ghost{background:transparent;color:var(--tx);border-color:var(--border)}
.mk-btn.sec{background:var(--s);color:var(--on-s);border-color:var(--s)}
.mk-btn.acc{background:var(--a);color:var(--on-a);border-color:var(--a)}
.mk-btn.sm{padding:8px 14px;font-size:13px}
.mk-badge{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:var(--p-soft);color:var(--p);font-size:13px;font-weight:600}
.mk-badge i{width:7px;height:7px;border-radius:50%;background:var(--a);display:block}
.mk-chip{display:inline-flex;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:600;background:var(--s-soft);color:var(--tx);border:1px solid var(--border)}
.mk-muted{color:var(--muted)}
.mk-sec{padding:84px 0}
.mk-sec.alt{background:var(--surface)}
.mk-head{text-align:center;max-width:620px;margin:0 auto 46px}
.mk-head .eb{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--p)}
.mk-head h2{font-size:38px;margin:10px 0 12px}
.mk-head p{color:var(--muted);font-size:16px}
.mk-g2{display:grid;grid-template-columns:repeat(2,1fr);gap:22px}
.mk-g3{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
.mk-g4{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
.mk-card{background:var(--card);border:1px solid var(--border);border-radius:var(--r);padding:26px}
.mk-ic{width:48px;height:48px;border-radius:calc(var(--r)*.6 + 4px);display:grid;place-items:center;margin-bottom:18px;background:var(--p-soft);color:var(--p)}
.mk-ic.s{background:var(--s-soft);color:var(--s)}
.mk-ic.a{background:var(--a-soft);color:var(--a)}
.mk-card h3{font-size:18px;margin-bottom:8px}
.mk-card p{color:var(--muted);font-size:14px}
 .mk-img{border-radius:var(--r);background:var(--p);position:relative;overflow:hidden}
 .mk-img.v2{background:var(--s)}
 .mk-img.v3{background:var(--a)}
 .mk-img.v4{background:var(--surface-2)}
 .mk-img.photo-office{background-image:url('https://images.unsplash.com/photo-1748346918817-0b1b6b2f9bab?auto=format&fit=crop&w=1000&q=80');background-size:cover;background-position:center}
 .mk-img.photo-fashion{background-image:url('https://images.unsplash.com/photo-1718985342149-7178154e0aee?auto=format&fit=crop&w=1000&q=80');background-size:cover;background-position:center}
 .mk-img.photo-cafe{background-image:url('https://images.unsplash.com/photo-1754842382582-b643e9af5a27?auto=format&fit=crop&w=1000&q=80');background-size:cover;background-position:center}
 .mk-img.photo-classroom{background-image:url('https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1000&q=80');background-size:cover;background-position:center}
 .mk-img.photo-travel{background-image:url('https://images.unsplash.com/photo-1760716448030-2db3a6f185c5?auto=format&fit=crop&w=1000&q=80');background-size:cover;background-position:center}
 .mk-img.photo-skincare{background-image:url('https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1400&q=85');background-size:cover;background-position:center}
 .mk-img.photo-architecture{background-image:url('https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85');background-size:cover;background-position:center}
 .mk-img.photo-restaurant{background-image:url('https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=85');background-size:cover;background-position:center}
 .mk-img.photo-wellness{background-image:url('https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1600&q=85');background-size:cover;background-position:center}
 .mk-img.photo-festival{background-image:url('https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1600&q=85');background-size:cover;background-position:center}
 .mk-img.photo-hotel{background-image:url('https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1400&q=85');background-size:cover;background-position:center}
 .mk-g2>.mk-card>.mk-img,.mk-g3>.mk-card>.mk-img{width:100%;aspect-ratio:1.55;margin-bottom:14px}
 .mk-template-flat .mk-g2>.mk-card,.mk-template-flat .mk-g3>.mk-card{overflow:hidden}
 .mk-template-flat .mk-g2>.mk-card>.mk-img,.mk-template-flat .mk-g3>.mk-card>.mk-img{width:calc(100% + 52px);margin:-26px -26px 18px;aspect-ratio:1.55;border-radius:0}
.mk-img[class*="photo-"]::before,.mk-img[class*="photo-"]::after{display:none}
.mk-img::before{content:"";position:absolute;width:55%;aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.18);right:-12%;top:-15%}
.mk-img::after{content:"";position:absolute;width:35%;aspect-ratio:1;border-radius:calc(var(--r) + 6px);background:rgba(255,255,255,.14);left:10%;bottom:-10%;transform:rotate(18deg)}
.mk-hero{display:grid;grid-template-columns:1.05fr 1fr;gap:56px;align-items:center;padding:84px 0 70px}
.mk-hero h1{font-size:56px;margin:20px 0 18px;font-weight:800}
.mk-hero h1 em{font-style:normal;color:var(--p)}
.mk-hero p.lead{font-size:18px;color:var(--muted);max-width:500px}
.mk-row{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.mk-hero .mk-row{margin-top:30px}
.mk-stats{display:flex;gap:34px;margin-top:40px;flex-wrap:wrap}
.mk-stats strong{display:block;font-size:26px;letter-spacing:-.02em}
.mk-stats span{font-size:13px;color:var(--muted)}
.mk-visual{position:relative}
.mk-visual .mk-img{aspect-ratio:1.05}
.mk-float{position:absolute;background:var(--card);border:1px solid var(--border);border-radius:var(--r);padding:14px 16px;box-shadow:0 20px 40px -18px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center;font-size:13px}
.mk-float b{display:block;font-size:15px}
.mk-float .dot{width:38px;height:38px;border-radius:calc(var(--r)*.6 + 4px);background:var(--a);color:var(--on-a);display:grid;place-items:center}
.mk-float.f1{left:-24px;bottom:34px}
.mk-float.f2{right:-18px;top:30px}
.mk-logos{display:flex;justify-content:center;gap:44px;flex-wrap:wrap;padding:30px 0;border-top:1px solid var(--border);border-bottom:1px solid var(--border);font-weight:800;font-size:19px;color:var(--muted);opacity:.75}
.mk-price{display:flex;flex-direction:column;gap:18px}
.mk-price .amt{font-size:40px;font-weight:800;letter-spacing:-.03em}
.mk-price .amt small{font-size:14px;font-weight:500;color:var(--muted)}
.mk-price ul{list-style:none;display:grid;gap:10px;font-size:14px}
.mk-price li{display:flex;gap:10px;align-items:center}
.mk-price li::before{content:"";width:18px;height:18px;border-radius:50%;background:var(--s-soft);box-shadow:inset 0 0 0 5px var(--s-soft),inset 0 0 0 9px var(--s);flex:none}
.mk-price.hot{background:var(--p);color:var(--on-p);border-color:var(--p);transform:scale(1.03)}
.mk-price.hot p,.mk-price.hot .amt small{color:inherit;opacity:.8}
.mk-price.hot .mk-btn{background:var(--on-p);color:var(--p);border-color:var(--on-p)}
.mk-price.hot li::before{background:transparent;box-shadow:inset 0 0 0 9px var(--a)}
.mk-cta{border-radius:calc(var(--r) + 8px);padding:60px;text-align:center;background:var(--p);color:var(--on-p);position:relative;overflow:hidden}
.mk-cta::before{content:"";position:absolute;width:320px;height:320px;border-radius:50%;background:var(--a);opacity:.35;right:-90px;top:-140px}
.mk-cta::after{content:"";position:absolute;width:240px;height:240px;border-radius:50%;background:var(--s);opacity:.35;left:-80px;bottom:-130px}
.mk-cta>*{position:relative}
.mk-cta h2{font-size:38px;margin-bottom:12px}
.mk-cta p{opacity:.85;margin-bottom:26px}
.mk-cta .mk-btn{background:var(--on-p);color:var(--p);border-color:var(--on-p)}
.mk-foot{padding:44px 32px;border-top:1px solid var(--border);display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;align-items:center;font-size:14px;color:var(--muted)}
.mk-foot nav{display:flex;gap:22px}
.mk-input{flex:1;min-width:180px;padding:13px 16px;border-radius:var(--rb);border:1px solid var(--border);background:var(--card);color:var(--tx);font:inherit;font-size:14px}
/* ecommerce */
.mk-promo{background:var(--tx);color:var(--bg);text-align:center;font-size:13px;padding:9px 16px;font-weight:500}
.mk-promo b{color:var(--a)}
.mk-search{display:flex;align-items:center;gap:10px;padding:10px 16px;border-radius:var(--rb);background:var(--surface);border:1px solid var(--border);color:var(--muted);font-size:14px;width:280px}
.mk-search svg{width:17px;height:17px}
.mk-iconbtn{width:42px;height:42px;border-radius:var(--rb);display:grid;place-items:center;border:1px solid var(--border);position:relative}
.mk-iconbtn sup{position:absolute;top:-5px;right:-5px;background:var(--a);color:var(--on-a);font-size:10px;font-weight:700;width:18px;height:18px;border-radius:50%;display:grid;place-items:center}
.mk-banner{margin-top:28px;border-radius:calc(var(--r) + 6px);padding:56px;display:grid;grid-template-columns:1.1fr 1fr;gap:30px;align-items:center;background:var(--p-soft);overflow:hidden}
.mk-banner h1{font-size:50px;margin:14px 0}
.mk-banner .mk-img{aspect-ratio:1.3}
.mk-cats{display:flex;gap:10px;flex-wrap:wrap;margin:40px 0 26px}
.mk-cats span{padding:9px 18px;border-radius:var(--rb);border:1px solid var(--border);font-size:14px;font-weight:500}
.mk-cats span:first-child{background:var(--tx);color:var(--bg);border-color:var(--tx)}
.mk-prod .mk-img{aspect-ratio:1;margin-bottom:14px}
.mk-prod .tag{position:absolute;left:12px;top:12px;z-index:1;background:var(--a);color:var(--on-a);font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px}
.mk-prod h4{font-size:15px;font-weight:600}
.mk-prod .meta{display:flex;justify-content:space-between;align-items:center;margin-top:6px}
.mk-prod .price{font-weight:800;font-size:16px;color:var(--p)}
.mk-prod .old{font-size:12px;color:var(--muted);text-decoration:line-through;margin-left:6px;font-weight:500}
.mk-stars{color:var(--a);font-size:13px;letter-spacing:1px}
.mk-stars span{color:var(--muted);letter-spacing:0;margin-left:4px}
.mk-add{width:36px;height:36px;border-radius:var(--rb);background:var(--p);color:var(--on-p);display:grid;place-items:center}
.mk-add svg{width:16px;height:16px}
.mk-news{display:grid;grid-template-columns:1fr 1fr;gap:30px;align-items:center;padding:44px;border-radius:calc(var(--r) + 6px);background:var(--tx);color:var(--bg)}
.mk-news h3{font-size:28px}
.mk-news p{opacity:.7;margin-top:8px}
/* blog */
.mk-feat{display:grid;grid-template-columns:1.3fr 1fr;gap:40px;align-items:center;padding:56px 0}
.mk-feat .mk-img{aspect-ratio:1.45}
.mk-feat h1{font-size:44px;margin:16px 0}
.mk-author{display:flex;align-items:center;gap:12px;margin-top:22px;font-size:14px}
.mk-author i{width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,var(--a),var(--s));display:block}
.mk-author b{display:block}
.mk-blog{display:grid;grid-template-columns:1fr 300px;gap:40px;padding-bottom:70px}
.mk-post .mk-img{aspect-ratio:1.6;margin-bottom:16px}
.mk-post h3{font-size:19px;margin:10px 0 8px}
.mk-post p{color:var(--muted);font-size:14px}
.mk-post .by{font-size:12px;color:var(--muted);margin-top:12px}
.mk-side{display:grid;gap:20px;align-content:start}
.mk-side h4{font-size:15px;margin-bottom:14px}
.mk-list{list-style:none;display:grid;gap:10px;font-size:14px}
.mk-list li{display:flex;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid var(--border)}
.mk-list li span{color:var(--muted)}
.mk-tagcloud{display:flex;flex-wrap:wrap;gap:8px}
/* Education templates: editorial layouts with real photo-led sections. */
.mk-edu-page{padding-bottom:30px;overflow:hidden}
.mk-edu-page .mk-nav{padding:18px max(32px,calc((100% - 1140px)/2));}
.mk-edu-dark{background:#2a111b;color:#fff5ec}
.mk-edu-dark .mk-nav{border-color:rgba(255,255,255,.14)}
.mk-edu-dark .mk-links,.mk-edu-dark .mk-muted{color:rgba(255,245,236,.72)}
.mk-edu-dark .mk-links a:first-child{color:#fff5ec}
.mk-edu-dark .mk-chip{background:rgba(255,255,255,.09);border-color:rgba(255,255,255,.18);color:#fff5ec}
.mk-edu-dark .mk-btn.ghost{border-color:rgba(255,255,255,.38);color:#fff5ec}
.mk-edu-cover{position:relative;min-height:570px;display:grid;align-items:end;padding:72px max(7%,calc((100% - 1140px)/2));overflow:hidden}
.mk-edu-cover>.mk-img{position:absolute;inset:0;border-radius:0;background-image:linear-gradient(90deg,rgba(38,14,25,.92),rgba(38,14,25,.58) 54%,rgba(38,14,25,.12)),url('https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1800&q=85');background-size:cover;background-position:center 42%}
.mk-edu-copy{position:relative;z-index:1;max-width:670px}
.mk-edu-copy h1{font-size:clamp(42px,6vw,76px);margin:18px 0;letter-spacing:-.045em}
.mk-edu-copy>p{max-width:560px;color:var(--muted);font-size:18px;line-height:1.7;margin-bottom:24px}
.mk-edu-dark .mk-edu-copy>p{color:rgba(255,245,236,.78)}
.mk-edu-proof{display:flex;gap:32px;flex-wrap:wrap;margin-top:36px;color:var(--muted);font-size:13px}
.mk-edu-proof span{display:grid;gap:2px}
.mk-edu-proof b{font-size:22px;color:var(--tx)}
.mk-edu-dark .mk-edu-proof{color:rgba(255,245,236,.7)}
.mk-edu-dark .mk-edu-proof b{color:#fff5ec}
.mk-edu-section{padding-top:70px;padding-bottom:70px}
.mk-edu-page .mk-head{margin-bottom:34px}
.mk-edu-page .mk-card{display:grid;gap:12px}
.mk-edu-page .mk-card>.mk-img{width:100%;aspect-ratio:1.55;margin-bottom:4px}
.mk-edu-page .mk-card .mk-btn{justify-self:start;margin-top:4px}
.mk-edu-dark .mk-card{background:#3b202a;border-color:rgba(255,255,255,.12)}
.mk-edu-dark .mk-card p{color:rgba(255,245,236,.72)}
.mk-edu-split{display:grid;grid-template-columns:1fr .95fr;align-items:center;gap:70px;padding-top:64px;padding-bottom:64px}
.mk-edu-split .mk-edu-copy h1{font-size:clamp(42px,5vw,66px)}
.mk-edu-photo{position:relative;padding:0 0 30px 30px}
.mk-edu-photo>.mk-img{height:430px;background-position:center;border-radius:var(--r)}
.mk-edu-note{position:absolute;bottom:0;left:0;display:grid;gap:3px;padding:17px 22px;border-radius:var(--r);background:#fff;color:#28283b;box-shadow:0 16px 42px rgba(30,25,55,.18)}
.mk-edu-note span{font-size:13px;color:#696879}
.mk-edu-quote{max-width:850px;margin:auto;padding:34px 40px;border-left:4px solid var(--p);background:var(--surface);font-size:26px;font-weight:700}
.mk-edu-quote span{display:block;margin-top:14px;color:var(--muted);font-size:13px;font-weight:500}
.mk-edu-editorial{display:grid;grid-template-columns:1.05fr .95fr;align-items:center;gap:64px;padding-top:64px;padding-bottom:64px}
.mk-edu-editorial-image{position:relative;min-height:470px}
.mk-edu-editorial-image>.mk-img{position:absolute;inset:0;border-radius:4px 42px 4px 42px;background-position:center}
.mk-edu-editorial-image>span{position:absolute;left:20px;bottom:20px;padding:9px 15px;background:#fbf7f0;color:#30262a;font-size:13px;font-weight:700}
.mk-edu-library-list{padding-bottom:56px}
.mk-edu-number{font-size:13px;font-weight:800;color:var(--p);letter-spacing:.12em}
.mk-edu-page .link{color:var(--p);font-size:13px;font-weight:700}
.mk-edu-library-cta{display:flex;justify-content:space-between;align-items:center;gap:28px;padding:34px 40px;background:linear-gradient(115deg,var(--p-soft),var(--s-soft));border-radius:var(--r)}
.mk-edu-library-cta h2{font-size:30px;margin:8px 0}
.mk-edu-library-cta p{max-width:540px;color:var(--muted)}
.mk-architecture-hero{display:grid;grid-template-columns:1.25fr .75fr;gap:42px;align-items:center;padding-top:34px;padding-bottom:46px}
.mk-architecture-hero .mk-img{min-height:460px;border-radius:3px 100px 3px 3px}
.mk-architecture-copy{padding:28px 8px}
.mk-architecture-copy h1{font-size:clamp(42px,5vw,68px);line-height:1.02;margin:18px 0}
.mk-architecture-copy p{max-width:440px;color:var(--muted)}
.mk-wellness-hero{position:relative;min-height:560px;margin:30px auto 64px;padding:64px;display:flex;align-items:end;overflow:hidden;border-radius:28px;background:var(--tx);color:var(--bg)}
.mk-wellness-hero>.mk-img{position:absolute;inset:0;border-radius:0;background-position:center 40%}
.mk-wellness-copy{position:relative;z-index:1;max-width:590px;padding:30px;border-radius:22px;background:rgba(28,50,39,.78);backdrop-filter:blur(12px)}
.mk-wellness-copy h1{font-size:clamp(40px,5vw,68px);line-height:1.02;color:#fff;margin:16px 0}
.mk-wellness-copy p{color:rgba(255,255,255,.82);max-width:470px}
.mk-wellness-copy .mk-chip{background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.25)}
.mk-wellness-meta{position:absolute;right:28px;bottom:28px;z-index:2;padding:18px 22px;border-radius:16px;background:var(--bg);color:var(--tx);box-shadow:0 14px 38px rgba(20,35,25,.18)}
.mk-festival-hero{position:relative;min-height:560px;margin:26px auto 56px;padding:64px;display:grid;grid-template-columns:1fr auto;align-items:end;gap:24px;overflow:hidden;border-radius:4px;background:#251b36;color:#fff}
.mk-festival-hero>.mk-img{position:absolute;inset:0;border-radius:0;background-position:center 48%}
.mk-festival-copy{position:relative;z-index:1;max-width:690px}
.mk-festival-copy h1{font-size:clamp(48px,7vw,92px);line-height:.94;letter-spacing:-.05em;color:#fff;margin:18px 0}
.mk-festival-copy p{max-width:530px;color:rgba(255,255,255,.82);font-size:17px}
.mk-festival-stamp{position:relative;z-index:1;align-self:start;padding:16px 20px;border:1px solid rgba(255,255,255,.65);border-radius:999px;color:white;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.mk-hotel-hero{display:grid;grid-template-columns:.75fr 1.25fr;gap:0;min-height:520px;margin:30px auto 64px;border-radius:24px;overflow:hidden;background:var(--p-soft)}
.mk-hotel-copy{padding:clamp(30px,5vw,66px);display:flex;flex-direction:column;justify-content:center}
.mk-hotel-copy h1{font-size:clamp(40px,5vw,66px);line-height:1.02;margin:18px 0}
.mk-hotel-visual{position:relative;min-height:470px}
.mk-hotel-visual>.mk-img{position:absolute;inset:0;border-radius:0;background-position:center}
.mk-hotel-search{position:absolute;left:24px;right:24px;bottom:24px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:18px 22px;border-radius:16px;background:var(--bg);box-shadow:0 14px 38px rgba(29,44,49,.16)}
.mk-hotel-search span{display:grid;gap:4px;font-size:12px;color:var(--muted)}
.mk-hotel-search b{font-size:14px;color:var(--tx)}
/* portfolio */
.mk-port{padding:90px 0 60px}
.mk-port .hey{display:flex;align-items:center;gap:14px;margin-bottom:26px}
.mk-port .hey i{width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,var(--p),var(--a));display:block;box-shadow:0 0 0 6px var(--p-soft)}
.mk-port h1{font-size:68px;font-weight:800;max-width:900px;letter-spacing:-.035em}
 .mk-port h1 em{font-style:normal;color:var(--p)}
.mk-port p.lead{font-size:19px;color:var(--muted);max-width:620px;margin-top:22px}
.mk-work .mk-img{aspect-ratio:1.35;margin-bottom:16px}
.mk-work .row{display:flex;justify-content:space-between;align-items:center}
.mk-work h3{font-size:20px}
.mk-work .yr{font-size:13px;color:var(--muted)}
.mk-svc{display:flex;gap:18px;align-items:flex-start;padding:26px 0;border-bottom:1px solid var(--border)}
.mk-svc .n{font-size:14px;font-weight:700;color:var(--p);min-width:40px}
.mk-svc h3{font-size:24px;flex:1}
.mk-svc p{flex:1.3;color:var(--muted);font-size:15px}
/* saas app */
.mk-app{display:grid;grid-template-columns:230px 1fr;min-height:760px}
.mk-aside{background:var(--surface);border-right:1px solid var(--border);padding:22px 16px;display:flex;flex-direction:column;gap:24px}
.mk-aside nav{display:grid;gap:4px}
.mk-aside nav a{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:calc(var(--r)*.6);font-size:14px;color:var(--muted);font-weight:500}
.mk-aside nav a svg{width:18px;height:18px}
.mk-aside nav a.on{background:var(--p);color:var(--on-p)}
.mk-aside .up{margin-top:auto;padding:16px;border-radius:var(--r);background:var(--p-soft);font-size:13px}
.mk-aside .up b{display:block;margin-bottom:4px}
.mk-amain{padding:26px 30px;display:grid;gap:22px;align-content:start;min-width:0}
.mk-atop{display:flex;justify-content:space-between;align-items:center;gap:16px}
.mk-atop h2{font-size:26px}
.mk-kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.mk-kpi .mk-card{padding:18px}
.mk-kpi span{font-size:13px;color:var(--muted)}
.mk-kpi strong{display:block;font-size:26px;margin:6px 0 4px;letter-spacing:-.02em}
.mk-kpi em{font-style:normal;font-size:12px;font-weight:700;color:var(--s)}
.mk-kpi em.dn{color:var(--a)}
.mk-charts{display:grid;grid-template-columns:1.7fr 1fr;gap:16px}
.mk-bars{display:flex;align-items:flex-end;gap:12px;height:190px;padding-top:10px}
.mk-bars div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:8px;height:100%;font-size:11px;color:var(--muted)}
.mk-bars i{display:block;width:100%;border-radius:calc(var(--r)*.4) calc(var(--r)*.4) 3px 3px;background:var(--p-soft)}
.mk-bars div.hi i{background:var(--p)}
.mk-donut{width:150px;height:150px;border-radius:50%;margin:8px auto 18px;background:conic-gradient(var(--p) 0 46%,var(--s) 0 74%,var(--a) 0 90%,var(--surface-2) 0);display:grid;place-items:center}
.mk-donut::after{content:"";width:96px;height:96px;border-radius:50%;background:var(--card)}
.mk-legend{display:grid;gap:8px;font-size:13px}
.mk-legend div{display:flex;align-items:center;gap:8px}
.mk-legend i{width:10px;height:10px;border-radius:3px;display:block}
.mk-legend b{margin-left:auto}
.mk-table{width:100%;border-collapse:collapse;font-size:14px}
.mk-table th{text-align:left;font-size:12px;color:var(--muted);font-weight:600;padding:10px 12px;border-bottom:1px solid var(--border)}
.mk-table td{padding:13px 12px;border-bottom:1px solid var(--border)}
.mk-table td .u{display:flex;align-items:center;gap:10px}
.mk-table td .u i{width:30px;height:30px;border-radius:50%;display:block;background:linear-gradient(135deg,var(--s),var(--p))}
.mk-st{font-size:12px;font-weight:600;padding:4px 10px;border-radius:999px}
.mk-st.ok{background:var(--s-soft);color:var(--tx)}
.mk-st.pd{background:var(--a-soft);color:var(--tx)}
.proto-main{padding:54px 32px 76px;min-height:620px}
.proto-heading{max-width:680px;margin:0 auto 32px;text-align:center}
.proto-heading h1{font-size:42px;margin:12px 0}
.proto-heading p{color:var(--muted)}
.proto-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.proto-detail-grid{grid-template-columns:1fr 1fr;align-items:center}
.proto-card{padding:18px;border:1px solid var(--border);border-radius:var(--r);background:var(--card);display:grid;gap:12px}
.proto-art{height:150px;border-radius:var(--r);background:linear-gradient(135deg,var(--p-soft),var(--s-soft),var(--a-soft));display:grid;place-items:center;color:var(--p);font-size:38px;font-weight:800}
.proto-card p,.proto-copy{color:var(--muted)}
.proto-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 0;border-bottom:1px solid var(--border)}
.proto-summary{max-width:650px;margin:24px auto;padding:24px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}
.ai-content-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;max-width:900px;margin:0 auto}
.ai-content-card{padding:18px;border:1px solid var(--border);border-radius:var(--r);background:var(--card);box-shadow:0 12px 30px rgba(18,24,40,.06)}
.ai-content-visual{height:170px;border-radius:calc(var(--r) - 6px);display:grid;place-items:center;margin-bottom:16px;background:linear-gradient(135deg,var(--p-soft),var(--s-soft),var(--a-soft));color:var(--p);font-size:36px;font-weight:800}
.ai-product-art{position:relative;overflow:hidden;background:radial-gradient(circle at 72% 25%,var(--a-soft),transparent 24%),linear-gradient(135deg,var(--p-soft),var(--s-soft))}
.ai-art-shape{width:42%;height:64%;border-radius:24px;background:linear-gradient(145deg,var(--p),var(--s));box-shadow:22px 18px 0 rgba(255,255,255,.42);transform:rotate(-12deg)}
.ai-art-spark{position:absolute;top:18%;right:22%;color:var(--a);font-size:30px}
.ai-product-art.art-1 .ai-art-shape{width:48%;height:48%;border-radius:50% 50% 18px 18px;transform:rotate(8deg);background:linear-gradient(145deg,var(--s),var(--a))}
.ai-product-art.art-2 .ai-art-shape{width:55%;height:42%;border-radius:18px;transform:rotate(-5deg);background:linear-gradient(145deg,var(--a),var(--p))}
.ai-product-art.art-3 .ai-art-shape{width:38%;height:62%;border-radius:50px 50px 18px 18px;transform:rotate(10deg);background:linear-gradient(145deg,var(--p),var(--a))}
.ai-content-card h3{margin:0 0 8px}.ai-content-label{display:inline-flex;border-radius:999px;padding:5px 10px;background:var(--p-soft);color:var(--p);font-size:12px;font-weight:700}
.ai-course-list{display:grid;gap:12px;max-width:850px;margin:0 auto}
.ai-course-row{display:grid;grid-template-columns:54px 1fr auto;gap:16px;align-items:center;padding:16px 20px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}
.ai-course-number{width:48px;height:48px;display:grid;place-items:center;border-radius:14px;background:var(--p-soft);color:var(--p);font-weight:800}
.ai-workspace{max-width:900px;margin:0 auto;padding:20px;border:1px solid var(--border);border-radius:var(--r);background:var(--surface)}
.ai-workspace-top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px}.ai-workspace-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.ai-work-item{padding:18px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}
.ai-article-list{display:grid;gap:16px;max-width:850px;margin:0 auto}
.ai-article-row{display:grid;grid-template-columns:150px 1fr;gap:18px;align-items:center;padding:14px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}
.ai-article-visual{height:110px;border-radius:12px;background:linear-gradient(135deg,var(--s-soft),var(--p-soft));display:grid;place-items:center;color:var(--p);font-weight:800;font-size:26px}
.ai-page{max-width:1080px;margin:0 auto;padding:48px 32px 76px}
.ai-page-heading{display:flex;justify-content:space-between;align-items:end;gap:24px;margin-bottom:28px}
.ai-page-heading h1{font-size:40px;margin:10px 0}.ai-page-heading p{max-width:620px;color:var(--muted)}
.ai-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 22px;padding:14px 16px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}
.ai-filter-row{display:flex;gap:8px;flex-wrap:wrap}.ai-filter{padding:8px 12px;border-radius:999px;background:var(--surface);font-size:13px;color:var(--muted)}.ai-filter.active{background:var(--p-soft);color:var(--p);font-weight:700}
.ai-detail-layout,.ai-checkout-layout,.ai-cart-layout{display:grid;grid-template-columns:1.1fr .9fr;gap:30px;align-items:start}
.ai-detail-art{min-height:460px;border-radius:var(--r);background:radial-gradient(circle at 68% 32%,var(--a-soft),transparent 28%),linear-gradient(135deg,var(--p-soft),var(--s-soft));display:grid;place-items:center;overflow:hidden;position:relative}
.ai-detail-art::before{content:"";width:48%;aspect-ratio:1;border-radius:28% 72% 56% 44%;background:linear-gradient(145deg,var(--p),var(--s));box-shadow:32px 28px 0 rgba(255,255,255,.35);transform:rotate(-12deg)}
.ai-detail-panel,.ai-order-panel{padding:26px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}
.ai-price{font-size:28px;font-weight:800;margin:18px 0}.ai-cart-list{padding:22px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}
.ai-cart-item{display:grid;grid-template-columns:76px 1fr auto;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid var(--border)}
.ai-cart-thumb{height:68px;border-radius:14px;background:linear-gradient(135deg,var(--p-soft),var(--s-soft));display:grid;place-items:center;color:var(--p);font-size:22px;font-weight:800}
.ai-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.ai-form-field{display:grid;gap:7px}.ai-form-field.full{grid-column:1/-1}.ai-form-field label{font-size:13px;font-weight:700}.ai-form-field span{height:44px;border:1px solid var(--border);border-radius:12px;background:var(--bg)}
.ai-checkout-layout{grid-template-columns:1.2fr .8fr}.ai-order-panel{position:sticky;top:20px}
.ai-hero-scene{min-height:350px;border-radius:var(--r);padding:24px;background:radial-gradient(circle at 80% 15%,var(--a-soft),transparent 26%),linear-gradient(145deg,var(--p-soft),var(--s-soft));display:flex;align-items:end;overflow:hidden}
.ai-home-hero{padding:40px 0 64px;gap:36px}.ai-home-section{padding:20px 0 40px}.ai-home-section .ai-page-heading{margin-bottom:20px}
.ai-hero-product{width:100%;padding:22px;border:1px solid rgba(255,255,255,.7);border-radius:18px;background:rgba(255,255,255,.76);backdrop-filter:blur(10px);box-shadow:0 24px 50px rgba(18,24,40,.12)}
.ai-hero-product small{color:var(--p);font-weight:800;text-transform:uppercase;letter-spacing:.08em}.ai-hero-product h3{font-size:24px;margin:10px 0}
.ai-generated-section{padding:28px 0 58px}.ai-section-intro{display:flex;align-items:end;justify-content:space-between;gap:28px;margin-bottom:24px}.ai-section-intro h2{font-size:clamp(24px,3vw,36px);margin:8px 0 0}.ai-section-intro>p{max-width:430px;color:var(--muted)}
.ai-content-grid.ai-catalog-layout{max-width:none;grid-template-columns:repeat(3,minmax(0,1fr));margin:0}.ai-content-card{overflow:hidden;padding:12px}.ai-content-card-copy{padding:4px 6px 8px}.ai-content-card-copy h3{font-size:19px;margin:10px 0 6px}.ai-content-card-copy>p,.ai-editorial-feature p,.ai-split-feature p,.ai-workspace-rail p{color:var(--muted);line-height:1.65}.ai-content-card .mk-btn{margin-top:8px}
.visual-paper{background:linear-gradient(135deg,#efe4cf,var(--p-soft) 54%,#dfe9de);border-radius:4px 42px 4px 42px}.visual-paper .ai-art-shape{border-radius:4px;transform:rotate(-7deg)}
.visual-collage{background:linear-gradient(145deg,var(--s-soft),var(--a-soft));border-radius:30px 5px 30px 5px}.visual-collage .ai-art-shape{border-radius:4px;transform:rotate(9deg);box-shadow:22px 16px 0 var(--p),42px 31px 0 rgba(255,255,255,.65)}
.visual-geometry{background:radial-gradient(circle at 18% 22%,var(--a-soft) 0 8%,transparent 8.5%),linear-gradient(125deg,var(--p-soft),var(--s-soft))}.visual-geometry .ai-art-shape{clip-path:polygon(50% 0,100% 100%,0 100%);border-radius:0;transform:rotate(12deg)}
.visual-product_stage{background:linear-gradient(180deg,var(--surface),var(--p-soft));border-bottom:8px solid var(--s-soft)}.visual-product_stage .ai-art-shape{height:70%;border-radius:45% 45% 18px 18px;transform:translateY(-8px);box-shadow:0 24px 22px -14px var(--tx)}
.visual-interface{background:repeating-linear-gradient(0deg,transparent 0 22px,rgba(80,70,120,.08) 23px 24px),linear-gradient(135deg,var(--p-soft),var(--surface))}.visual-interface .ai-art-shape{width:52%;height:40%;border-radius:12px;transform:rotate(0);box-shadow:12px 12px 0 var(--s-soft),-12px -12px 0 var(--a-soft)}
.ai-art-orbit{position:absolute;width:68%;aspect-ratio:1;border:1px solid color-mix(in srgb,var(--p) 35%,transparent);border-radius:50%;transform:rotate(-24deg) scaleY(.48)}
.ai-editorial-layout{display:grid;grid-template-columns:1.2fr .8fr;gap:22px}.ai-editorial-feature{display:grid;align-content:start;gap:16px;padding:14px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}.ai-editorial-feature .ai-content-visual{height:310px}.ai-editorial-feature>div:last-child{padding:10px}.ai-editorial-feature h2,.ai-split-feature h2{font-size:28px;margin:10px 0}.ai-editorial-list{display:grid;gap:14px}.ai-editorial-row{display:grid;grid-template-columns:36px 1fr;gap:8px;align-items:start}.ai-editorial-index{font-weight:800;color:var(--p);padding-top:20px}.ai-editorial-row .ai-content-visual{height:110px}.ai-editorial-row .ai-content-card-copy{padding:0 4px 8px}
.ai-bento-layout{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(190px,auto);gap:16px}.ai-bento-item{min-width:0}.ai-bento-item.item-1{grid-column:span 2;grid-row:span 2}.ai-bento-item.item-1 .ai-content-visual{height:290px}.ai-bento-item.item-2{grid-column:span 2}.ai-bento-item.item-2 .ai-content-visual{height:115px}.ai-bento-item.item-3,.ai-bento-item.item-4{grid-column:span 2}.ai-bento-item.item-3 .ai-content-visual,.ai-bento-item.item-4 .ai-content-visual{height:120px}
.ai-workspace-layout{display:grid;grid-template-columns:minmax(190px,.65fr) 1.35fr;gap:18px;padding:18px;border:1px solid var(--border);border-radius:var(--r);background:var(--surface)}.ai-workspace-rail{display:flex;flex-direction:column;align-items:start;gap:16px;padding:22px;border-radius:calc(var(--r) - 6px);background:var(--card)}.ai-workspace-rail strong{font-size:24px}.ai-workspace-mark{margin-top:auto;color:var(--p);font-size:13px;font-weight:700}.ai-workspace-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.ai-workspace-tile .ai-content-visual{height:125px}
.ai-split-layout{display:grid;grid-template-columns:1.25fr .75fr;gap:18px;align-items:stretch}.ai-split-feature{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:center;padding:16px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}.ai-split-feature .ai-content-visual{height:100%;min-height:300px}.ai-split-side{display:grid;gap:14px}.ai-split-side .ai-content-visual{height:105px}.ai-split-side .ai-content-card-copy>p{display:none}
.ai-home-hero{display:grid;grid-template-columns:1fr 1fr;align-items:center}.ai-home-copy{max-width:560px}.ai-home-copy h1{font-size:clamp(38px,5.5vw,68px);line-height:1.02;letter-spacing:-.045em;margin:18px 0}.ai-home-copy .lead{max-width:510px;color:var(--muted);font-size:18px;line-height:1.6}.ai-home-note{display:block;margin-top:26px;color:var(--muted);font-size:13px}.ai-home-art{position:relative;min-height:360px;display:grid;place-items:center}.ai-home-art>.ai-content-visual{width:78%;height:300px;transform:rotate(3deg)}.ai-home-art .ai-hero-product{position:absolute;width:min(72%,340px);right:0;bottom:0}.ai-home-hero.layout-editorial .ai-home-art{transform:translateY(28px)}.ai-home-hero.layout-bento .ai-home-art>.ai-content-visual{width:100%;height:340px;border-radius:50% 8px 50% 8px}.ai-home-hero.layout-workspace .ai-home-art>.ai-content-visual{border-radius:16px;transform:rotate(0)}.ai-home-hero.layout-catalog .ai-home-art>.ai-content-visual{width:68%;height:280px;border-radius:50%}
.ai-detail-art .ai-content-visual{width:88%;height:360px}.ai-detail-art::before{display:none}.ai-detail-notes{display:grid;gap:10px;margin:22px 0}.ai-detail-notes>div{padding:14px;border-radius:14px;background:var(--surface)}.ai-detail-notes strong{display:block;margin:6px 0}.ai-detail-notes p{margin:0;color:var(--muted)}.ai-profile-layout{display:grid;grid-template-columns:.8fr 1.2fr;gap:24px;padding:24px;border:1px solid var(--border);border-radius:var(--r);background:var(--card)}
.ai-prototype-wrap{width:100%;min-width:0;background:var(--bg);color:var(--tx)}
.ai-prototype-nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 20px;border-bottom:1px solid var(--border);background:var(--card)}
.ai-prototype-nav a{display:inline-flex;padding:8px 13px;border-radius:999px;color:var(--muted);font-size:13px;font-weight:600;text-decoration:none}
.ai-prototype-nav a[aria-current="page"]{background:var(--p);color:var(--on-p)}
.ai-generated-frame{display:block;width:100%;height:1040px;border:0;background:var(--bg);border-radius:var(--r)}
.proto-form{display:grid;gap:14px;margin-top:20px}
.proto-form label{display:grid;gap:6px;font-size:13px;font-weight:600}
.proto-form input{padding:12px;border:1px solid var(--border);border-radius:var(--r);background:var(--bg)}
.prototype-pages{display:flex;gap:8px;overflow:auto;padding:4px 0;}
.prototype-pages button{flex:none;border:1px solid var(--line);border-radius:999px;padding:8px 14px;background:var(--card);color:var(--ink-2);font-weight:700;font-size:13px;cursor:pointer}
.prototype-pages button.active{background:var(--brand);border-color:var(--brand);color:#fff}
@container (max-width:900px){
  .mk-links,.mk-search{display:none}
  .mk-hero,.mk-banner,.mk-feat,.mk-blog,.mk-news,.mk-charts{grid-template-columns:1fr}
  .mk-hero{padding:56px 0;gap:40px}
  .mk-g3,.mk-g4,.mk-kpi{grid-template-columns:repeat(2,1fr)}
  .proto-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ai-content-grid,.ai-workspace-list{grid-template-columns:1fr}
  .ai-section-intro,.ai-editorial-layout,.ai-workspace-layout,.ai-split-layout,.ai-split-feature,.ai-home-hero,.ai-profile-layout{grid-template-columns:1fr;display:grid}
  .ai-section-intro{align-items:start}.ai-content-grid.ai-catalog-layout{grid-template-columns:repeat(2,minmax(0,1fr))}.ai-bento-layout{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:auto}.ai-bento-item.item-1,.ai-bento-item.item-2,.ai-bento-item.item-3,.ai-bento-item.item-4{grid-column:span 1;grid-row:auto}.ai-bento-item.item-1 .ai-content-visual{height:170px}.ai-home-art{min-height:300px}.ai-home-art>.ai-content-visual{height:260px}.ai-editorial-feature .ai-content-visual{height:220px}.ai-split-feature .ai-content-visual{min-height:220px}
  .ai-detail-layout,.ai-checkout-layout,.ai-cart-layout{grid-template-columns:1fr}
  .ai-page-heading{display:block}.ai-order-panel{position:static}
  .mk-app{grid-template-columns:1fr}
  .mk-aside{display:none}
  .mk-price.hot{transform:none}
  .mk-port h1{font-size:52px}
  .mk-edu-cover{min-height:500px;padding:48px 28px}
  .mk-edu-split,.mk-edu-editorial{grid-template-columns:1fr;gap:36px}
  .mk-edu-photo>.mk-img{height:330px}
  .mk-edu-editorial-image{min-height:340px}
  .mk-edu-library-cta{align-items:flex-start;flex-direction:column;padding:28px}
  .mk-svc{flex-wrap:wrap}
  .mk-svc p{flex-basis:100%;padding-left:58px}
}
@container (max-width:560px){
  .mk .w{padding:0 18px}
  .mk-nav{padding:14px 18px}
  .mk-navr .mk-btn.ghost{display:none}
  .mk-g2,.mk-g3,.mk-g4{grid-template-columns:1fr}
  .ai-content-grid.ai-catalog-layout,.ai-bento-layout,.ai-workspace-cards{grid-template-columns:1fr}.ai-bento-item.item-1,.ai-bento-item.item-2,.ai-bento-item.item-3,.ai-bento-item.item-4{grid-column:auto}.ai-home-art{min-height:250px}.ai-home-art>.ai-content-visual{height:220px}.ai-cart-item{grid-template-columns:56px 1fr}.ai-cart-item .mk-btn{grid-column:2}
  .mk-kpi{grid-template-columns:1fr 1fr;gap:10px}
  .mk-hero h1{font-size:36px}
  .mk-banner{padding:28px}
  .mk-banner h1,.mk-feat h1{font-size:32px}
  .mk-head h2,.mk-cta h2{font-size:28px}
  .mk-port h1{font-size:38px}
  .mk-sec{padding:56px 0}
  .mk-cta{padding:38px 22px}
  .mk-news{padding:28px}
  .mk-float.f1{left:8px}.mk-float.f2{right:8px}
  .mk-amain{padding:18px}
  .mk-table th:nth-child(3),.mk-table td:nth-child(3){display:none}
  .proto-main{padding:38px 18px 54px;min-height:520px}
  .proto-heading h1{font-size:32px}
  .proto-grid{grid-template-columns:1fr}
  .ai-course-row{grid-template-columns:42px 1fr}.ai-course-row .mk-btn{grid-column:2}
  .ai-article-row{grid-template-columns:1fr}.ai-article-visual{height:150px}
  .ai-page{padding:34px 18px 54px}.ai-page-heading h1{font-size:32px}.ai-form-grid{grid-template-columns:1fr}.ai-form-field.full{grid-column:auto}
  .ai-cart-item{grid-template-columns:60px 1fr}.ai-cart-item strong{grid-column:2}.ai-detail-art{min-height:300px}
  .proto-detail-grid{grid-template-columns:1fr}
  .mk-foot{padding:30px 18px}
}
.mk-template-flat .mk-logo i,.mk-template-flat .mk-author i,.mk-template-flat .mk-port .hey i{background-image:none;background-color:var(--p)}
.mk-template-flat .mk-edu-library-cta{background:var(--p-soft)}
.mk-template-flat .mk-edu-cover>.mk-img{background-image:url('https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1800&q=85');filter:brightness(.56)}
.mk-template-flat .mk-port h1 em{background:none;-webkit-text-fill-color:currentColor;color:var(--p)}
`;

/* ---------- Shared fragments ---------- */
const mkIcon = n => icon(n);
const esc = s => escapeHtml(s);

function mkBrandLogo(brand, logo) {
  const validLogo = typeof logo === 'string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo);
  return `<a class="mk-logo">${validLogo ? `<img src="${esc(logo)}" alt="">` : '<i></i>'}${esc(brand)}</a>`;
}
function mkNav(brand, links, right, logo) {
  return `<header class="mk-nav">${mkBrandLogo(brand, logo)}
  <nav class="mk-links">${links.map(l => `<a>${l}</a>`).join('')}</nav>
  <div class="mk-navr">${right}</div></header>`;
}
function mkFoot(brand, logo) {
  return `<footer class="mk-foot">${mkBrandLogo(brand, logo)}
  <nav><a>Tentang</a><a>Karier</a><a>Bantuan</a><a>Privasi</a></nav>
  <span>© ${new Date().getFullYear()} ${esc(brand)}. Hak cipta dilindungi.</span></footer>`;
}
window.UIGenesisPrototypeUtils = {
  esc,
  products: [['Produk pilihan', 'Rp125.000'], ['Favorit pelanggan', 'Rp189.000'], ['Koleksi terbaru', 'Rp249.000']],
  go(st, name, label, className = 'mk-btn') {
    const pages = st.application?.pages?.length ? st.application.pages : ['Home'];
    if (!pages.includes(name)) return '';
    const target = name;
    return `<a href="#" class="${className}" data-proto-goto="${esc(target)}">${label}</a>`;
  },
  frame(st, content) {
    const brand = st.brand || 'Aplikasi Baru';
    const pages = st.application?.pages?.length ? st.application.pages : ['Home'];
    const cart = pages.includes('Cart') ? this.go(st, 'Cart', 'Keranjang', 'mk-btn ghost sm') : '';
    const header = `<header class="mk-nav">${mkBrandLogo(brand, st.logo)}<nav class="mk-links">${pages.slice(0, 5).map(page => `<a href="#" data-proto-goto="${esc(page)}">${esc(page)}</a>`).join('')}</nav><div class="mk-navr">${cart}</div></header>`;
    return `${header}${content}${mkFoot(brand, st.logo)}`;
  }
};

/* ---------- Templates ---------- */
const TEMPLATES = {
  landing: {
    label: 'Landing Page', icon: 'rocket', url: 'beranda',
    render: (b, st = {}) => `
${mkNav(b, ['Produk', 'Fitur', 'Harga', 'Blog'], '<a class="mk-btn ghost sm">Masuk</a><a class="mk-btn sm">Mulai Gratis</a>', st.logo)}
<section class="w mk-hero">
  <div>
    <span class="mk-badge"><i></i>Versi 2.0 telah hadir</span>
    <h1>Bangun bisnis lebih cepat bersama <em>${esc(b)}</em></h1>
    <p class="lead">Platform all-in-one untuk mengelola tim, proyek, dan pelanggan Anda — semua dalam satu tempat yang rapi dan intuitif.</p>
    <div class="mk-row"><a class="mk-btn">Coba Gratis 14 Hari</a><a class="mk-btn ghost">Lihat Demo</a></div>
    <div class="mk-stats"><div><strong>12rb+</strong><span>Tim aktif</span></div><div><strong>98%</strong><span>Kepuasan</span></div><div><strong>4.9/5</strong><span>Rating</span></div></div>
  </div>
  <div class="mk-visual">
    <div class="mk-img photo-office"></div>
    <div class="mk-float f1"><div class="dot">${mkIcon('chart')}</div><div><b>+128%</b>Pertumbuhan</div></div>
    <div class="mk-float f2"><div class="dot" style="background:var(--s);color:var(--on-s)">${mkIcon('user')}</div><div><b>2.4rb</b>Pengguna baru</div></div>
  </div>
</section>
<div class="w"><div class="mk-logos"><span>Arunika</span><span>Bumiraya</span><span>Kalpa</span><span>Nirmala</span><span>Sagara</span></div></div>
<section class="mk-sec"><div class="w">
  <div class="mk-head"><span class="eb">Fitur</span><h2>Semua yang Anda butuhkan</h2><p>Alat yang dirancang untuk membantu tim bekerja lebih fokus dan produktif.</p></div>
  <div class="mk-g3">
    <div class="mk-card"><div class="mk-ic">${mkIcon('sparkles')}</div><h3>Otomasi Cerdas</h3><p>Hemat waktu dengan alur kerja otomatis yang menyesuaikan kebiasaan tim.</p></div>
    <div class="mk-card"><div class="mk-ic s">${mkIcon('chart')}</div><h3>Analitik Real-time</h3><p>Pantau performa bisnis lewat dashboard yang selalu terbarui.</p></div>
    <div class="mk-card"><div class="mk-ic a">${mkIcon('lock')}</div><h3>Keamanan Terjamin</h3><p>Enkripsi end-to-end dan kontrol akses berlapis untuk data Anda.</p></div>
  </div>
</div></section>
<section class="mk-sec alt"><div class="w">
  <div class="mk-head"><span class="eb">Harga</span><h2>Paket yang transparan</h2><p>Mulai gratis, upgrade kapan saja sesuai kebutuhan.</p></div>
  <div class="mk-g3">
    <div class="mk-card mk-price"><div><h3>Starter</h3><p class="mk-muted">Untuk individu</p></div><div class="amt">Rp0<small>/bulan</small></div><ul><li>3 proyek</li><li>1 GB penyimpanan</li><li>Dukungan email</li></ul><a class="mk-btn ghost">Pilih Paket</a></div>
    <div class="mk-card mk-price hot"><div><h3>Pro</h3><p>Paling populer</p></div><div class="amt">Rp149rb<small>/bulan</small></div><ul><li>Proyek tanpa batas</li><li>50 GB penyimpanan</li><li>Analitik lanjutan</li></ul><a class="mk-btn">Pilih Paket</a></div>
    <div class="mk-card mk-price"><div><h3>Bisnis</h3><p class="mk-muted">Untuk perusahaan</p></div><div class="amt">Rp499rb<small>/bulan</small></div><ul><li>SSO &amp; audit log</li><li>Penyimpanan 1 TB</li><li>Manajer akun</li></ul><a class="mk-btn ghost">Hubungi Sales</a></div>
  </div>
</div></section>
<section class="mk-sec"><div class="w"><div class="mk-cta"><h2>Siap memulai perjalanan Anda?</h2><p>Bergabung dengan ribuan tim yang sudah tumbuh bersama ${esc(b)}.</p><a class="mk-btn">Daftar Sekarang</a></div></div></section>
${mkFoot(b, st.logo)}`
  },

  ecommerce: {
    label: 'E-Commerce', icon: 'cart', url: 'toko',
    render: (b, st = {}) => {
      const products = [
        ['Kemeja Linen', '289.000', '359.000', 'Baru', ''], ['Sneakers Urban', '649.000', '', '', 'v2'],
        ['Tas Kanvas', '199.000', '249.000', '-20%', 'v3'], ['Jam Minimalis', '899.000', '', '', 'v4'],
        ['Hoodie Basic', '329.000', '', 'Laris', 'v2'], ['Topi Bucket', '119.000', '', '', ''],
        ['Kacamata Retro', '259.000', '299.000', '', 'v4'], ['Tumbler Steel', '149.000', '', 'Baru', 'v3']
      ];
      return `
<div class="mk-promo">Gratis ongkir untuk pembelian di atas Rp250rb — gunakan kode <b>HEMAT25</b></div>
${mkNav(b, ['Pria', 'Wanita', 'Aksesoris', 'Promo'], `<div class="mk-search">${mkIcon('search')}Cari produk…</div><a class="mk-iconbtn">${mkIcon('user')}</a><a class="mk-iconbtn">${mkIcon('cart')}<sup>3</sup></a>`, st.logo)}
<div class="w">
  <section class="mk-banner">
    <div><span class="mk-badge"><i></i>Koleksi Musim Ini</span><h1>Gaya baru, cerita baru.</h1><p class="mk-muted">Diskon hingga 40% untuk koleksi pilihan. Hanya minggu ini.</p><div class="mk-row" style="margin-top:24px"><a class="mk-btn">Belanja Sekarang</a><a class="mk-btn ghost">Lihat Katalog</a></div></div>
    <div class="mk-img photo-fashion"></div>
  </section>
  <div class="mk-cats"><span>Semua</span><span>Atasan</span><span>Sepatu</span><span>Tas</span><span>Jam Tangan</span><span>Aksesoris</span></div>
  <div class="mk-g4">${products.map(([n, p, o, t, v]) => `
    <div class="mk-prod"><div class="mk-img ${v}">${t ? `<span class="tag">${t}</span>` : ''}</div><h4>${n}</h4>
    <div class="mk-stars">★★★★★<span>(${(n.length * 7) % 90 + 12})</span></div>
    <div class="meta"><div><span class="price">Rp${p}</span>${o ? `<span class="old">Rp${o}</span>` : ''}</div><a class="mk-add">${mkIcon('plus')}</a></div></div>`).join('')}
  </div>
  <section class="mk-sec" style="padding-bottom:70px"><div class="mk-news"><div><h3>Dapatkan diskon 15%</h3><p>Langganan newsletter untuk promo eksklusif dan rilis terbaru.</p></div><div class="mk-row"><input class="mk-input" placeholder="Alamat email Anda"><a class="mk-btn acc">Langganan</a></div></div></section>
</div>
${mkFoot(b, st.logo)}`;
    }
  },

  blog: {
    label: 'Blog', icon: 'pen', url: 'blog',
    render: (b, st = {}) => {
      const posts = [
        ['Desain', '7 Prinsip Tipografi untuk Antarmuka Modern', 'Panduan praktis memilih dan memadukan huruf agar konten mudah dibaca.', ''],
        ['Produk', 'Cara Menyusun Roadmap yang Disukai Tim', 'Pelajari teknik prioritas yang membuat semua orang selaras.', 'v2'],
        ['Kode', 'CSS Container Query: Kapan Harus Dipakai?', 'Membuat komponen benar-benar responsif tanpa media query.', 'v3'],
        ['Karier', 'Membangun Portofolio Desainer yang Menonjol', 'Tips dari perekrut tentang apa yang benar-benar mereka cari.', 'v4']
      ];
      return `
${mkNav(b, ['Terbaru', 'Desain', 'Teknologi', 'Karier'], '<a class="mk-btn sm">Berlangganan</a>', st.logo)}
<div class="w">
  <section class="mk-feat">
    <div class="mk-img photo-office"></div>
    <div><span class="mk-chip">Pilihan Editor</span><h1>Masa depan desain: kolaborasi manusia dan AI</h1><p class="mk-muted">Bagaimana alat generatif mengubah cara kita mengeksplorasi ide, tanpa menggantikan intuisi seorang desainer.</p>
    <div class="mk-author"><i></i><div><b>Rani Prameswari</b><span class="mk-muted">9 Nov 2026 · 8 menit baca</span></div></div></div>
  </section>
  <div class="mk-blog">
    <div class="mk-g2">${posts.map(([c, t, d, v]) => `<article class="mk-post"><div class="mk-img ${v}"></div><span class="mk-chip">${c}</span><h3>${t}</h3><p>${d}</p><div class="by">Oleh Tim ${esc(b)} · 5 menit baca</div></article>`).join('')}</div>
    <aside class="mk-side">
      <div class="mk-card"><h4>Kategori</h4><ul class="mk-list"><li>Desain <span>24</span></li><li>Teknologi <span>18</span></li><li>Produk <span>12</span></li><li>Karier <span>9</span></li></ul></div>
      <div class="mk-card"><h4>Tag Populer</h4><div class="mk-tagcloud"><span class="mk-chip">UI</span><span class="mk-chip">UX</span><span class="mk-chip">Figma</span><span class="mk-chip">CSS</span><span class="mk-chip">Riset</span><span class="mk-chip">AI</span></div></div>
      <div class="mk-card" style="background:var(--p);color:var(--on-p);border-color:var(--p)"><h4>Newsletter Mingguan</h4><p style="color:inherit;opacity:.85;margin-bottom:14px">Artikel terbaik langsung ke inbox Anda.</p><a class="mk-btn" style="background:var(--on-p);color:var(--p);border-color:var(--on-p);width:100%">Gabung Gratis</a></div>
    </aside>
  </div>
</div>
${mkFoot(b, st.logo)}`;
    }
  },

  portfolio: {
    label: 'Portofolio', icon: 'user', url: 'karya',
    render: (b, st = {}) => `
${mkNav(b, ['Karya', 'Layanan', 'Tentang', 'Kontak'], '<a class="mk-btn sm">Hubungi Saya</a>', st.logo)}
<section class="w mk-port">
  <div class="hey"><i></i><div><b>Halo, saya ${esc(b)} 👋</b><div class="mk-muted">Product Designer · Bandung, Indonesia</div></div></div>
  <h1>Saya merancang <em>pengalaman digital</em> yang sederhana dan bermakna.</h1>
  <p class="lead">8 tahun membantu startup dan brand membangun produk yang dicintai pengguna — dari riset hingga peluncuran.</p>
  <div class="mk-row" style="margin-top:32px"><a class="mk-btn">Lihat Karya</a><a class="mk-btn ghost">Unduh CV</a><span class="mk-chip">● Tersedia untuk proyek baru</span></div>
</section>
<section class="w" style="padding-bottom:40px"><div class="mk-g2">
  <div class="mk-work"><div class="mk-img photo-office"></div><div class="row"><h3>Aplikasi Bank Digital</h3><span class="yr">2026</span></div><p class="mk-muted">Riset UX, Desain UI</p></div>
  <div class="mk-work"><div class="mk-img v2 photo-classroom"></div><div class="row"><h3>Platform Edukasi</h3><span class="yr">2025</span></div><p class="mk-muted">Design System</p></div>
  <div class="mk-work"><div class="mk-img v3 photo-cafe"></div><div class="row"><h3>Brand Kopi Lokal</h3><span class="yr">2025</span></div><p class="mk-muted">Branding, Website</p></div>
  <div class="mk-work"><div class="mk-img v4 photo-fashion"></div><div class="row"><h3>Dashboard Logistik</h3><span class="yr">2024</span></div><p class="mk-muted">Product Design</p></div>
</div></section>
<section class="mk-sec"><div class="w">
  <div class="mk-svc"><span class="n">01</span><h3>Desain Produk</h3><p>Merancang alur dan antarmuka aplikasi web &amp; mobile yang berpusat pada pengguna.</p></div>
  <div class="mk-svc"><span class="n">02</span><h3>Design System</h3><p>Membangun komponen dan pedoman agar tim bisa bergerak cepat dan konsisten.</p></div>
  <div class="mk-svc"><span class="n">03</span><h3>Branding &amp; Web</h3><p>Identitas visual dan website yang menyampaikan cerita brand dengan jelas.</p></div>
</div></section>
<section class="w" style="padding-bottom:80px"><div class="mk-cta"><h2>Punya ide proyek? Mari ngobrol.</h2><p>Saya biasanya membalas dalam 24 jam.</p><a class="mk-btn">halo@${esc(b.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'studio')}.id</a></div></section>
${mkFoot(b, st.logo)}`
  },

  saas: {
    label: 'Dashboard App', icon: 'layout', url: 'app/dashboard',
    render: (b, st = {}) => {
      const bars = [42, 58, 46, 72, 64, 88, 76, 94, 70, 82, 60, 78];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const rows = [['Andi Wijaya', 'Paket Pro', 'Rp149.000', 'ok', 'Lunas'], ['Siti Rahma', 'Paket Bisnis', 'Rp499.000', 'ok', 'Lunas'], ['Budi Santoso', 'Paket Pro', 'Rp149.000', 'pd', 'Tertunda'], ['Dewi Lestari', 'Paket Starter', 'Rp0', 'ok', 'Aktif']];
      return `
<div class="mk-app">
  <aside class="mk-aside">${mkBrandLogo(b, st.logo)}
    <nav><a class="on">${mkIcon('home')}Ringkasan</a><a>${mkIcon('chart')}Analitik</a><a>${mkIcon('user')}Pelanggan</a><a>${mkIcon('folder')}Proyek</a><a>${mkIcon('mail')}Pesan</a><a>${mkIcon('gear')}Pengaturan</a></nav>
    <div class="up"><b>Upgrade ke Pro</b><span class="mk-muted">Buka semua fitur analitik.</span><div style="margin-top:12px"><a class="mk-btn sm">Upgrade</a></div></div>
  </aside>
  <main class="mk-amain">
    <div class="mk-atop"><div><h2>Selamat pagi, Rani 👋</h2><span class="mk-muted">Berikut ringkasan performa bisnis Anda hari ini.</span></div><div class="mk-row"><a class="mk-iconbtn">${mkIcon('bell')}<sup>2</sup></a><a class="mk-btn sm">${mkIcon('plus')}Laporan</a></div></div>
    <div class="mk-kpi">
      <div class="mk-card"><span>Pendapatan</span><strong>Rp84,2jt</strong><em>▲ 12,4%</em></div>
      <div class="mk-card"><span>Pengguna Aktif</span><strong>8.429</strong><em>▲ 8,1%</em></div>
      <div class="mk-card"><span>Konversi</span><strong>4,62%</strong><em class="dn">▼ 0,8%</em></div>
      <div class="mk-card"><span>Tiket Terbuka</span><strong>23</strong><em>▲ 3 baru</em></div>
    </div>
    <div class="mk-charts">
      <div class="mk-card"><div class="mk-atop"><h3>Pendapatan Bulanan</h3><span class="mk-chip">2026</span></div><div class="mk-bars">${bars.map((v, i) => `<div class="${i === 7 ? 'hi' : ''}"><i style="height:${v}%"></i>${months[i]}</div>`).join('')}</div></div>
      <div class="mk-card"><h3>Sumber Trafik</h3><div class="mk-donut"></div><div class="mk-legend"><div><i style="background:var(--p)"></i>Organik<b>46%</b></div><div><i style="background:var(--s)"></i>Sosial<b>28%</b></div><div><i style="background:var(--a)"></i>Iklan<b>16%</b></div></div></div>
    </div>
    <div class="mk-card"><div class="mk-atop" style="margin-bottom:8px"><h3>Transaksi Terbaru</h3><a class="mk-btn ghost sm">Lihat Semua</a></div>
      <table class="mk-table"><thead><tr><th>Pelanggan</th><th>Paket</th><th>Jumlah</th><th>Status</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><div class="u"><i></i>${r[0]}</div></td><td>${r[1]}</td><td>${r[2]}</td><td><span class="mk-st ${r[3]}">${r[4]}</span></td></tr>`).join('')}
      </tbody></table></div>
  </main>
</div>`;
    }
  },

  cafe: {
    label: 'Kafe & Kuliner', icon: 'cart', url: 'menu',
    render: (b, st = {}) => `
${mkNav(b, ['Menu', 'Cerita Kami', 'Lokasi', 'Kontak'], '<a class="mk-btn sm">Pesan Meja</a>', st.logo)}
<div class="w">
  <section class="mk-banner"><div><span class="mk-badge"><i></i>Diseduh segar setiap hari</span><h1>Tempat singgah untuk rasa yang istimewa.</h1><p class="mk-muted">Nikmati kopi pilihan dan hidangan rumahan di suasana yang nyaman.</p><div class="mk-row" style="margin-top:24px"><a class="mk-btn">Lihat Menu</a><a class="mk-btn ghost">Temukan Lokasi</a></div></div><div class="mk-img v3 photo-cafe"></div></section>
  <div class="mk-head" style="padding:42px 0 20px"><span class="eb">Menu favorit</span><h2>Diracik dengan sepenuh hati</h2></div>
  <div class="mk-g3"><article class="mk-card"><div class="mk-img photo-cafe"></div><span class="mk-chip">Kopi</span><h3>Es Kopi Gula Aren</h3><p class="mk-muted">Espresso, susu segar, gula aren.</p><strong>Rp28.000</strong></article><article class="mk-card"><div class="mk-img v2 photo-cafe"></div><span class="mk-chip">Non-kopi</span><h3>Matcha Cream</h3><p class="mk-muted">Matcha pilihan dengan krim lembut.</p><strong>Rp32.000</strong></article><article class="mk-card"><div class="mk-img v4 photo-cafe"></div><span class="mk-chip">Pastry</span><h3>Croissant Butter</h3><p class="mk-muted">Dipanggang segar setiap pagi.</p><strong>Rp24.000</strong></article></div>
  <section class="mk-sec"><div class="mk-cta"><h2>Temukan meja favorit Anda</h2><p>Kami tunggu kunjungan Anda hari ini.</p><a class="mk-btn">Pesan Meja</a></div></section>
</div>${mkFoot(b, st.logo)}`
  },

  course: {
    label: 'Kursus Online', icon: 'pen', url: 'kelas',
    render: (b, st = {}) => `
${mkNav(b, ['Kelas', 'Jalur Belajar', 'Mentor', 'Tentang'], '<a class="mk-btn sm">Mulai Belajar</a>', st.logo)}
<section class="w mk-hero"><div><span class="mk-badge"><i></i>Belajar sesuai ritmemu</span><h1>Tambah keterampilan, buka peluang baru.</h1><p class="lead">Kelas praktis bersama mentor berpengalaman, dirancang untuk langsung diterapkan.</p><div class="mk-row"><a class="mk-btn">Jelajahi Kelas</a><a class="mk-btn ghost">Lihat Cara Kerja</a></div><div class="mk-stats"><div><strong>120+</strong><span>Kelas pilihan</span></div><div><strong>35rb</strong><span>Peserta belajar</span></div><div><strong>4.9/5</strong><span>Ulasan peserta</span></div></div></div><div class="mk-visual"><div class="mk-img v2 photo-classroom"></div></div></section>
<section class="mk-sec alt"><div class="w"><div class="mk-head"><span class="eb">Pilihan minggu ini</span><h2>Mulai dari kelas yang tepat</h2><p>Materi terarah untuk membantumu berkembang.</p></div><div class="mk-g3"><article class="mk-card"><div class="mk-img photo-classroom"></div><span class="mk-chip">Desain</span><h3>UI Design dari Dasar</h3><p class="mk-muted">12 materi · 4,8 ★</p><strong>Rp189.000</strong></article><article class="mk-card"><div class="mk-img v3 photo-office"></div><span class="mk-chip">Bisnis</span><h3>Bangun Brand Digital</h3><p class="mk-muted">8 materi · 4,9 ★</p><strong>Rp149.000</strong></article><article class="mk-card"><div class="mk-img v4 photo-cafe"></div><span class="mk-chip">Teknologi</span><h3>Dasar Web Modern</h3><p class="mk-muted">16 materi · 4,9 ★</p><strong>Rp219.000</strong></article></div></div></section>
${mkFoot(b, st.logo)}`
  },

  academy: {
    label: 'Akademi & Sekolah', icon: 'book', url: 'akademi',
    colors: { primary: '#d64d70', secondary: '#e6a65b', accent: '#f2d27e', background: '#2a111b', text: '#fff5ec' },
    render: (b, st = {}) => `
<div class="mk-edu-page mk-edu-dark">
${mkNav(b, ['Program', 'Pengajar', 'Cerita Alumni', 'Tentang'], '<a class="mk-btn sm">Daftar Sekarang</a>', st.logo)}
<section class="mk-edu-cover"><div class="mk-img photo-classroom"></div><div class="mk-edu-copy"><span class="mk-chip">Penerimaan peserta baru</span><h1>Belajar hari ini. Buka peluang esok.</h1><p>Program belajar terarah, mentor berpengalaman, dan komunitas yang selalu mendukung.</p><div class="mk-row"><a class="mk-btn">Jelajahi Program</a><a class="mk-btn ghost">Lihat Jadwal</a></div><div class="mk-edu-proof"><span><b>12 rb+</b> alumni</span><span><b>40+</b> program</span><span><b>4,9/5</b> kepuasan</span></div></div></section>
<section class="w mk-edu-section"><div class="mk-head"><span class="eb">Belajar bersama kami</span><h2>Program unggulan</h2><p>Pilih jalur belajar yang sesuai dengan tujuanmu.</p></div><div class="mk-g3"><article class="mk-card"><div class="mk-img photo-classroom"></div><span class="mk-chip">12 minggu</span><h3>Persiapan Akademik</h3><p>Kelas terstruktur dengan tutor dan latihan mingguan.</p><a class="mk-btn ghost">Lihat program</a></article><article class="mk-card"><div class="mk-img photo-office"></div><span class="mk-chip">8 minggu</span><h3>Keterampilan Digital</h3><p>Bangun kemampuan praktis untuk dunia kerja.</p><a class="mk-btn ghost">Lihat program</a></article><article class="mk-card"><div class="mk-img photo-cafe"></div><span class="mk-chip">6 minggu</span><h3>Bahasa &amp; Komunikasi</h3><p>Belajar lebih percaya diri melalui praktik langsung.</p><a class="mk-btn ghost">Lihat program</a></article></div></section>
<section class="w"><div class="mk-cta"><h2>Temukan cara belajar yang cocok untukmu</h2><p>Tim kami siap membantu memilih program.</p><a class="mk-btn">Konsultasi Gratis</a></div></section>
</div>`
  },

  classroom: {
    label: 'Kelas Interaktif', icon: 'layout', url: 'kelas-interaktif',
    colors: { primary: '#5156a5', secondary: '#e2a85c', accent: '#e16b70', background: '#f7f5ef', text: '#28283b' },
    render: (b, st = {}) => `
<div class="mk-edu-page mk-edu-light">
${mkNav(b, ['Kelas', 'Cara Belajar', 'Pengajar', 'Bantuan'], '<a class="mk-btn sm">Coba Kelas</a>', st.logo)}
<section class="w mk-edu-split"><div class="mk-edu-copy"><span class="mk-badge"><i></i>Belajar jadi lebih seru</span><h1>Ruang belajar yang bikin penasaran.</h1><p class="lead">Kelas interaktif, proyek nyata, dan pengajar yang siap menemani setiap langkah.</p><div class="mk-row"><a class="mk-btn">Lihat Semua Kelas</a><a class="mk-btn ghost">Cara Kerjanya</a></div><div class="mk-edu-proof"><span><b>8.500+</b> siswa aktif</span><span><b>120+</b> kelas</span></div></div><div class="mk-edu-photo"><div class="mk-img photo-classroom"></div><div class="mk-edu-note"><b>Kelas minggu ini</b><span>Desain kreatif untuk pemula</span></div></div></section>
<section class="mk-sec alt"><div class="w"><div class="mk-head"><span class="eb">Pilih minatmu</span><h2>Mulai dari hal yang kamu suka</h2></div><div class="mk-g3"><article class="mk-card"><div class="mk-img photo-office"></div><span class="mk-chip">Kreatif</span><h3>Desain Digital</h3><p>Belajar menyusun ide menjadi karya visual.</p><a class="mk-btn ghost">Jelajahi kelas</a></article><article class="mk-card"><div class="mk-img photo-classroom"></div><span class="mk-chip">Akademik</span><h3>Matematika Seru</h3><p>Pahami konsep lewat latihan dan permainan.</p><a class="mk-btn ghost">Jelajahi kelas</a></article><article class="mk-card"><div class="mk-img photo-travel"></div><span class="mk-chip">Teknologi</span><h3>Kenalan dengan Coding</h3><p>Buat proyek digital pertamamu dari nol.</p><a class="mk-btn ghost">Jelajahi kelas</a></article></div></div></section>
<section class="w" style="padding-bottom:72px"><div class="mk-edu-quote"><p>“Belajar terasa lebih mudah saat kita bisa langsung mencoba.”</p><span>Metode belajar interaktif</span></div></section>
</div>`
  },

  library: {
    label: 'Perpustakaan Digital', icon: 'pen', url: 'perpustakaan',
    colors: { primary: '#6f3447', secondary: '#d2a45d', accent: '#81958a', background: '#fbf7f0', text: '#30262a' },
    render: (b, st = {}) => `
<div class="mk-edu-page mk-edu-library">
${mkNav(b, ['Koleksi', 'Program', 'Ruang Baca', 'Tentang'], '<a class="mk-btn sm">Jadi Anggota</a>', st.logo)}
<section class="w mk-edu-editorial"><div class="mk-edu-editorial-image"><div class="mk-img photo-classroom"></div><span>Tempat ide tumbuh</span></div><div class="mk-edu-copy"><span class="mk-chip">Perpustakaan &amp; ruang belajar</span><h1>Temukan cerita. Temukan kemungkinan.</h1><p class="lead">Ruang yang nyaman untuk membaca, belajar, dan bertemu dengan gagasan baru.</p><div class="mk-row"><a class="mk-btn">Jelajahi Koleksi</a><a class="mk-btn ghost">Kunjungi Ruang Baca</a></div></div></section>
<section class="w mk-edu-library-list"><div class="mk-head"><span class="eb">Untuk setiap rasa ingin tahu</span><h2>Jelajahi koleksi pilihan</h2></div><div class="mk-g3"><article class="mk-card"><span class="mk-edu-number">01</span><h3>Sains &amp; teknologi</h3><p>Bacaan untuk memahami dunia yang terus berkembang.</p><a class="link">Lihat koleksi →</a></article><article class="mk-card"><span class="mk-edu-number">02</span><h3>Seni &amp; budaya</h3><p>Ide, karya, dan cerita dari berbagai sudut pandang.</p><a class="link">Lihat koleksi →</a></article><article class="mk-card"><span class="mk-edu-number">03</span><h3>Belajar bersama</h3><p>Agenda kelas, diskusi, dan kegiatan komunitas.</p><a class="link">Lihat kegiatan →</a></article></div></section>
<section class="w" style="padding-bottom:72px"><div class="mk-edu-library-cta"><div><span class="eb">Ruang untuk semua</span><h2>Satu kartu, banyak cerita.</h2><p>Daftar sebagai anggota dan nikmati akses ke koleksi serta acara pilihan.</p></div><a class="mk-btn">Daftar Anggota</a></div></section>
</div>`
  },

  travel: {
    label: 'Travel & Wisata', icon: 'rocket', url: 'jelajah',
    render: (b, st = {}) => `
${mkNav(b, ['Destinasi', 'Paket Wisata', 'Cerita', 'Bantuan'], '<a class="mk-btn sm">Rencanakan Trip</a>', st.logo)}
<div class="w"><section class="mk-banner"><div><span class="mk-badge"><i></i>Temukan perjalananmu</span><h1>Jelajahi tempat baru, ciptakan cerita.</h1><p class="mk-muted">Inspirasi destinasi dan perjalanan pilihan untuk liburan yang lebih berkesan.</p><div class="mk-row" style="margin-top:24px"><a class="mk-btn">Cari Destinasi</a><a class="mk-btn ghost">Lihat Paket</a></div></div><div class="mk-img v4 photo-travel"></div></section>
  <div class="mk-head" style="padding:42px 0 20px"><span class="eb">Pilihan untukmu</span><h2>Destinasi yang sedang populer</h2></div><div class="mk-g3"><article class="mk-card"><div class="mk-img photo-travel"></div><span class="mk-chip">Bali</span><h3>Liburan tropis di Ubud</h3><p class="mk-muted">3 hari 2 malam · Mulai dari</p><strong>Rp1.250.000</strong></article><article class="mk-card"><div class="mk-img v2 photo-travel"></div><span class="mk-chip">Yogyakarta</span><h3>Jelajah budaya dan alam</h3><p class="mk-muted">2 hari 1 malam · Mulai dari</p><strong>Rp850.000</strong></article><article class="mk-card"><div class="mk-img v3 photo-travel"></div><span class="mk-chip">Lombok</span><h3>Pantai dan bukit yang indah</h3><p class="mk-muted">4 hari 3 malam · Mulai dari</p><strong>Rp1.800.000</strong></article></div>
<section class="mk-sec"><div class="mk-cta"><h2>Perjalanan berikutnya dimulai di sini</h2><p>Pilih destinasi dan sesuaikan rencana liburan Anda.</p><a class="mk-btn">Mulai Rencanakan</a></div></section></div>${mkFoot(b, st.logo)}`
  },

  beauty: makeVariedTemplate({
    label: 'Beauty & Skincare', icon: 'sparkles', url: 'perawatan',
    colors: { primary: '#a94f68', secondary: '#e8b7a4', accent: '#d8a84e', background: '#fff8f4', text: '#38282b' },
    topic: 'Perawatan kulit', photo: 'photo-skincare', layout: 'editorial',
    headline: 'Rawat kulitmu, dengan cara yang terasa baik.',
    pages: ['Home', 'Produk', 'Rutinitas', 'Cerita Brand', 'Bantuan'],
    cardLabel: 'Perawatan',
    itemDetails: ['Membersihkan wajah tanpa membuat kulit terasa kering.', 'Serum ringan untuk melengkapi rutinitas pagi dan malam.', 'Menjaga kelembapan dengan tekstur yang nyaman dipakai.', 'Perlindungan harian sebelum beraktivitas di luar.'],
    items: ['Pembersih lembut', 'Serum harian', 'Pelembap ringan', 'Perlindungan UV']
  }),
  architecture: makeVariedTemplate({
    label: 'Studio Arsitektur', icon: 'layout', url: 'studio',
    colors: { primary: '#536b5b', secondary: '#b6a58a', accent: '#d17755', background: '#f7f5ef', text: '#252b28' },
    topic: 'Ruang & arsitektur', photo: 'photo-architecture', layout: 'gallery',
    headline: 'Ruang yang dirancang untuk hidup lebih baik.',
    pages: ['Home', 'Proyek', 'Layanan', 'Studio', 'Kontak'],
    cardLabel: 'Layanan studio',
    itemDetails: ['Konsep rumah yang mengikuti kebutuhan dan kebiasaan penghuninya.', 'Tata ruang usaha yang jelas, nyaman, dan mudah digunakan.', 'Pendampingan pembaruan ruang dari konsep hingga detail material.', 'Diskusi awal untuk menentukan arah desain dan lingkup proyek.'],
    items: ['Rumah tinggal', 'Ruang komersial', 'Renovasi', 'Konsultasi desain']
  }),
  restaurant: makeVariedTemplate({
    label: 'Restoran & Bistro', icon: 'cart', url: 'restoran',
    colors: { primary: '#a84e43', secondary: '#d6a45e', accent: '#78845c', background: '#fbf5eb', text: '#30251e' },
    topic: 'Dapur musiman', photo: 'photo-restaurant', layout: 'bistro',
    headline: 'Bahan lokal, masakan yang selalu punya cerita.',
    pages: ['Home', 'Menu', 'Cerita Dapur', 'Reservasi', 'Lokasi'],
    cardLabel: 'Menu hari ini',
    itemDetails: ['Jagung bakar, jamur tumis, dan roti panggang dengan mentega herba.', 'Ikan bakar dengan sambal matah, nasi hangat, dan lalapan segar.', 'Jeruk segar dan serai yang diseduh ringan, disajikan dingin.', 'Panna cotta lembut dengan saus gula aren buatan dapur.'],
    itemPrices: ['38.000', '72.000', '24.000', '32.000'],
    items: ['Sup jagung bakar', 'Ikan bakar sambal matah', 'Es jeruk serai', 'Panna cotta gula aren']
  }),
  wellness: makeVariedTemplate({
    label: 'Wellness & Yoga', icon: 'sparkles', url: 'wellness',
    colors: { primary: '#557d68', secondary: '#b7c7a6', accent: '#d79b72', background: '#f5f7f0', text: '#27372f' },
    topic: 'Kesehatan & gerak', photo: 'photo-wellness', layout: 'calm',
    headline: 'Temukan ritme yang lebih seimbang setiap hari.',
    pages: ['Home', 'Kelas', 'Jadwal', 'Instruktur', 'Keanggotaan'],
    cardLabel: 'Kelas minggu ini',
    itemDetails: ['Pengenalan gerakan dasar dengan tempo yang nyaman.', 'Sesi pagi untuk meregangkan tubuh sebelum memulai hari.', 'Latihan napas singkat untuk mengambil jeda sejenak.', 'Sesi personal yang disesuaikan dengan tujuan latihanmu.'],
    items: ['Yoga pemula', 'Flow pagi', 'Meditasi terpandu', 'Sesi privat']
  }),
  event: makeVariedTemplate({
    label: 'Acara & Festival', icon: 'sparkles', url: 'acara',
    colors: { primary: '#6c4acb', secondary: '#ed8a78', accent: '#e6bd57', background: '#faf7ff', text: '#282334' },
    topic: 'Acara komunitas', photo: 'photo-festival', layout: 'poster',
    headline: 'Ruang untuk bertemu, berbagi, dan mencoba hal baru.',
    pages: ['Home', 'Agenda', 'Pembicara', 'Tiket', 'Info Acara'],
    cardLabel: 'Agenda acara',
    itemDetails: ['Pembukaan acara dan percakapan bersama pembicara utama.', 'Sesi praktik langsung dalam kelompok kecil.', 'Obrolan terbuka dengan pelaku dan komunitas terkait.', 'Penampilan penutup dari musisi dan kreator lokal.'],
    items: ['Sesi utama', 'Lokakarya', 'Diskusi panel', 'Pertunjukan komunitas']
  }),
  hotel: makeVariedTemplate({
    label: 'Hotel & Penginapan', icon: 'rocket', url: 'penginapan',
    colors: { primary: '#486c78', secondary: '#c2a77c', accent: '#d98972', background: '#f4f7f5', text: '#26363b' },
    topic: 'Penginapan pilihan', photo: 'photo-hotel', layout: 'hospitality',
    headline: 'Singgah dengan nyaman, pulang membawa cerita.',
    pages: ['Home', 'Kamar', 'Fasilitas', 'Penawaran', 'Reservasi'],
    cardLabel: 'Fasilitas & kamar',
    itemDetails: ['Kamar dengan area duduk dan pilihan tempat tidur king atau twin.', 'Ruang lebih luas untuk menginap bersama keluarga.', 'Sarapan dengan menu lokal yang disajikan setiap pagi.', 'Area bersama untuk beristirahat setelah perjalanan.'],
    items: ['Kamar deluxe', 'Suite keluarga', 'Sarapan lokal', 'Ruang santai']
  })
};

const TEMPLATE_PAGE_MAP = {
  landing: ['Home', 'Fitur', 'Harga', 'Tentang', 'Kontak'],
  ecommerce: ['Home', 'Katalog', 'Promo', 'Tentang', 'Keranjang'],
  blog: ['Home', 'Artikel', 'Kategori', 'Tentang', 'Kontak'],
  portfolio: ['Home', 'Karya', 'Layanan', 'Tentang', 'Kontak'],
  saas: ['Ringkasan', 'Analitik', 'Pelanggan', 'Proyek', 'Pengaturan'],
  cafe: ['Home', 'Menu', 'Cerita Kami', 'Lokasi', 'Kontak'],
  course: ['Home', 'Kelas', 'Jalur Belajar', 'Mentor', 'Tentang'],
  academy: ['Home', 'Program', 'Pengajar', 'Alumni', 'Kontak'],
  classroom: ['Home', 'Kelas', 'Jadwal', 'Pengajar', 'Tentang'],
  library: ['Home', 'Koleksi', 'Program', 'Ruang Baca', 'Tentang'],
  travel: ['Home', 'Destinasi', 'Paket Wisata', 'Cerita', 'Bantuan']
};
Object.entries(TEMPLATE_PAGE_MAP).forEach(([key, pages]) => { TEMPLATES[key].pages = pages; });

function makeVariedTemplate(config) {
  return {
    ...config,
    render: (brand, st = {}) => {
      const cards = config.items.map((item, index) => `<article class="mk-card"><div class="mk-img ${index % 2 ? 'v3 ' : ''}${config.photo}"></div><span class="mk-chip">${esc(config.cardLabel || config.topic)}</span><h3>${esc(item)}</h3><p class="mk-muted">${esc(config.itemDetails?.[index] || 'Lihat informasi, jadwal, dan pilihan yang tersedia.')}</p>${config.itemPrices?.[index] ? `<strong>Rp${esc(config.itemPrices[index])}</strong>` : ''}<a class="link">${config.layout === 'bistro' ? 'Lihat menu' : config.layout === 'poster' ? 'Lihat sesi' : config.layout === 'hospitality' ? 'Lihat pilihan' : 'Lihat detail'} →</a></article>`).join('');
      const actions = `<div class="mk-row" style="margin-top:24px"><a class="mk-btn">Jelajahi ${esc(config.pages[1])}</a><a class="mk-btn ghost">Kenali ${esc(brand)}</a></div>`;
      let hero, showcase;
      if (config.layout === 'editorial') {
        hero = `<section class="w mk-feat"><div class="mk-img ${config.photo}"></div><div><span class="mk-chip">${esc(config.topic)}</span><h1>${esc(config.headline)}</h1><p class="mk-muted">Pilihan perawatan yang ringkas dan mudah dipahami untuk rutinitas harianmu.</p>${actions}</div></section>`;
        showcase = `<section class="mk-sec alt"><div class="w"><div class="mk-head"><span class="eb">Ritual harian</span><h2>Kenali kebutuhan kulitmu</h2></div><div class="mk-g2">${cards}</div></div></section>`;
      } else if (config.layout === 'gallery') {
        hero = `<section class="w mk-architecture-hero"><div class="mk-img ${config.photo}"></div><div class="mk-architecture-copy"><span class="mk-chip">${esc(config.topic)}</span><h1>${esc(config.headline)}</h1><p>Ruang yang mempertemukan fungsi, material, dan karakter penghuninya.</p>${actions}<div class="mk-stats"><div><strong>24</strong><span>Proyek selesai</span></div><div><strong>8 th</strong><span>Pengalaman studio</span></div></div></div></section>`;
        showcase = `<section class="mk-sec alt"><div class="w"><div class="mk-head"><span class="eb">Ruang &amp; cerita</span><h2>Proyek pilihan studio</h2><p>Setiap proyek dimulai dari mendengarkan kebutuhan penggunanya.</p></div><div class="mk-g2">${cards}</div></div></section>`;
      } else if (config.layout === 'bistro') {
        hero = `<section class="w mk-banner"><div><span class="mk-badge"><i></i>${esc(config.topic)}</span><h1>${esc(config.headline)}</h1><p class="mk-muted">Hidangan musiman, bahan segar dari sekitar, dan meja untuk dinikmati bersama.</p>${actions}</div><div class="mk-img ${config.photo}"></div></section>`;
        showcase = `<section class="mk-sec"><div class="w"><div class="mk-head"><span class="eb">Dari dapur kami</span><h2>Menu pilihan hari ini</h2></div><div class="mk-g3">${cards}</div></div></section>`;
      } else if (config.layout === 'calm') {
        hero = `<section class="w mk-wellness-hero"><div class="mk-img ${config.photo}"></div><div class="mk-wellness-copy"><span class="mk-chip">${esc(config.topic)}</span><h1>${esc(config.headline)}</h1><p>Kelas dan latihan terpandu untuk membantu tubuh dan pikiran menemukan ritmenya.</p>${actions}</div><div class="mk-wellness-meta"><b>Hari ini, luangkan waktu untuk dirimu</b><div class="mk-muted">Yoga · Napas · Meditasi</div></div></section>`;
        showcase = `<section class="mk-sec alt"><div class="w"><div class="mk-head"><span class="eb">Mulai perlahan</span><h2>Pilih sesi yang cocok</h2><p>Gerak, napas, dan jeda sesuai kebutuhanmu hari ini.</p></div><div class="mk-g3">${cards}</div></div></section>`;
      } else if (config.layout === 'poster') {
        hero = `<section class="w mk-festival-hero"><div class="mk-img ${config.photo}"></div><span class="mk-festival-stamp">${esc(config.topic)} · 2026</span><div class="mk-festival-copy"><span class="mk-chip">Tiket telah tersedia</span><h1>${esc(config.headline)}</h1><p>Agenda, pembicara, dan pengalaman yang dirancang untuk dinikmati bersama.</p>${actions}</div></section>`;
        showcase = `<section class="mk-sec"><div class="w"><div class="mk-head"><span class="eb">Catat agendanya</span><h2>Sesi yang menunggu untuk dijelajahi</h2></div><div class="mk-g3">${cards}</div></div></section>`;
      } else {
        hero = `<section class="w mk-hotel-hero"><div class="mk-hotel-copy"><span class="mk-chip">${esc(config.topic)}</span><h1>${esc(config.headline)}</h1><p>Temukan kamar nyaman, fasilitas lengkap, dan suasana yang membuat waktu istirahat terasa istimewa.</p>${actions}</div><div class="mk-hotel-visual"><div class="mk-img ${config.photo}"></div><div class="mk-hotel-search"><span><b>Check-in</b>Pilih tanggal</span><span><b>Tamu</b>2 orang</span><a class="mk-btn sm">Cari kamar</a></div></div></section>`;
        showcase = `<section class="mk-sec alt"><div class="w"><div class="mk-head"><span class="eb">Kenali penginapan</span><h2>Ruang untuk beristirahat</h2><p>Pilihan kamar dan fasilitas untuk menemani perjalananmu.</p></div><div class="mk-g3">${cards}</div></div></section>`;
      }
      return `${mkNav(brand, config.pages.slice(1, 4), `<a class="mk-btn sm">${esc(config.pages[4])}</a>`, st.logo)}${hero}${showcase}<section class="mk-sec"><div class="w"><div class="mk-cta"><h2>Mulai menjelajah bersama ${esc(brand)}</h2><p>Pilih halaman yang ingin kamu lihat untuk mengetahui layanan dan informasi selengkapnya.</p><a class="mk-btn">${esc(config.pages[4])}</a></div></div></section>${mkFoot(brand, st.logo)}`;
    }
  };
}

function renderTemplatePage(st, pageName) {
  const template = TEMPLATES[st.type] || TEMPLATES.landing;
  const pages = st.templatePages?.length ? st.templatePages : template.pages || TEMPLATE_PAGE_MAP[st.type] || ['Home'];
  if (!pageName || pageName === (template.pages?.[0] || 'Home')) return template.render(st.brand, st);
  const index = Math.max(1, pages.indexOf(pageName));
  const topic = template.topic || template.label;
  const image = template.photo || (st.type === 'travel' ? 'photo-travel' : st.type === 'cafe' ? 'photo-cafe' : st.type === 'ecommerce' ? 'photo-fashion' : 'photo-office');
  const cards = template.items || ['Pilihan utama', 'Cerita dan inspirasi', 'Panduan praktis', 'Informasi terbaru'];
  const cardDescriptions = template.itemDetails || {
    landing: ['Kenali manfaat utama dan cara layanan ini membantu pekerjaan harian.', 'Lihat alat yang tersedia untuk mengatur pekerjaan dalam satu tempat.', 'Pahami paket, fitur, dan biaya sebelum mulai.', 'Temukan panduan dan kabar terbaru dari tim.'],
    ecommerce: ['Lihat detail produk, pilihan ukuran, dan ketersediaan stok.', 'Pilihan populer dari koleksi terbaru.', 'Temukan penawaran yang berlaku minggu ini.', 'Pilih produk dan lanjutkan ke keranjang.'],
    blog: ['Tulisan terbaru dari redaksi dan kontributor.', 'Cerita pilihan seputar desain dan teknologi.', 'Panduan praktis yang bisa langsung dicoba.', 'Opini dan wawancara dari komunitas.'],
    portfolio: ['Lihat tujuan proyek, proses desain, dan hasil akhirnya.', 'Pendekatan kerja untuk kebutuhan brand dan produk.', 'Studi kasus dari proyek yang telah selesai.', 'Kenali studio dan orang di balik karya.'],
    saas: ['Pantau angka dan perubahan terbaru.', 'Buka laporan untuk melihat tren performa.', 'Kelola daftar pelanggan dan status akun.', 'Tinjau pekerjaan yang sedang berjalan.'],
    cafe: ['Kopi pilihan yang diracik saat dipesan.', 'Pilihan non-kopi dan minuman musiman.', 'Pastry yang disiapkan segar setiap hari.', 'Lihat bahan dan ketersediaan menu.'],
    course: ['Materi bertahap dengan latihan dan proyek akhir.', 'Kelas praktis yang dipandu mentor.', 'Lihat jadwal pertemuan dan durasi belajar.', 'Pelajari jalur belajar sesuai tujuanmu.'],
    academy: ['Kurikulum, jadwal, dan syarat pendaftaran.', 'Kenali pengajar dan bidang yang mereka ajarkan.', 'Lihat kegiatan belajar dan fasilitas kampus.', 'Temukan informasi penerimaan peserta baru.'],
    classroom: ['Pilih kelas sesuai usia dan minat.', 'Lihat jadwal pertemuan mendatang.', 'Kenali pengajar dan metode belajar.', 'Buka materi dan latihan kelas.'],
    library: ['Cari buku berdasarkan judul, penulis, atau kategori.', 'Lihat koleksi baru dan rekomendasi pustakawan.', 'Periksa jam buka dan fasilitas ruang baca.', 'Temukan agenda membaca dan kegiatan komunitas.'],
    travel: ['Lihat rute, durasi, dan musim terbaik untuk berkunjung.', 'Bandingkan fasilitas dan jadwal perjalanan.', 'Baca panduan lokal sebelum berangkat.', 'Periksa titik kumpul dan informasi keberangkatan.']
  }[st.type] || cards.map(() => `Informasi ${pageName.toLowerCase()} dan pilihan yang tersedia di ${st.brand}.`);
  const cardLabels = template.cardLabels || (st.type === 'restaurant' ? ['Pembuka', 'Hidangan utama', 'Minuman', 'Pencuci mulut'] : cards.map(() => pageName));
  const descriptions = {
    Fitur: 'Kenali alat dan layanan yang membantu pekerjaan sehari-hari.', Harga: 'Bandingkan pilihan paket dan temukan yang paling sesuai.', Tentang: `Kenali cerita, nilai, dan cara kerja ${st.brand}.`, Kontak: 'Hubungi tim kami untuk pertanyaan, kerja sama, atau bantuan.',
    Katalog: 'Jelajahi koleksi berdasarkan kategori dan kebutuhanmu.', Promo: 'Temukan penawaran pilihan dan informasi periode promosi.', Keranjang: 'Periksa pilihanmu dan lanjutkan proses pemesanan.', Artikel: 'Baca cerita dan panduan terbaru dari tim kami.', Kategori: 'Jelajahi konten berdasarkan topik yang kamu sukai.',
    Karya: 'Lihat proyek terpilih, proses kreatif, dan hasil akhirnya.', Layanan: 'Pelajari layanan, tahapan kerja, dan dukungan yang tersedia.', Menu: 'Lihat pilihan hidangan, bahan, dan rekomendasi dari dapur.', Lokasi: 'Temukan alamat, jam buka, dan cara berkunjung.', Kelas: 'Pilih kelas berdasarkan topik, tingkat, dan tujuan belajarmu.',
    Program: 'Bandingkan program dan temukan jalur belajar yang cocok.', Pengajar: 'Kenali mentor dan pengalaman yang mereka bagikan.', Alumni: 'Dengarkan pengalaman peserta setelah menyelesaikan program.',
    Koleksi: 'Jelajahi koleksi pilihan dan temukan bacaan berikutnya.', 'Ruang Baca': 'Lihat fasilitas, jam kunjung, dan kegiatan di ruang baca.', Destinasi: 'Temukan tempat menarik lengkap dengan panduan perjalanan.', 'Paket Wisata': 'Bandingkan rencana perjalanan, durasi, dan fasilitas.', Cerita: 'Baca pengalaman dan tips dari perjalanan pilihan.', Bantuan: 'Temukan jawaban dan bantuan untuk merencanakan perjalanan.'
  };
  const description = descriptions[pageName] || `Informasi ${pageName.toLowerCase()} di ${st.brand}.`;
  const relatedPage = pages[Math.min(pages.indexOf(pageName) + 1, pages.length - 1)] || pages[0];
  const cardsHtml = cards.map((item, cardIndex) => `<article class="mk-card"><div class="mk-img ${cardIndex % 2 ? `v${cardIndex + 1} ` : ''}${image}"></div><span class="mk-chip">${esc(cardLabels[cardIndex % cardLabels.length] || pageName)}</span><h3>${esc(item)}</h3><p class="mk-muted">${esc(cardDescriptions[cardIndex % cardDescriptions.length] || description)}</p>${template.itemPrices?.[cardIndex] ? `<strong>Rp${esc(template.itemPrices[cardIndex])}</strong>` : ''}<a class="link" href="#" data-proto-goto="${esc(relatedPage)}">${st.type === 'restaurant' ? 'Lihat menu' : st.type === 'travel' ? 'Lihat perjalanan' : 'Selengkapnya'} →</a></article>`).join('');
  const nav = `<header class="mk-nav">${mkBrandLogo(st.brand, st.logo)}<nav class="mk-links">${pages.slice(0, 5).map(page => `<a href="#" data-proto-goto="${esc(page)}" class="${page === pageName ? 'active' : ''}">${esc(page)}</a>`).join('')}</nav></header>`;
  const content = index % 3 === 1
    ? `<main class="w"><section class="mk-feat"><div class="mk-img ${image}"></div><div><span class="mk-chip">${esc(topic)}</span><h1>${esc(pageName)} ${index === 1 ? 'pilihan untukmu' : 'di ' + esc(st.brand)}</h1><p class="mk-muted">${esc(description)}</p><div class="mk-row"><a class="mk-btn" href="#" data-proto-goto="${esc(relatedPage)}">Jelajahi sekarang</a><a class="mk-btn ghost" href="#" data-proto-goto="${esc(pages[0])}">Kembali ke beranda</a></div></div></section><section class="mk-sec"><div class="mk-head"><span class="eb">Yang perlu diketahui</span><h2>${esc(pageName)} lebih dekat</h2></div><div class="mk-g3">${cardsHtml}</div></section></main>`
    : index % 3 === 2
      ? `<main class="w"><section class="mk-banner"><div><span class="mk-badge"><i></i>${esc(topic)}</span><h1>${esc(pageName)} untuk kebutuhanmu</h1><p class="mk-muted">${esc(description)}</p><a class="mk-btn" href="#" data-proto-goto="${esc(relatedPage)}">Lihat pilihan</a></div><div class="mk-img v3 ${image}"></div></section><section class="mk-sec alt"><div class="mk-head"><span class="eb">Jelajahi</span><h2>Pilihan ${esc(pageName.toLowerCase())}</h2></div><div class="mk-g2">${cardsHtml}</div></section></main>`
      : `<main class="w"><section class="mk-port"><span class="mk-chip">${esc(topic)}</span><h1>${esc(pageName)}<br><em>${esc(st.brand)}</em></h1><p class="lead">${esc(description)}</p></section><section class="mk-sec"><div class="mk-head"><span class="eb">Untukmu</span><h2>Jelajahi ${esc(pageName.toLowerCase())}</h2><p>Informasi pilihan untuk membantu menentukan langkah berikutnya.</p></div><div class="mk-g3">${cardsHtml}</div><div class="mk-cta" style="margin-top:36px"><h2>Butuh informasi lainnya?</h2><p>Tim ${esc(st.brand)} siap membantu kamu.</p><a class="mk-btn">Hubungi kami</a></div></section></main>`;
  return `${nav}${content}${mkFoot(st.brand, st.logo)}`;
}

/* ---------- Dispatcher prototype: isi tiap layar ada di file tersendiri ---------- */
function renderAiPrototypePage(st, pageName, page) {
  const ui = window.UIGenesisPrototypeUtils;
  const safe = value => esc(String(value || ''));
  if (typeof page.html === 'string' && page.html && typeof page.css === 'string' && page.css) {
    const colors = st.colors || {};
    const primary = colors.primary || '#456B78';
    const secondary = colors.secondary || '#A8C0BF';
    const accent = colors.accent || '#D28D6E';
    const background = colors.background || '#F6F7F5';
    const text = colors.text || '#29373A';
    const variables = `:root{--primary:${primary};--secondary:${secondary};--accent:${accent};--background:${background};--text:${text};--bg:var(--background);--tx:var(--text);--surface:color-mix(in srgb,var(--text) 4%,var(--background));--card:color-mix(in srgb,#ffffff 88%,var(--background));--border:color-mix(in srgb,var(--text) 14%,transparent);--muted:color-mix(in srgb,var(--text) 64%,var(--background));--p-soft:color-mix(in srgb,var(--primary) 13%,var(--background));--s-soft:color-mix(in srgb,var(--secondary) 16%,var(--background));--a-soft:color-mix(in srgb,var(--accent) 16%,var(--background))}`;
    const fontName = String(st.font || 'Inter').replace(/[^a-z0-9 _-]/gi, '') || 'Inter';
    const baseSystemCss = [
      ':where(*,*::before,*::after){box-sizing:border-box;min-width:0}',
      `:where(html,body){margin:0;min-height:100%;max-width:100%;overflow-x:hidden;background:var(--background);color:var(--text);font-family:"${fontName}",sans-serif;line-height:1.6}`,
      ':where(body){padding:clamp(16px,3vw,32px)}',
      ':where(body>header,body>nav,body>main,body>section,body>article,body>footer,body>div,body>.page-shell,body>.ug-shell){width:min(100%,1160px);margin-inline:auto}',
      ':where(h1,h2,h3,h4){margin:0 0 10px;line-height:1.15;letter-spacing:-.025em;color:var(--text)}',
      ':where(h1){font-size:clamp(1.75rem,3.6vw,2.75rem)}:where(h2){font-size:clamp(1.3rem,2.4vw,1.85rem)}:where(h3){font-size:1.1rem}',
      ':where(p){margin:0 0 12px;max-width:66ch;line-height:1.65;color:var(--muted)}',
      ':where(ul,ol){margin:0;padding-left:1.25rem;display:grid;gap:6px}',
      ':where(nav ul,aside ul,.ug-nav ul,.ug-sidebar ul){list-style:none;padding:0}',
      ':where(nav){display:flex;align-items:center;flex-wrap:wrap;gap:12px 20px}',
      ':where(a,button){font:inherit}:where(a){color:var(--primary);text-decoration:none;text-underline-offset:3px}',
      ':where(button,[role="button"]){display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 18px;border:0;border-radius:10px;background:var(--primary);color:#fff;font-weight:600;cursor:pointer;line-height:1.2}',
      ':where(input:not([type="checkbox"]):not([type="radio"]),select,textarea){font:inherit;width:100%;max-width:100%;padding:10px 14px;border:1px solid var(--border);border-radius:10px;background:var(--card);color:var(--text);min-height:42px}',
      ':where(input[type="checkbox"],input[type="radio"]){accent-color:var(--primary);width:16px;height:16px;flex:none}',
      ':where(label){display:inline-flex;align-items:center;gap:8px;font-size:14px;color:var(--text)}',
      ':where(table){width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--border);border-radius:14px;overflow:hidden}',
      ':where(th,td){padding:12px 14px;text-align:left;border-bottom:1px solid var(--border);font-size:14px}',
      ':where(th){font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);background:var(--surface)}',
      ':where(article){display:grid;gap:10px;align-content:start;background:var(--card);border:1px solid var(--border);border-radius:16px;padding:18px;box-shadow:0 8px 24px -14px color-mix(in srgb,var(--text) 18%,transparent);overflow:hidden}',
      ':where(aside){display:grid;gap:12px;align-content:start;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:20px;position:static}',
      ':where(details){background:var(--card);border:1px solid var(--border);border-radius:12px;padding:14px 16px}:where(summary){font-weight:600;cursor:pointer;color:var(--text)}',
      ':where(body>header){padding-block:14px;margin-bottom:24px;border-bottom:1px solid var(--border)}',
      ':where(body>main){padding-block:8px 36px}',
      ':where(body>footer){padding-block:20px;margin-top:36px;border-top:1px solid var(--border);font-size:14px;color:var(--muted)}',
      ':where(img.ai-generated-visual){display:block;width:100%;max-width:100%;height:220px;object-fit:cover;border-radius:12px}',
      ':where(.row){display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;align-items:start}',
      ':where(.ug-shell){width:min(100%,1160px);margin-inline:auto;display:grid;gap:24px}',
      ':where(.ug-nav){display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;padding:14px 0;border-bottom:1px solid var(--border)}',
      ':where(.ug-brand){font-weight:800;font-size:18px;color:var(--text)}',
      ':where(.ug-toolbar){display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:14px 16px;background:var(--card);border:1px solid var(--border);border-radius:14px}',
      ':where(.ug-toolbar input){flex:1 1 220px}:where(.ug-toolbar select){flex:0 1 190px;width:auto}',
      ':where(.ug-catalog){display:grid;grid-template-columns:230px 1fr;gap:22px;align-items:start}',
      ':where(.ug-sidebar){display:grid;gap:14px;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:18px;position:static}',
      ':where(.ug-grid-3){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}',
      ':where(.ug-grid-2){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}',
      ':where(.ug-hero){display:grid;grid-template-columns:1.1fr .9fr;gap:32px;align-items:center;padding:20px 0}',
      ':where(.ug-detail){display:grid;grid-template-columns:1.05fr .95fr;gap:28px;align-items:start}',
      ':where(.ug-cart){display:grid;grid-template-columns:1.55fr 1fr;gap:24px;align-items:start}',
      ':where(.ug-cart-list){display:grid;gap:14px}',
      ':where(.ug-cart-row){display:grid;grid-template-columns:88px 1fr auto;gap:16px;align-items:center;padding:16px;background:var(--card);border:1px solid var(--border);border-radius:16px}',
      ':where(.ug-cart-row img.ai-generated-visual,.ug-cart-row .ug-thumb-placeholder){width:88px;height:88px;border-radius:12px;object-fit:cover}',
      ':where(.ug-summary){display:grid;gap:14px;padding:22px;background:var(--card);border:1px solid var(--border);border-radius:16px}',
      ':where(.ug-dash){display:grid;grid-template-columns:220px 1fr;gap:24px;align-items:start}',
      ':where(.ug-kpi){display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}',
      ':where(.ug-stepper){display:flex;flex-wrap:wrap;gap:10px;padding:14px 18px;background:var(--surface);border:1px solid var(--border);border-radius:14px}',
      ':where(.ug-form-grid){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}',
      '.ug-thumb-placeholder{width:100%;height:180px;border-radius:12px;background:linear-gradient(135deg,var(--p-soft),var(--s-soft),var(--a-soft));position:relative;overflow:hidden;display:grid;place-items:center;flex:none}',
      '.ug-thumb-placeholder::after{content:"";width:42%;aspect-ratio:1;border-radius:28%;background:linear-gradient(135deg,var(--primary),var(--accent));opacity:.28;transform:rotate(-12deg)}',
      ':where(.ug-badge){display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:var(--p-soft);color:var(--primary);width:fit-content}',
      ':where(.ug-chip){display:inline-flex;align-items:center;padding:6px 12px;border-radius:999px;font-size:13px;font-weight:500;background:var(--surface);border:1px solid var(--border);color:var(--text)}',
      ':where(.ug-price){font-size:1.15rem;font-weight:800;color:var(--primary)}',
      ':where(.ug-breadcrumb){display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;color:var(--muted);margin-bottom:14px}',
    ].join('');
    const responsiveFallback = '@media(max-width:780px){body{padding:16px}:where(.ug-hero,.ug-catalog,.ug-grid-3,.ug-grid-2,.ug-detail,.ug-cart,.ug-dash,.ug-kpi,.ug-form-grid){grid-template-columns:1fr}:where(.ug-cart-row){grid-template-columns:72px 1fr}}';
    if (st.application?.site_structure === 'single_page') {
      const allPages = st.application.aiMockup?.pages || [page];
      const sectionId = name => 'ug-section-' + String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const sectionLinks = allPages.map(item => '<a href="#'+sectionId(item.name)+'">'+safe(item.name)+'</a>').join('');
      const allSections = allPages.map(item => '<section class="ug-single-section" id="'+sectionId(item.name)+'" data-generated-page="'+safe(item.name)+'">'+(item.html || '')+'</section>').join('');
      const allCss = allPages.map(item => item.css || '').join('');
      const singleCss = '.ug-single-nav{position:sticky;top:0;z-index:10;padding:14px 18px;margin:0 auto 24px;background:var(--background);border-bottom:1px solid var(--border);backdrop-filter:blur(12px)}.ug-single-nav a{padding:8px 12px;border-radius:999px}.ug-single-section{scroll-margin-top:84px;padding-block:18px 44px}.ug-single-section+ .ug-single-section{border-top:1px solid var(--border)}html{scroll-behavior:smooth}';
      const singleSource = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safe(st.brand)+' · '+safe(pageName)+'</title><link rel="stylesheet" href="'+safe(fontHref(fontName))+'"><style>'+variables+baseSystemCss+allCss+singleCss+responsiveFallback+'</style></head><body><nav class="ug-single-nav">'+sectionLinks+'</nav><main>'+allSections+'</main></body></html>';
      return '<div class="ai-prototype-wrap"><iframe class="ai-generated-frame" data-ai-code-page="__single__" title="Prototype satu halaman" sandbox="allow-same-origin" srcdoc="'+safe(singleSource)+'"></iframe></div>';
    }
    const source = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(st.brand)} · ${safe(pageName)}</title><link rel="stylesheet" href="${safe(fontHref(fontName))}"><style>${variables}${baseSystemCss}${page.css}${responsiveFallback}</style></head><body>${page.html}</body></html>`;
    const pages = st.application?.pages || [];
    const navigation = pages.map(name => `<a href="#" data-prototype-page="${safe(name)}"${name === pageName ? ' aria-current="page"' : ''}>${safe(name)}</a>`).join('');
    return `<div class="ai-prototype-wrap"><nav class="ai-prototype-nav" aria-label="Navigasi halaman prototype">${navigation}</nav><iframe class="ai-generated-frame" data-ai-code-page="${safe(pageName)}" title="Prototype ${safe(pageName)}" sandbox="allow-same-origin" srcdoc="${safe(source)}"></iframe></div>`;
  }
  const pageNames = st.application?.pages || [];
  const findPage = pattern => pageNames.find(name => pattern.test(String(name))) || null;
  const detailTarget = findPage(/detail|rincian|informasi/i);
  const listingTarget = findPage(/product|catalog|course|menu|portfolio|project|explore|feed|artikel|katalog|kelas/i);
  const cartTarget = findPage(/cart|keranjang|basket/i);
  const checkoutTarget = findPage(/checkout|payment|pembayaran/i);
  const linkTo = (target, label, className = 'mk-btn') => target ? ui.go(st, target, safe(label), className) : '';
  const category = st.application?.category || 'commerce';
  const pageKey = String(pageName).toLowerCase();
  const isCart = /cart|keranjang|basket/.test(pageKey);
  const isCheckout = /checkout|payment|pembayaran/.test(pageKey);
  const isDetail = /detail|product detail|course detail/.test(pageKey);
  const isListing = /product|catalog|course|menu|portfolio|project|explore|feed|artikel/.test(pageKey);
  const isProfile = /profile|profil|account|akun|setting|pengaturan/.test(pageKey);
  const items = (page.sections || []).flatMap(section => section.items || []).slice(0, 4);
  const contentCards = items.map((item, index) => ({
    title: safe(item.title),
    description: safe(item.description),
    label: safe(item.label || page.eyebrow),
    number: String(index + 1).padStart(2, '0'),
  }));
  const section = page.sections[0] || { title: page.title, description: '', items: [] };
  const layoutNames = ['editorial', 'bento', 'catalog', 'workspace', 'split'];
  const artNames = ['paper', 'collage', 'geometry', 'product_stage', 'interface'];
  const layout = layoutNames.includes(page.layout) ? page.layout : 'split';
  const artDirection = artNames.includes(page.art_direction) ? page.art_direction : 'geometry';
  const heading = `<div class="ai-page-heading"><div><span class="mk-badge"><i></i>${safe(page.eyebrow)}</span><h1>${safe(page.title)}</h1><p>${safe(page.description)}</p></div>${!isCart && !isCheckout && !isProfile ? linkTo(listingTarget || detailTarget, page.cta_label, 'mk-btn ghost') : ''}</div>`;
  const art = index => `<div class="ai-content-visual visual-${artDirection} art-${index % 4}" aria-hidden="true"><span class="ai-art-shape"></span><span class="ai-art-spark">✦</span><span class="ai-art-orbit"></span></div>`;
  const productCards = contentCards.map((card, index) => `<article class="ai-content-card">${art(index)}<div class="ai-content-card-copy"><span class="ai-content-label">${card.label}</span><h3>${card.title}</h3><p>${card.description}</p>${linkTo(detailTarget || listingTarget, page.cta_label || 'Lihat selengkapnya', 'mk-btn sm')}</div></article>`);
  const collection = () => {
    if (layout === 'editorial') {
      return `<div class="ai-editorial-layout"><article class="ai-editorial-feature">${art(0)}<div><span class="ai-content-label">${contentCards[0]?.label || safe(page.eyebrow)}</span><h2>${contentCards[0]?.title || safe(section.title)}</h2><p>${contentCards[0]?.description || safe(section.description || page.description)}</p>${linkTo(detailTarget || listingTarget, page.cta_label, 'mk-btn')}</div></article><div class="ai-editorial-list">${productCards.slice(1).map((card, index) => `<div class="ai-editorial-row"><span class="ai-editorial-index">0${index + 2}</span>${card}</div>`).join('')}</div></div>`;
    }
    if (layout === 'bento') {
      return `<div class="ai-bento-layout">${productCards.map((card, index) => `<div class="ai-bento-item item-${index + 1}">${card}</div>`).join('')}</div>`;
    }
    if (layout === 'workspace') {
      return `<div class="ai-workspace-layout"><aside class="ai-workspace-rail"><span class="ai-content-label">${safe(st.brand)}</span><strong>${safe(section.title)}</strong><p>${safe(section.description || page.description)}</p><span class="ai-workspace-mark">${safe(page.eyebrow)}</span></aside><div class="ai-workspace-cards">${productCards.map((card, index) => `<div class="ai-workspace-tile tile-${index + 1}">${card}</div>`).join('')}</div></div>`;
    }
    if (layout === 'split') {
      return `<div class="ai-split-layout"><article class="ai-split-feature">${art(0)}<div><span class="ai-content-label">${contentCards[0]?.label || safe(page.eyebrow)}</span><h2>${contentCards[0]?.title || safe(section.title)}</h2><p>${contentCards[0]?.description || safe(section.description || page.description)}</p>${linkTo(detailTarget || listingTarget, page.cta_label, 'mk-btn')}</div></article><div class="ai-split-side">${productCards.slice(1).join('')}</div></div>`;
    }
    return `<div class="ai-content-grid ai-catalog-layout">${productCards.join('')}</div>`;
  };
  let body;

  if (isCart) {
    body = `<main class="ai-page">${heading}<div class="ai-cart-layout"><section class="ai-cart-list"><span class="ai-content-label">${safe(page.eyebrow)}</span><h2>${safe(section.title)}</h2><p>${safe(section.description)}</p>${contentCards.map((card, index) => `<div class="ai-cart-item"><div class="ai-cart-thumb">${String(index + 1).padStart(2, '0')}</div><div><span class="ai-content-label">${card.label}</span><strong>${card.title}</strong><p class="proto-copy">${card.description}</p></div><button class="mk-btn ghost sm" type="button">Ubah pilihan</button></div>`).join('')}</section><aside class="ai-order-panel"><span class="ai-content-label">${safe(page.eyebrow)}</span><h2>${safe(section.title)}</h2><p>${safe(page.description)}</p>${linkTo(checkoutTarget, page.cta_label, 'mk-btn')}</aside></div></main>`;
  } else if (isCheckout) {
    body = `<main class="ai-page">${heading}<div class="ai-checkout-layout"><section class="ai-detail-panel"><span class="ai-content-label">${safe(page.eyebrow)}</span><h2>${safe(section.title)}</h2><p>${safe(section.description || page.description)}</p><div class="ai-form-grid">${contentCards.map(card => `<div class="ai-form-field"><label>${card.title}</label><span></span></div>`).join('')}</div></section><aside class="ai-order-panel"><span class="ai-content-label">${contentCards[0]?.label || safe(page.eyebrow)}</span><h2>${safe(page.title)}</h2>${contentCards.map(card => `<div class="proto-row"><span>${card.title}</span><span>${card.description}</span></div>`).join('')}${linkTo(cartTarget, page.cta_label, 'mk-btn')}</aside></div></main>`;
  } else if (isDetail) {
    body = `<main class="ai-page">${heading}<div class="ai-detail-layout layout-${layout}"><div class="ai-detail-art visual-${artDirection}">${art(0)}</div><article class="ai-detail-panel"><span class="ai-content-label">${contentCards[0]?.label || safe(page.eyebrow)}</span><h2>${contentCards[0]?.title || safe(section.title)}</h2><p>${contentCards[0]?.description || safe(section.description || page.description)}</p><div class="ai-detail-notes">${contentCards.slice(1).map(card => `<div><span>${card.label}</span><strong>${card.title}</strong><p>${card.description}</p></div>`).join('')}</div>${linkTo(cartTarget || listingTarget, page.cta_label, 'mk-btn')}</article></div></main>`;
  } else if (isProfile) {
    body = `<main class="ai-page">${heading}<section class="ai-profile-layout layout-${layout}"><div><span class="ai-content-label">${safe(page.eyebrow)}</span><h2>${safe(section.title)}</h2><p>${safe(section.description || page.description)}</p></div><div class="ai-form-grid">${contentCards.map(card => `<div class="ai-form-field"><label>${card.title}</label><span></span></div>`).join('')}</div></section></main>`;
  } else {
    const heroItem = contentCards[0];
    const hero = `<section class="ai-home-hero layout-${layout} art-${artDirection}"><div class="ai-home-copy"><span class="mk-badge"><i></i>${safe(page.eyebrow)}</span><h1>${safe(page.title)}</h1><p class="lead">${safe(page.description)}</p><div class="mk-row">${linkTo(listingTarget || detailTarget, page.cta_label)}</div><span class="ai-home-note">${safe(section.description)}</span></div><div class="ai-home-art">${art(0)}<article class="ai-hero-product"><small>${heroItem?.label || safe(page.eyebrow)}</small><h3>${heroItem?.title || safe(section.title)}</h3><p>${heroItem?.description || safe(page.description)}</p></article></div></section>`;
    const toolbar = isListing ? `<div class="ai-toolbar"><div class="ai-filter-row">${contentCards.slice(0, 3).map((card, index) => `<span class="ai-filter${index === 0 ? ' active' : ''}">${card.label || card.title}</span>`).join('')}</div><span class="proto-copy">${safe(section.title)}</span></div>` : '';
    body = `<main class="ai-page ai-page-layout-${layout}">${isListing ? heading : ''}${isListing ? toolbar : hero}<section class="ai-generated-section"><div class="ai-section-intro"><div><span class="ai-content-label">${safe(page.eyebrow)}</span><h2>${safe(section.title)}</h2></div><p>${safe(section.description)}</p></div>${collection()}</section></main>`;
  }

  return ui.frame(st, body);
}

function renderPrototypePage(st, pageName) {
  const aiPage = st.application?.aiMockup?.pages?.find(page => page.name === pageName);
  if (aiPage) return renderAiPrototypePage(st, pageName, aiPage);

  const pages = window.UIGenesisPrototypePages || {};
  const renderPage = pages[pageName] || pages.Generic || pages.Home;
  return renderPage ? renderPage(st, window.UIGenesisPrototypeUtils, pageName) : '';
}

/* ---------- Full export ---------- */
function buildMockupHtml(st) {
  const tpl = TEMPLATES[st.type] || TEMPLATES.landing;
  const pageList = st.application?.pages || (st.templateReady ? st.templatePages || tpl.pages : []) || [];
  const currentPage = st.currentPage || pageList[0] || 'Home';
  const pageHtml = st.templateReady
    ? `<nav class="mk-export-switcher" aria-label="Halaman situs">${pageList.map(page => `<button type="button" data-export-page="${esc(page)}" aria-pressed="${page === currentPage}">${esc(page)}</button>`).join('')}</nav>${pageList.map(page => `<section class="mk-export-page" data-export-page-content="${esc(page)}"${page === currentPage ? '' : ' hidden'}>${st.customPages?.[page] || renderTemplatePage(st, page)}</section>`).join('')}<script>document.addEventListener('click',function(event){var button=event.target.closest('[data-export-page]');if(!button)return;var name=button.getAttribute('data-export-page');document.querySelectorAll('[data-export-page-content]').forEach(function(page){page.hidden=page.getAttribute('data-export-page-content')!==name});document.querySelectorAll('.mk-export-switcher [data-export-page]').forEach(function(tab){tab.setAttribute('aria-pressed',String(tab===button))})});<\/script>`
    : st.customPages?.[currentPage] || (!pageList.length ? st.customHtml : null)
      || (st.application ? renderPrototypePage(st, currentPage) : tpl.render(st.brand, st));
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(st.brand)} — ${tpl.label}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="${fontHref(st.font)}" rel="stylesheet">
<!-- Dibuat dengan UIGenesis -->
<style>
html,body{margin:0;background:${st.colors.background}}
${MOCKUP_CSS}
${st.templateReady ? '.mk-template-flat .mk-logo i,.mk-template-flat .mk-author i,.mk-template-flat .mk-port .hey i{background-image:none;background-color:var(--p)}.mk-template-flat .mk-edu-library-cta{background:var(--p-soft)}.mk-template-flat .mk-edu-cover>.mk-img{background-image:url(https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1800&q=85);filter:brightness(.56)}.mk-template-flat .mk-port h1 em{background:none;-webkit-text-fill-color:currentColor;color:var(--p)}' : ''}
.mk-export-switcher{position:sticky;top:0;z-index:100;display:flex;gap:10px;flex-wrap:wrap;justify-content:center;padding:14px 18px;background:color-mix(in srgb,var(--bg) 92%,white);border-bottom:1px solid var(--border);backdrop-filter:blur(12px)}
.mk-export-switcher button{border:1px solid var(--border);border-radius:999px;padding:9px 16px;background:var(--surface);color:var(--text);font:inherit;cursor:pointer}
.mk-export-switcher button[aria-pressed="true"]{background:var(--p);border-color:var(--p);color:var(--on-p)}
</style>
</head>
<body>
<div class="mk${st.templateReady ? ' mk-template-flat' : ''}" style="${mockupVars(st)}">
${pageHtml}
</div>
</body>
</html>`;
}

function paletteCss(c) {
  return `:root {
  --color-primary: ${c.primary};
  --color-secondary: ${c.secondary};
  --color-accent: ${c.accent};
  --color-background: ${c.background};
  --color-text: ${c.text};
  --color-on-primary: ${Color.on(c.primary)};
  --color-muted: ${Color.mix(c.text, c.background, 0.62)};
  --color-border: ${Color.mix(c.text, c.background, 0.12)};
}`;
}
function paletteTailwind(c) {
  return `// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: '${c.primary}',
        secondary: '${c.secondary}',
        accent: '${c.accent}',
        background: '${c.background}',
        foreground: '${c.text}',
      },
    },
  },
};`;
}
function paletteJson(c) { return JSON.stringify(c, null, 2); }
