// ===== vx_labels.js — diegetic keywords pinned to 3D anchors (no cards) =====
//   VXL.add({text, at:[x,y,z] | Object3D | (t)=>Vector3, t0, t1, off:[dx,dy] px, size (≥ 22), sub, color, lead:true})
//   sub-line size = max(22, size/2) px (SKILL §15b L6: in-scene text ≥ 22 px at 720 width)
//   Each label: glowing anchor dot + leader line + one keyword (Vazirmatn 800); fades/rises in, fades/rises out.
//   Labels are clamped inside the safe box (below the top IG UI + logo, above the subtitles, left of the IG button column);
//   v2.1.0 fixes: (1) the IG right-button column test uses the label's BOTTOM edge (a label centred just above y 640 could
//   still stick into the column), (2) a label whose anchor leaves the frame (or goes behind the camera) is hidden together with
//   its dot/leader instead of being pinned to the frame edge with a leader line running off-screen, (3) labels that are on
//   screen at the same time are pushed apart vertically (deterministic declutter) so two boxes never overlap, (4) `VXL.measure`
//   reports the visual box (with the intro rise/scale), the anchor state and opacity → `vx.py check` LABEL GATE.
//   VXL.report() returns every label's clamping at its mid time, used by `vx.py check` (a clamped label = badly placed).
(function () {
  const VXL = window.VXL = { list: [] };
  const BOX = { x0: 34, x1: 686, y0: 250, y1: 880 };   // keep labels away from logo (≤240) and subtitles (≥ 900)
  VXL.BOX = BOX;
  const MARGIN = 24;                                   // anchor margin outside the frame before the label is hidden
  const GAP = 16;                                      // minimum gap kept between two labels on screen together (covers the 14 px intro rise)
  let svg, ctr;
  VXL.init = function () {
    ctr = VX.el.lbl;
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible'; ctr.appendChild(svg);
    VX.on(30, upd);
  };
  VXL.add = function (o) {
    const L = Object.assign({ off: [0, -90], size: 34, color: (window.META.accent || ['#38d8ff'])[0], lead: true }, o);
    L.el = E('div', ctr, `position:absolute;left:0;top:0;white-space:nowrap;font-family:Vaz;font-weight:800;font-size:${L.size}px;color:#fff;direction:rtl;
      text-shadow:0 0 14px ${L.color}aa,0 2px 8px rgba(0,0,0,.85);will-change:transform`, `<div class=t>${L.text}</div>` + (L.sub ? `<div class=s style="font-size:${Math.max(22, Math.round(L.size * .5))}px;font-weight:600;opacity:.85;direction:ltr;text-align:center;letter-spacing:1px;margin-top:-2px">${L.sub}</div>` : ''));
    L.bar = E('div', L.el, `height:3px;border-radius:2px;margin:4px auto 0;background:linear-gradient(90deg,transparent,${L.color},transparent);box-shadow:0 0 10px ${L.color}`);
    const ns = 'http://www.w3.org/2000/svg';
    L.line = document.createElementNS(ns, 'line'); L.line.setAttribute('stroke', L.color); L.line.setAttribute('stroke-width', '2'); L.line.setAttribute('stroke-linecap', 'round'); L.line.style.filter = `drop-shadow(0 0 4px ${L.color})`;
    L.dot = document.createElementNS(ns, 'circle'); L.dot.setAttribute('r', '5'); L.dot.setAttribute('fill', '#fff'); L.dot.style.filter = `drop-shadow(0 0 6px ${L.color})`;
    svg.appendChild(L.line); svg.appendChild(L.dot);
    VXL.list.push(L); return L;
  };
  const V = () => new THREE.Vector3();
  function anchor(L, t) {
    if (typeof L.at === 'function') return L.at(t);
    if (L.at && L.at.isObject3D) return L.at.getWorldPosition(V());
    return V().set(...L.at);
  }
  function project(v) { const c = VX3.X.camera; const p = v.clone().project(c); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, front: p.z < 1 && p.z > -1 }; }
  function place(L, t) {
    const a = project(anchor(L, t)); const w = L.el.offsetWidth, h = L.el.offsetHeight;
    const onscreen = a.front && a.x >= -MARGIN && a.x <= W + MARGIN && a.y >= -MARGIN && a.y <= H + MARGIN;
    let cx = a.x + L.off[0], cy = a.y + L.off[1];
    const row = cy + h / 2 > SAFE.rightColTop;               // bottom edge enters the IG button row → stay left of SAFE.rightCol
    const x0 = BOX.x0 + w / 2, x1 = Math.min(BOX.x1, row ? SAFE.rightCol : BOX.x1) - w / 2, y0 = BOX.y0 + h / 2, y1 = BOX.y1 - h / 2;
    const nx = cl(cx, x0, x1), ny = cl(cy, y0, y1), clamp = Math.hypot(nx - cx, ny - cy);
    return { a, cx: nx, cy: ny, w, h, clamp, onscreen, x0, x1, y0, y1 };
  }
  const isOn = (L, t) => t >= L.t0 - .02 && t <= L.t1 + .4;
  // layout(t): placements of every visible label at t + deterministic vertical declutter (labels on screen together never overlap)
  function layout(t) {
    const items = [];
    for (const L of VXL.list) {
      if (!isOn(L, t)) { items.push({ L, on: false }); continue; }
      if (L.el.style.display === 'none' || !L.el.style.display) L.el.style.display = 'block';   // offsetWidth is 0 while display:none
      const q = place(L, t);
      items.push({ L, on: q.onscreen, q, y: q.cy });
    }
    const taken = [];
    for (let i = 0; i < items.length; i++) {
      const a = items[i]; if (!a.on) continue;
      const lo = a.q.y0, hi = a.q.y1, step = a.q.h + GAP;
      const ovAt = y => { let o = 0; const x0 = a.q.cx - a.q.w / 2, x1 = a.q.cx + a.q.w / 2, y0 = y - a.q.h / 2, y1 = y + a.q.h / 2;
        for (const b of taken) { if (Math.min(x1, b.x1) - Math.max(x0, b.x0) <= 0) continue; const iy = Math.min(y1, b.y1) - Math.max(y0, b.y0); if (iy > -2) o += iy + 2; } return o; };
      let bestY = ovAt(a.y) === 0 ? a.y : null, bestOv = bestY === null ? ovAt(a.y) : 0;
      for (let k = 1; bestY === null && k <= 10; k++) {
        for (const ny of [a.y + k * step, a.y - k * step]) if (ny >= lo - .5 && ny <= hi + .5 && ovAt(ny) === 0) { bestY = ny; break; }
      }
      if (bestY === null) { for (let k = 1; k <= 10; k++) for (const ny of [a.y + k * step, a.y - k * step]) if (ny >= lo - .5 && ny <= hi + .5) { const o = ovAt(ny); if (o < bestOv) { bestOv = o; bestY = ny; } } }
      a.y = bestY === null ? a.y : bestY;
      // a vertical push can move the bottom edge into the IG button row → re-apply the horizontal clamp
      if (a.y + a.q.h / 2 > SAFE.rightColTop && a.q.cx + a.q.w / 2 > SAFE.rightCol) a.q.cx = Math.max(a.q.x0, Math.min(a.q.x1, SAFE.rightCol - a.q.w / 2));
      taken.push({ x0: a.q.cx - a.q.w / 2, x1: a.q.cx + a.q.w / 2, y0: a.y - a.q.h / 2, y1: a.y + a.q.h / 2 });
    }
    return items;
  }
  function draw(L, t, q, y) {
    const pin = cl((t - L.t0) / .28), rev = eo(cl((t - L.t0 - .12) / .45)), out = cl((t - L.t1) / .4);
    const op = 1 - out;
    // reveal = opacity + rise + slight scale (NO clip-path wipe: it cuts Persian glyphs mid-word; NO CSS blur: SwiftShader raster blocks)
    L.el.style.transform = `translate(${(q.cx - q.w / 2).toFixed(1)}px,${(y - q.h / 2 + 14 * (1 - rev) - 14 * out).toFixed(1)}px) scale(${(.94 + .06 * rev).toFixed(3)})`;
    L.el.style.opacity = (op * rev).toFixed(3);
    L.bar.style.width = `${Math.round(q.w * .9 * rev)}px`;
    // leader from anchor dot to the label's nearest edge
    const ey = y + (q.a.y > y ? q.h / 2 : -q.h / 2) * .9, ex = q.cx;
    const lx = q.a.x + (ex - q.a.x) * eo(pin), ly = q.a.y + (ey - q.a.y) * eo(pin);
    L.line.setAttribute('x1', q.a.x); L.line.setAttribute('y1', q.a.y); L.line.setAttribute('x2', lx); L.line.setAttribute('y2', ly);
    L.line.setAttribute('opacity', op * .9); L.dot.setAttribute('cx', q.a.x); L.dot.setAttribute('cy', q.a.y); L.dot.setAttribute('opacity', op * Math.min(1, pin * 2));
    L.dot.setAttribute('r', 4 + 1.5 * Math.sin(t * 6));
  }
  function upd(t) {
    const items = layout(t);
    for (const it of items) {
      const L = it.L, vis = it.on;
      L.el.style.display = vis ? 'block' : 'none'; L.line.style.display = vis && L.lead ? 'block' : 'none'; L.dot.style.display = vis && L.lead ? 'block' : 'none';
      if (!vis) continue;
      draw(L, t, it.q, it.y);
    }
  }
  VXL.report = function () {
    // evaluated by `vx.py check` after the world is built: seeks each label's middle and records clamping (needs a seek per label)
    return VXL.list.map(L => ({ text: L.text, t0: L.t0, t1: L.t1 }));
  };
  // fs / sfs = rendered font size (px) of the keyword and its sub-line → `check` LABEL SIZE gate (SKILL §15b L6: ≥ 22 px at 720 width)
  // also returns the final (decluttered) box, the visual box incl. intro rise/scale, anchor state and opacity → label-overlap gate
  VXL.measure = function (L, t) {
    if (Math.abs((window.T || 0) - t) > 1e-6) seek(t);
    const items = layout(t), it = items[VXL.list.indexOf(L)] || { q: place(L, t), y: place(L, t).cy, on: true };
    const q = it.q, fpx = e => e ? parseFloat(getComputedStyle(e).fontSize) : null;
    const S = window.VX_SCALE || 1, st = document.getElementById('stage').getBoundingClientRect(), r = L.el.getBoundingClientRect();
    const vb = (L.el.style.display === 'none' || !q.onscreen) ? null : { x0: Math.round((r.left - st.left) / S), y0: Math.round((r.top - st.top) / S), x1: Math.round((r.right - st.left) / S), y1: Math.round((r.bottom - st.top) / S) };
    if (!q.onscreen) L.el.style.display = 'none';   // layout() may have shown it only to measure its width
    return { text: L.text, t, clamp: Math.round(q.clamp), x: Math.round(q.cx), y: Math.round(it.y != null ? it.y : q.cy), w: q.w, h: q.h,
      ax: Math.round(q.a.x), ay: Math.round(q.a.y), fs: fpx(L.el.querySelector('.t')), sfs: fpx(L.el.querySelector('.s')),
      onscreen: q.onscreen !== false, front: q.a.front !== false, op: parseFloat(L.el.style.opacity || '1'), vb };
  };
})();
