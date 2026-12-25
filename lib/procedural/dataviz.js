// ===== procedural/dataviz.js — 3D bars and a 3D timeline (numbers drawn by HTML labels, not in 3D) =====
//   PROC.bars3d(THREE,{values:[..], colors:[..]|color, maxH:5, w:.8, gap:.45, depth:.8, base:true, highlight:-1}) → B
//        B.group ; B.grow(t, starts[] | t0, dur=.8) sets heights (spring) ; B.top(i) → Vector3 of bar i's top (anchor a label there)
//   PROC.timeline3d(THREE,{events:[{at:-500,label?}...], from, to, length:14, color, tick:100}) → TL
//        TL.group ; TL.x(at) → world x of a date ; TL.show(p) draws the axis 0..1 ; TL.pop(i, p) shows event i's marker ; TL.point(i) → Vector3
(function () {
  const PROC = window.PROC;
  PROC.bars3d = function (T, o = {}) {
    const v = o.values || [1, 2, 3], mx = Math.max(...v.map(Math.abs)) || 1, H = o.maxH || 5, w = o.w || .8, gap = o.gap || .45, dp = o.depth || .8, g = new T.Group(), bars = [];
    const tot = v.length * w + (v.length - 1) * gap;
    if (o.base !== false) { const b = new T.Mesh(new T.BoxGeometry(tot + 1, .12, dp + 1), PROC.mat(T, '#E9E4D8')); b.position.y = -.06; b.receiveShadow = true; g.add(b); }
    v.forEach((val, i) => { const col = Array.isArray(o.colors) ? o.colors[i % o.colors.length] : (i === o.highlight ? (o.accent || '#F26B1D') : (o.color || '#8FA3B5'));
      const geo = new T.BoxGeometry(w, 1, dp); geo.translate(0, .5, 0); const m = new T.Mesh(geo, PROC.mat(T, col)); m.position.x = -tot / 2 + w / 2 + i * (w + gap);
      m.userData.h = val / mx * H; m.scale.y = .0001; g.add(m); bars.push(m); });
    PROC.shadows(g, true, true); PROC.outline(T, g, { width: .02 });
    const B = { group: g, bars };
    B.grow = function (t, st, dur = .8) { bars.forEach((m, i) => { const t0 = Array.isArray(st) ? st[i] : st + i * .12, p = PROC.P(t, t0, t0 + dur);
      const s = p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(11 * p); m.scale.y = Math.max(.0001, s * m.userData.h); m.visible = p > 0; }); };
    B.top = i => new T.Vector3(bars[i].position.x, bars[i].scale.y + .05, 0).applyMatrix4(g.matrixWorld);
    return B;
  };
  PROC.timeline3d = function (T, o = {}) {
    const ev = o.events || [], from = o.from == null ? Math.min(...ev.map(e => e.at)) : o.from, to = o.to == null ? Math.max(...ev.map(e => e.at)) : o.to;
    const L = o.length || 14, g = new T.Group(), col = o.color || '#24456e', acc = o.accent || '#F26B1D';
    const X = at => -L / 2 + (at - from) / ((to - from) || 1) * L;
    const axisGeo = new T.BoxGeometry(L, .06, .06); axisGeo.translate(L / 2, 0, 0); const axis = new T.Mesh(axisGeo, PROC.mat(T, col)); axis.position.x = -L / 2; g.add(axis);
    const ticks = []; if (o.tick) for (let a = Math.ceil(from / o.tick) * o.tick; a <= to; a += o.tick) { const tk = new T.Mesh(new T.BoxGeometry(.03, .25, .03), PROC.mat(T, col)); tk.position.set(X(a), .12, 0); g.add(tk); ticks.push(tk); }
    const marks = ev.map(e => { const m = new T.Group(); m.position.x = X(e.at); const stem = new T.Mesh(new T.CylinderGeometry(.025, .025, 1, 8), PROC.mat(T, col)); stem.position.y = .5;
      const head = new T.Mesh(new T.SphereGeometry(.16, 16, 12), PROC.mat(T, e.color || acc)); head.position.y = 1.05; m.add(stem, head); m.scale.setScalar(.0001); g.add(m); return m; });
    PROC.shadows(g, true, false);
    return { group: g, x: X, marks,
      show(p) { axis.scale.x = Math.max(.0001, p); ticks.forEach(tk => tk.visible = (tk.position.x + L / 2) / L <= p); },
      pop(i, p) { const s = p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(11 * p); marks[i].scale.setScalar(Math.max(.0001, s)); },
      point(i) { return new T.Vector3(marks[i].position.x, 1.2, 0).applyMatrix4(g.matrixWorld); } };
  };
})();
