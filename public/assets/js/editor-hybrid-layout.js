// Mengatur perpindahan elemen pada layout editor.
/* Manual template layout tools. Preview UI is excluded from canvas serialization. */
(function (global, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else global.UIGHybridLayout = factory();
})(globalThis, function () {
  const cards = 'article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*="product-card"],[class*="post-card"]';
  const sections = 'section,main > header,main > footer';
  const items = 'h1,h2,h3,h4,h5,h6,p,img,button,a,li';
  const ui = '[data-uig-editor-ui]';
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const managed = node => !!node && Object.keys(node).some(key => key.startsWith('__reactFiber$'));
  function kind(el) {
    if (!el || el.nodeType !== 1 || el.closest(ui) || el.matches('svg,svg *')) return null;
    if (el.matches(cards)) return 'card';
    if (el.matches(sections)) return 'section';
    if (el.matches('img,.mk-img')) return 'image';
    if (el.matches('button,a')) return 'button';
    if (el.matches(items)) return 'text';
    return null;
  }
  function canPlace(el, target, root) {
    if (!el || !target || el === target || el.contains(target) || target.contains(el) || !root.contains(target)) return false;
    // React owns these nodes. Moving them behind its reconciler can break
    // subsequent renders. Detached editor canvases do not carry these keys.
    if (managed(el) || managed(target) || el.closest('nav,header,footer') || target.closest('nav,header,footer')) return false;
    const a = kind(el), b = kind(target);
    if (!a || !b || a !== b) return false;
    if (a === 'section') return el.parentElement === target.parentElement;
    if (a === 'card') {
      const group = el.parentElement, other = target.parentElement;
      return group === other || (group?.tagName === other?.tagName
        && group?.className === other?.className && !!group?.closest('section') && !!other?.closest('section'));
    }
    const card = el.closest(cards), targetCard = target.closest(cards);
    if (card || targetCard) return card === targetCard && el.parentElement === target.parentElement;
    if (el.parentElement === target.parentElement) return true;
    // Cross-section moves require explicitly compatible slots.
    const slot = el.parentElement, dest = target.parentElement;
    const isSectionSlot = node => node?.matches('section') || (node?.tagName==='DIV'
      && node.parentElement?.matches('section') && !node.matches(cards));
    const compatibleSections = isSectionSlot(slot) && isSectionSlot(dest)
      && slot.closest('section') !== dest.closest('section');
    const compatibleSlots = slot?.dataset.uigLayoutSlot && slot.dataset.uigLayoutSlot === dest?.dataset.uigLayoutSlot;
    return !!(compatibleSections || compatibleSlots) && slot.tagName === dest.tagName && !target.closest('nav,header,footer');
  }
  function resizeTarget(el, root) {
    const type = kind(el);
    if (!['image', 'card'].includes(type) || !el.parentElement || el === root || managed(el)) return null;
    if (el.closest('svg,nav,header,footer') || el.hasAttribute('width') && el.hasAttribute('height') && type !== 'image') return null;
    if (type === 'image') {
      if (el.matches('.mk-img')) return el;
      let clipped=false;
      for (let parent=el.parentElement;parent && parent!==root && !parent.matches(cards);parent=parent.parentElement) {
        const style=el.ownerDocument.defaultView.getComputedStyle(parent);
        if (style.aspectRatio !== 'auto') return parent;
        if (style.overflow === 'hidden' || style.overflow === 'clip') clipped=true;
      }
      if (clipped) return null;
    }
    return el;
  }
  const resizeAllowed = (el, root) => !!resizeTarget(el, root);
  function attach(root, options) {
    const doc = root.ownerDocument, win = doc.defaultView;
    const overlay = doc.createElement('div');
    overlay.dataset.uigEditorUi = 'layout';
    overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483001;display:none';
    const box = doc.createElement('div');
    box.style.cssText = 'position:absolute;border:2px solid #6558ed;box-sizing:border-box;pointer-events:none;border-radius:3px';
    const makeHandle = (label, symbol, position) => {
      const button = doc.createElement('button');
      button.type = 'button'; button.title = label; button.setAttribute('aria-label', label);
      button.textContent = symbol;
      const handleSize = win.matchMedia('(pointer: coarse)').matches ? 44 : 26;
      button.style.cssText = 'position:absolute;pointer-events:auto;touch-action:none;width:'+handleSize+'px;height:'+handleSize+'px;padding:0;border:1px solid white;border-radius:6px;background:#5146df;color:white;font: bold 16px/1 sans-serif;cursor:grab;display:grid;place-items:center;'+position;
      box.append(button); return button;
    };
    const move = makeHandle('Pindahkan elemen (panah; Shift + panah untuk urutan)', '✥', 'left:0;top:0');
    const resize = makeHandle('Ubah ukuran (tombol panah)', '↘', 'right:0;bottom:0;cursor:nwse-resize');
    const indicator = doc.createElement('div');
    indicator.style.cssText = 'position:absolute;display:none;pointer-events:none;box-sizing:border-box;border:2px solid #6558ed;background:#6558ed18;border-radius:3px';
    const guide = doc.createElement('div');
    guide.style.cssText = 'position:absolute;display:none;pointer-events:none;background:#6558ed';
    const alignmentX = doc.createElement('div'), alignmentY = doc.createElement('div');
    for (const line of [alignmentX, alignmentY]) {
      line.style.cssText = 'position:absolute;display:none;pointer-events:none;background:#4f46e5;box-shadow:0 0 0 1px #ffffff80';
    }
    const label = doc.createElement('div');
    label.style.cssText = 'position:absolute;display:none;pointer-events:none;background:#5146df;color:white;border-radius:5px;padding:4px 7px;font:12px sans-serif';
    const sectionActions=doc.createElement('div');
    sectionActions.style.cssText='position:absolute;display:none;gap:4px;pointer-events:auto;padding:3px;border-radius:7px;background:#fff;box-shadow:0 2px 8px #19154a30';
    const sectionButtons=[['Pindah ke atas', false], ['Pindah ke bawah', true]].map(([text, forward])=>{
      const button=doc.createElement('button');button.type='button';button.textContent=text;
      button.style.cssText='font:600 12px/1.3 sans-serif;color:#4035b3;background:#f1efff;border:1px solid #d5cffc;border-radius:5px;padding:5px 7px;cursor:pointer;touch-action:manipulation';
      button.addEventListener('click', ()=>{
        if (!selected || !options.enabled()) return;
        options.identify(selected);
        if (reorderWithKeyboard(selected, forward)) options.commit(selected);
        refresh();
      });
      sectionActions.append(button);return button;
    });
    overlay.append(box, indicator, guide, alignmentX, alignmentY, label, sectionActions);
    doc.body.append(overlay);
    let selected = null, drag = null, raf = 0, scrollRaf=0, lastScrollTime=0;
    const rect = el => el.getBoundingClientRect();
    // Coordinates from an iframe are converted to the top preview viewport.
    function toTop(view, x, y) {
      for (let frame=view.frameElement;frame;frame=view.frameElement) {
        const r=rect(frame), sx=r.width/(frame.offsetWidth||r.width)||1, sy=r.height/(frame.offsetHeight||r.height)||1;
        x=r.left+(frame.clientLeft+x)*sx;y=r.top+(frame.clientTop+y)*sy;view=frame.ownerDocument.defaultView;
      }
      return {x, y};
    }
    function fromTop(view, x, y) {
      const chain=[];
      for (let frame=view.frameElement;frame;frame=frame.ownerDocument.defaultView.frameElement) chain.push(frame);
      for (const frame of chain.reverse()) {
        const r=rect(frame), sx=r.width/(frame.offsetWidth||r.width)||1, sy=r.height/(frame.offsetHeight||r.height)||1;
        x=(x-r.left)/sx-frame.clientLeft;y=(y-r.top)/sy-frame.clientTop;
      }
      return {x, y};
    }
    function topRect(el) {
      const view=el.ownerDocument.defaultView, r=rect(el);
      const a=toTop(view, r.left, r.top), b=toTop(view, r.right, r.bottom);
      return {left:a.x, top:a.y, right:b.x, bottom:b.y};
    }
    function intersect(a, b) {
      return {left:Math.max(a.left, b.left), top:Math.max(a.top, b.top), right:Math.min(a.right, b.right), bottom:Math.min(a.bottom, b.bottom)};
    }
    function visibleBounds(el) {
      let bounds=topRect(el), node=el;
      while (node) {
        const view=node.ownerDocument.defaultView;
        const a=toTop(view, 0, 0), b=toTop(view, view.innerWidth, view.innerHeight);
        bounds=intersect(bounds, {left:a.x, top:a.y, right:b.x, bottom:b.y});
        for (let p=node.parentElement;p;p=p.parentElement) {
          const style=view.getComputedStyle(p);
          if (/(auto|scroll|hidden|clip)/.test(style.overflowY)) bounds=intersect(bounds, topRect(p));
        }
        node=view.frameElement;
        if (node) bounds=intersect(bounds, topRect(node));
      }
      return bounds;
    }
    function previewBounds() {
      const screen=root.closest('.device-screen') || win.frameElement?.closest('.device-screen');
      const bounds=screen ? visibleBounds(screen) : visibleBounds(root);
      // The sticky dashboard header can cover the top of the preview while
      // the editor page is scrolled. Use the visible edge for auto-scroll.
      const header=win.top.document.querySelector('.topbar');
      if (header) {
        const r=header.getBoundingClientRect();
        if (r.top<=bounds.top && r.bottom>bounds.top && r.right>bounds.left && r.left<bounds.right) bounds.top=r.bottom;
      }
      return bounds;
    }
    function scrollPorts() {
      const ports=[];let node=selected || root;
      while (node) {
        const d=node.ownerDocument, view=d.defaultView;
        for (let p=node.parentElement;p;p=p.parentElement) {
          const style=view.getComputedStyle(p);
          if (/(auto|scroll|overlay)/.test(style.overflowY) && p.scrollHeight>p.clientHeight+1) ports.push(p);
          if (p.matches('.device-screen')) return ports;
        }
        // The outer document itself must not scroll the editor toolbar away.
        if (view.frameElement && d.scrollingElement?.scrollHeight>d.scrollingElement?.clientHeight+1
          && !ports.includes(d.scrollingElement)) ports.push(d.scrollingElement);
        node=view.frameElement;
      }
      return ports;
    }
    function portBounds(port) {
      const view=port.ownerDocument.defaultView;
      if (port===port.ownerDocument.scrollingElement) {
        const a=toTop(view, 0, 0), b=toTop(view, view.innerWidth, view.innerHeight);
        return intersect({left:a.x, top:a.y, right:b.x, bottom:b.y}, previewBounds());
      }
      return intersect(visibleBounds(port), previewBounds());
    }
    function stopAutoScroll() {
      if (scrollRaf) win.cancelAnimationFrame(scrollRaf);
      scrollRaf=0;lastScrollTime=0;
    }
    function autoScroll(time) {
      scrollRaf=0;
      if (!drag || drag.mode!=='move' || !drag.active) { lastScrollTime=0;return; }
      const dt=lastScrollTime?Math.min(32, time-lastScrollTime):16;lastScrollTime=time;
      const pointer=drag.pointer;
      const ports=scrollPorts();
      let scrolled=false;
      for (const port of ports) {
        const bounds=portBounds(port), height=bounds.bottom-bounds.top;
        if (height<20 || pointer.x<bounds.left || pointer.x>bounds.right
          || pointer.y<bounds.top-16 || pointer.y>bounds.bottom+16) continue;
        const edge=Math.min(72, height*.22);
        const up=clamp((bounds.top+edge-pointer.y)/edge, 0, 1);
        const down=clamp((pointer.y-(bounds.bottom-edge))/edge, 0, 1);
        const strength=down-up;
        if (!strength) continue;
        const view=port.ownerDocument.defaultView;
        const a=toTop(view, 0, 0), b=toTop(view, 0, 100), scale=(b.y-a.y)/100||1;
        const delta=Math.sign(strength)*(2+16*Math.abs(strength)**2)*(dt/16)/scale;
        const before=port.scrollTop;
        port.scrollTo({top:before+delta, left:port.scrollLeft, behavior:'instant'});
        if (port.scrollTop!==before) {
          scrolled=true;
          const local=fromTop(win, pointer.x, pointer.y);
          drag.rect=rect(drag.el);
          showPlan(drag, local.x, local.y);refresh();
          break;
        }
      }
      const visible=previewBounds();
      const nearEdge=pointer.x>=visible.left && pointer.x<=visible.right
        && pointer.y>=visible.top-16 && pointer.y<=visible.bottom+16
        && (pointer.y<visible.top+72 || pointer.y>visible.bottom-72);
      if (scrolled || nearEdge) scrollRaf=win.requestAnimationFrame(autoScroll);
      else lastScrollTime=0;
    }
    function place(node, r) {
      Object.assign(node.style, {left:r.left+'px', top:r.top+'px', width:Math.max(0, r.width)+'px', height:Math.max(0, r.height)+'px'});
    }
    function refresh() {
      if (!selected?.isConnected || !options.enabled()) { overlay.style.display='none'; return; }
      if (!overlay.isConnected) doc.body.append(overlay);
      const r = rect(selected);
      overlay.style.display='block'; place(box, r);
      const bounds=previewBounds(), a=fromTop(win, bounds.left, bounds.top), b=fromTop(win, bounds.right, bounds.bottom);
      move.style.top=Math.max(0, a.y-r.top)+'px';
      move.style.left=Math.max(0, a.x-r.left)+'px';
      resize.style.right=Math.max(0, r.right-b.x)+'px';
      resize.style.bottom=Math.max(0, r.bottom-b.y)+'px';
      resize.style.display = resizeAllowed(selected, root) ? 'grid' : 'none';
      move.style.display=kind(selected) && !managed(selected) ? 'grid' : 'none';
      const section=kind(selected)==='section' && !managed(selected);
      const siblings=section?[...selected.parentElement.children].filter(el=>kind(el)==='section'):[];
      const index=siblings.indexOf(selected);
      const up=section && siblings.slice(0, index).some(el=>canPlace(selected, el, root));
      const down=section && siblings.slice(index+1).some(el=>canPlace(selected, el, root));
      const visible=r.bottom>a.y && r.top<b.y && r.right>a.x && r.left<b.x;
      sectionActions.style.display=section && (up||down) && visible && !drag?'flex':'none';
      if (sectionActions.style.display==='flex') {
        sectionButtons[0].disabled=!up;sectionButtons[1].disabled=!down;
        sectionButtons.forEach(button=>{button.style.opacity=button.disabled?'.45':'1';});
        sectionActions.style.left=Math.max(a.x, r.left)+30+'px';
        sectionActions.style.top=Math.max(a.y, r.top)+3+'px';
      }
    }
    function schedule() { if (!raf) raf=win.requestAnimationFrame(()=>{raf=0;refresh();}); }
    function select(el) {
      if (!el && drag) { drag=null; stopAutoScroll(); clearMarks(); }
      selected=el; refresh();
    }
    function clearMarks() { indicator.style.display=guide.style.display=alignmentX.style.display=alignmentY.style.display=label.style.display='none'; }
    function planLocal(el, dx, dy) {
      if (managed(el)) return null;
      const parent=el.parentElement, r=rect(el), p=rect(parent);
      if (r.width>p.width+1 || r.height>p.height+1) return null;
      const existing=el.style.translate;
      if (!existing && win.getComputedStyle(el).translate !== 'none') return null;
      if (existing && existing !== 'none' && !/^-?[\d.]+px(?:\s+-?[\d.]+px)?$/.test(existing)) return null;
      const nums=(existing||'').match(/-?[\d.]+(?=px)/g)?.map(Number)||[0, 0];
      const minX=Math.min(0, p.left-r.left), maxX=Math.max(0, p.right-r.right);
      const minY=Math.min(0, p.top-r.top), maxY=Math.max(0, p.bottom-r.bottom);
      let x=clamp(dx, minX, maxX), y=clamp(dy, minY, maxY);
      const centerX=r.left+r.width/2, centerY=r.top+r.height/2;
      const candidatesX=[p.left+p.width/2], candidatesY=[p.top+p.height/2];
      for (const sibling of parent.children) {
        if (sibling===el || sibling.matches(ui) || !sibling.getClientRects().length) continue;
        const s=rect(sibling);
        if (!s.width || !s.height) continue;
        candidatesX.push(s.left+s.width/2, s.left, s.right);
        candidatesY.push(s.top+s.height/2, s.top, s.bottom);
      }
      function snap(value, center, candidates, min, max) {
        let best=7, delta=value, line=null;
        for (const candidate of candidates) {
          const shift=candidate-center, distance=Math.abs(shift-value);
          if (distance<best && shift>=min && shift<=max) { best=distance;delta=shift;line=candidate; }
        }
        return {delta, line};
      }
      const sx=snap(x, centerX, candidatesX, minX, maxX), sy=snap(y, centerY, candidatesY, minY, maxY);
      x=sx.delta; y=sy.delta;
      const scaleX=r.width/(el.offsetWidth||r.width)||1, scaleY=r.height/(el.offsetHeight||r.height)||1;
      return {x, y, guideX:sx.line, guideY:sy.line, value:(nums[0]+x/scaleX)+'px '+((nums[1]||0)+y/scaleY)+'px'};
    }
    function planResize(el, dx) {
      const target=resizeTarget(el, root);
      if (!target) return null;
      const r=rect(target), p=rect(target.parentElement);
      const parentStyle=win.getComputedStyle(target.parentElement);
      const grid=parentStyle.display.includes('grid');
      const row=parentStyle.display.includes('flex') && parentStyle.flexDirection.startsWith('row')
        && target.parentElement.children.length>1;
      const previousPercent=target.style.width.match(/^([\d.]+)%$/);
      const basis=grid ? (previousPercent ? r.width/(Number(previousPercent[1])/100) : r.width) : p.width;
      const max=grid||row?Math.min(r.width, basis):p.width;
      const scale=r.width/(target.offsetWidth||r.width)||1;
      // Bounds are measured in viewport pixels, including preview zoom.
      const min=Math.min(80*scale, r.width*.75, max);
      const width=clamp(r.width+dx, min, max);
      if (!p.width || !r.width) return null;
      const ratio=parentStyle && win.getComputedStyle(target).aspectRatio.match(/^([\d.]+)(?:\s*\/\s*([\d.]+))?$/);
      return {target, width:(width/basis*100).toFixed(3)+'%', pixels:width,
        ratio:ratio?Number(ratio[1])/Number(ratio[2]||1):r.width/Math.max(r.height, 1)};
    }
    function applyLocal(el, plan) { if (!plan || (!plan.x && !plan.y)) return false; el.style.translate=plan.value; return true; }
    function applyResize(el, plan) {
      if (!plan) return false;
      const target=plan.target;
      target.style.width=plan.width; target.style.maxWidth='100%';
      if (target===el && kind(el)==='image') {
        el.style.height='auto'; el.style.aspectRatio=String(plan.ratio);
        if (el.tagName==='IMG') {
          const fit=win.getComputedStyle(el).objectFit;
          if (!fit || fit==='fill') el.style.objectFit='cover';
        }
        else el.style.backgroundSize='cover';
      }
      return true;
    }
    function destination(x, y, el) {
      const stack=doc.elementsFromPoint(x, y).filter(n=>!n.closest(ui));
      let incompatible=false;
      for (const n of stack) {
        for (let target=n;target && target!==root;target=target.parentElement) {
          if (canPlace(el, target, root)) {
            const r=rect(target), parent=target.parentElement, layout=win.getComputedStyle(parent);
            const horizontal=(layout.display.includes('flex') && layout.flexDirection.startsWith('row'))
              || (layout.display.includes('grid') && [...parent.children].some(sibling => {
                if (sibling===target || sibling===el || sibling.matches(ui)) return false;
                const s=rect(sibling); return Math.abs(s.top-r.top)<Math.min(12, r.height/3) && Math.abs(s.left-r.left)>12;
              }));
            const before=horizontal ? x<r.left+r.width/2 : y<r.top+r.height/2;
            return {target, before, horizontal, r};
          }
          if (kind(target) && target!==el && !target.contains(el) && !el.contains(target)) incompatible=true;
        }
      }
      return incompatible ? {invalid:true} : null;
    }
    function showPlan(d, x, y) {
      clearMarks();
      const dx=x-d.x, dy=y-d.y;
      if (d.mode==='resize') {
        d.plan=planResize(d.el, dx); d.destination=null;
        if (d.plan) { const r=rect(d.plan.target), width=d.plan.pixels;
          place(indicator, {left:r.left, top:r.top, width, height:width/d.plan.ratio}); indicator.style.display='block'; }
        return;
      }
      d.destination=destination(x, y, d.el);
      if (d.destination && !d.destination.invalid) {
        const {r, before, horizontal}=d.destination;
        place(guide, horizontal ? {left:before?r.left:r.right, top:r.top, width:3, height:r.height}
          : {left:r.left, top:before?r.top:r.bottom, width:r.width, height:3});
        guide.style.display='block'; d.plan=null;
      } else {
        d.plan=planLocal(d.el, dx, dy);
        const r=d.rect, p=d.el.parentElement && rect(d.el.parentElement);
        const valid=!d.destination?.invalid && d.plan && x>=p.left && x<=p.right && y>=p.top && y<=p.bottom;
        place(indicator, {left:r.left+(d.plan?.x||0), top:r.top+(d.plan?.y||0), width:r.width, height:r.height});
        indicator.style.borderColor=valid?'#6558ed':'#c83250'; indicator.style.display='block';
        label.textContent=valid?'Posisi lokal':'Lokasi tidak valid';
        Object.assign(label.style, {left:clamp(x+12, 0, Math.max(0, win.innerWidth-130))+'px', top:Math.max(0, y-26)+'px', display:'block'});
        if (valid && d.plan) {
          const p=rect(d.el.parentElement);
          if (d.plan.guideX!==null) {
            place(alignmentX, {left:d.plan.guideX, top:p.top, width:2, height:p.height});alignmentX.style.display='block';
          }
          if (d.plan.guideY!==null) {
            place(alignmentY, {left:p.left, top:d.plan.guideY, width:p.width, height:2});alignmentY.style.display='block';
          }
        }
        if (!valid) d.plan=null;
      }
    }
    function start(e, mode, element=selected) {
      if (!element || managed(element) || !options.enabled() || e.button!==0 || drag) return;
      e.preventDefault();e.stopPropagation();options.identify(element);
      selected=element; options.select?.(element);
      drag={el:element, mode, id:e.pointerId, pointerType:e.pointerType, x:e.clientX, y:e.clientY, rect:rect(element), plan:null, destination:null,
        pointer:toTop(win, e.clientX, e.clientY), active:false};
      // A card's pointerdown bubbles to the canvas root. Capturing on the
      // root retargets pointerup/click to the body and replaces the card
      // selection. Keep capture on the card or the actual handle instead.
      const capture = e.currentTarget === root ? element : e.currentTarget;
      try { capture?.setPointerCapture?.(e.pointerId); } catch (_) { /* synthetic pointer */ }
    }
    function motion(e) {
      if (!drag || drag.id!==e.pointerId) return;
      e.preventDefault();
      if (Math.hypot(e.clientX-drag.x, e.clientY-drag.y)<(drag.pointerType==='touch'?8:4) && !drag.plan && !drag.destination) return;
      drag.pointer=toTop(win, e.clientX, e.clientY);drag.active=true;
      if (drag.mode==='move' && !scrollRaf) scrollRaf=win.requestAnimationFrame(autoScroll);
      showPlan(drag, e.clientX, e.clientY);
    }
    function finish(e, cancel) {
      if (!drag || drag.id!==e.pointerId) return;
      stopAutoScroll();
      const d=drag;drag=null;clearMarks();
      if (!cancel) {
        let changed=false;
        if (d.mode==='resize') changed=applyResize(d.el, d.plan);
        else if (d.destination && !d.destination.invalid) {
          const {target, before}=d.destination;
          if (canPlace(d.el, target, root)) { target.parentElement.insertBefore(d.el, before?target:target.nextSibling); changed=true; }
        } else if (!d.destination?.invalid) changed=applyLocal(d.el, d.plan);
        if (changed) options.commit(d.el);
      }
      refresh();
    }
    function reorderWithKeyboard(el, forward) {
      const candidates=[...root.querySelectorAll(cards+','+sections+','+items+',.mk-img')].filter(node=>kind(node)===kind(el));
      const index=candidates.indexOf(el);
      if (index<0) return false;
      const ordered=forward?candidates.slice(index+1):candidates.slice(0, index).reverse();
      const target=ordered.find(node=>canPlace(el, node, root));
      if (!target) return false;
      target.parentElement.insertBefore(el, forward?target.nextSibling:target);
      return true;
    }
    const directStart=e=>{
      // Touching the canvas must allow native scrolling. Move using the selected element's handle.
      if (e.pointerType==='touch') return;
      const target=e.target;
      if (target.closest(ui+',input,textarea,select,button,a,[contenteditable=true]') || kind(target)!=='card') return;
      start(e, 'move', target);
    };
    root.addEventListener('pointerdown', directStart);
    doc.addEventListener('pointermove', motion, true);
    doc.addEventListener('pointerup', e=>finish(e, false), true);
    doc.addEventListener('pointercancel', e=>finish(e, true), true);
    doc.addEventListener('keydown', e=>{if(e.key==='Escape'&&drag) finish({pointerId:drag.id}, true);}, true);
    for (const [button, mode] of [[move, 'move'], [resize, 'resize']]) {
      button.addEventListener('pointerdown', e=>start(e, mode));
      button.addEventListener('lostpointercapture', e=>finish(e, true));
      button.addEventListener('keydown', e=>{
        if (e.key==='Escape' && drag) { finish({pointerId:drag.id}, true);return; }
        const arrows={ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]};
        if (!arrows[e.key] || !selected || !options.enabled()) return;
        e.preventDefault();e.stopPropagation();options.identify(selected);
        const [x, y]=arrows[e.key], step=e.shiftKey?10:2;
        const changed=mode==='resize' ? applyResize(selected, planResize(selected, (x||y)*step))
          : e.shiftKey ? reorderWithKeyboard(selected, x+y>0)
          : applyLocal(selected, planLocal(selected, x*step, y*step));
        if (changed) options.commit(selected);refresh();
      });
    }
    const views=[];for(let view=win;view;view=view.frameElement?.ownerDocument.defaultView) {
      views.push(view);view.addEventListener('scroll', schedule, true);view.addEventListener('resize', schedule);
    }
    const parentListeners=[];
    for(const view of views.slice(1)) {
      const parentDoc=view.document;
      const parentMove=e=>{
        if(!drag || drag.id!==e.pointerId) return;
        const top=toTop(view, e.clientX, e.clientY), local=fromTop(win, top.x, top.y);
        motion({pointerId:e.pointerId, clientX:local.x, clientY:local.y, preventDefault:()=>e.preventDefault()});
      };
      const parentUp=e=>finish(e, false), parentCancel=e=>finish(e, true);
      const parentKey=e=>{if(e.key==='Escape'&&drag)finish({pointerId:drag.id}, true);};
      parentDoc.addEventListener('pointermove', parentMove, true);parentDoc.addEventListener('pointerup', parentUp, true);
      parentDoc.addEventListener('pointercancel', parentCancel, true);parentDoc.addEventListener('keydown', parentKey, true);
      parentListeners.push(()=>{parentDoc.removeEventListener('pointermove', parentMove, true);parentDoc.removeEventListener('pointerup', parentUp, true);
        parentDoc.removeEventListener('pointercancel', parentCancel, true);parentDoc.removeEventListener('keydown', parentKey, true);});
    }
    return {select, refresh, destroy(){stopAutoScroll();overlay.remove();parentListeners.forEach(fn=>fn());for(const view of views){view.removeEventListener('scroll', schedule, true);view.removeEventListener('resize', schedule);}if(raf)win.cancelAnimationFrame(raf);}};
  }
  return {attach, kind, canPlace, resizeAllowed};
});
