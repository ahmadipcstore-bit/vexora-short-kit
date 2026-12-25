// ===== procedural/architecture.js — kit for historical / civic scenes =====
// All parts sit on y=0, centred on x/z, units ≈ metres. Each returns a THREE.Group (outline applied when PROC.style.outline).
//   PROC.arch.column(T,{h:6,r:.35,fluted:20,order:'doric'|'ionic'|'persian',color})
//   PROC.arch.arch(T,{w:3,h:4,depth:.8,thick:.5,color})               round arch on two piers
//   PROC.arch.wall(T,{len:10,h:3,thick:.6,crenel:true,color})          straight wall, optional crenellations
//   PROC.arch.tower(T,{r:1.4,h:7,roof:'cone'|'dome'|'flat',crenel:true,color,roofColor})
//   PROC.arch.dome(T,{r:3,drum:1.5,color,domeColor,lantern:true})     drum + dome (mosque / basilica)
//   PROC.arch.building(T,{w:4,d:4,floors:3,floorH:1.2,color,windowColor,roof:'flat'|'gable'})
//   PROC.arch.temple(T,{cols:6,sides:true,w:8,d:12,h:5,color})          stylobate + colonnade + pediment
//   PROC.arch.pyramid(T,{base:10,h:6.5,steps:0 (0 = smooth),color})
//   PROC.arch.rise(obj,p)  build-up reveal: scales y 0→1 with a spring (pure) — use for "the city grows" beats
(function () {
  const PROC = window.PROC, A = PROC.arch = {};
  const pal = () => PROC.pal('history');
  const M = (T, c, o) => PROC.mat(T, c, o);
  const fin = (T, g) => { PROC.shadows(g, true, true); PROC.outline(T, g, { width: .025 }); return g; };
  A.column = function (T, o = {}) {
    const p = pal(), h = o.h || 6, r = o.r || .35, col = o.color || p.stone, g = new T.Group();
    const base = new T.Mesh(new T.CylinderGeometry(r * 1.35, r * 1.45, h * .06, 24), M(T, col)); base.position.y = h * .03; g.add(base);
    const n = o.fluted == null ? 20 : o.fluted, prof = [];
    if (n) { const sh = new T.Shape(); for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, rr = r * (1 - .06 * Math.max(0, Math.sin(a * n))); i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      const sg = new T.ExtrudeGeometry(sh, { depth: h * .82, bevelEnabled: false, curveSegments: 4 }); sg.rotateX(-Math.PI / 2);
      const shaft = new T.Mesh(sg, M(T, col)); shaft.position.y = h * .06; g.add(shaft); }
    else { const shaft = new T.Mesh(new T.CylinderGeometry(r * .92, r, h * .82, 24), M(T, col)); shaft.position.y = h * .06 + h * .41; g.add(shaft); }
    const order = o.order || 'doric', top = h * .88;
    if (order === 'persian') {   // double-bull style capital, stylised as two blocks
      const cap = new T.Mesh(new T.BoxGeometry(r * 4.4, h * .07, r * 1.4), M(T, p.stone2)); cap.position.y = top + h * .05; g.add(cap);
      [-1, 1].forEach(s => { const b = new T.Mesh(new T.SphereGeometry(r * .75, 14, 10), M(T, p.stone2)); b.scale.set(1.4, .9, .9); b.position.set(s * r * 1.5, top + h * .02, 0); g.add(b); });
    } else {
      const ech = new T.Mesh(new T.CylinderGeometry(r * 1.3, r * .95, h * .05, 24), M(T, col)); ech.position.y = top + h * .025; g.add(ech);
      const ab = new T.Mesh(new T.BoxGeometry(r * 2.8, h * .06, r * 2.8), M(T, col)); ab.position.y = top + h * .08; g.add(ab);
      if (order === 'ionic') [-1, 1].forEach(s => { const v = new T.Mesh(new T.TorusGeometry(r * .35, r * .12, 8, 20), M(T, col)); v.position.set(s * r * 1.1, top + h * .04, r * .7); g.add(v); });
    }
    return fin(T, g);
  };
  A.arch = function (T, o = {}) {
    const p = pal(), w = o.w || 3, h = o.h || 4, d = o.depth || .8, th = o.thick || .5, col = o.color || p.stone, g = new T.Group();
    const sh = new T.Shape(); const ow = w / 2 + th, sp = h - w / 2;
    sh.moveTo(-ow, 0); sh.lineTo(-ow, h + th * .6); sh.lineTo(ow, h + th * .6); sh.lineTo(ow, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, sp);
    sh.absarc(0, sp, w / 2, 0, Math.PI, false); sh.lineTo(-w / 2, 0); sh.lineTo(-ow, 0);
    const ge = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 24 }); ge.translate(0, 0, -d / 2);
    g.add(new T.Mesh(ge, M(T, col))); return fin(T, g);
  };
  A.wall = function (T, o = {}) {
    const p = pal(), L = o.len || 10, h = o.h || 3, th = o.thick || .6, col = o.color || p.stone2, g = new T.Group();
    const m = new T.Mesh(new T.BoxGeometry(L, h, th), M(T, col)); m.position.y = h / 2; g.add(m);
    if (o.crenel !== false) { const n = Math.max(2, Math.floor(L / .9)); for (let i = 0; i < n; i += 2) { const b = new T.Mesh(new T.BoxGeometry(L / n * .95, h * .12, th * 1.05), M(T, col)); b.position.set(-L / 2 + (i + .5) * L / n, h + h * .06, 0); g.add(b); } }
    return fin(T, g);
  };
  A.tower = function (T, o = {}) {
    const p = pal(), r = o.r || 1.4, h = o.h || 7, col = o.color || p.stone2, g = new T.Group();
    const body = new T.Mesh(new T.CylinderGeometry(r * .94, r, h, 28), M(T, col)); body.position.y = h / 2; g.add(body);
    if (o.crenel !== false) for (let i = 0; i < 12; i += 2) { const a = i / 12 * Math.PI * 2, b = new T.Mesh(new T.BoxGeometry(r * .42, r * .35, r * .28), M(T, col)); b.position.set(Math.cos(a) * r * .9, h + r * .17, Math.sin(a) * r * .9); b.rotation.y = -a; g.add(b); }
    const roof = o.roof || 'cone', rc = o.roofColor || p.terracotta;
    if (roof === 'cone') { const c = new T.Mesh(new T.ConeGeometry(r * 1.1, r * 2.2, 28), M(T, rc)); c.position.y = h + r * 1.1 + (o.crenel !== false ? r * .3 : 0); g.add(c); }
    if (roof === 'dome') { const c = new T.Mesh(new T.SphereGeometry(r * .95, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M(T, rc)); c.position.y = h; g.add(c); }
    for (let k = 0; k < 3; k++) { const wdw = new T.Mesh(new T.BoxGeometry(r * .25, r * .5, .05), M(T, p.ink)); const a = k * 2.1; wdw.position.set(Math.sin(a) * r * .99, h * (.45 + k * .15), Math.cos(a) * r * .99); wdw.rotation.y = a; wdw.userData.noOutline = true; g.add(wdw); }
    return fin(T, g);
  };
  A.dome = function (T, o = {}) {
    const p = pal(), r = o.r || 3, dr = o.drum == null ? 1.5 : o.drum, g = new T.Group();
    const drum = new T.Mesh(new T.CylinderGeometry(r, r, dr, 40), M(T, o.color || p.stone)); drum.position.y = dr / 2; g.add(drum);
    const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.15)); }
    const dm = new T.Mesh(new T.LatheGeometry(pts, 40), M(T, o.domeColor || '#5f9ea0')); dm.position.y = dr; g.add(dm);
    if (o.lantern !== false) { const l = new T.Mesh(new T.CylinderGeometry(r * .12, r * .14, r * .45, 12), M(T, o.color || p.stone)); l.position.y = dr + r * 1.15 + r * .2; g.add(l);
      const tip = new T.Mesh(new T.ConeGeometry(r * .07, r * .3, 10), M(T, p.bronze)); tip.position.y = dr + r * 1.15 + r * .58; g.add(tip); }
    return fin(T, g);
  };
  A.building = function (T, o = {}) {
    const p = pal(), w = o.w || 4, d = o.d || 4, fl = o.floors || 3, fh = o.floorH || 1.2, H = fl * fh, g = new T.Group();
    const b = new T.Mesh(new T.BoxGeometry(w, H, d), M(T, o.color || p.stone)); b.position.y = H / 2; g.add(b);
    const wc = o.windowColor || p.ink, nx = Math.max(1, Math.floor(w / 1.1)), nz = Math.max(1, Math.floor(d / 1.1));
    const wm = M(T, wc), wg = new T.BoxGeometry(.42, fh * .45, .04);
    for (let f = 0; f < fl; f++) for (let s = 0; s < 4; s++) { const n = s % 2 ? nz : nx, len = s % 2 ? d : w;
      for (let i = 0; i < n; i++) { const m = new T.Mesh(wg, wm); m.userData.noOutline = true; const u = -len / 2 + (i + .5) * len / n, y = f * fh + fh * .55;
        if (s === 0) m.position.set(u, y, d / 2 + .02); if (s === 2) { m.position.set(u, y, -d / 2 - .02); }
        if (s === 1) { m.position.set(w / 2 + .02, y, u); m.rotation.y = Math.PI / 2; } if (s === 3) { m.position.set(-w / 2 - .02, y, u); m.rotation.y = Math.PI / 2; } g.add(m); } }
    if (o.roof === 'gable') { const sh = new T.Shape([new T.Vector2(-w / 2 - .2, 0), new T.Vector2(w / 2 + .2, 0), new T.Vector2(0, w * .38)]);
      const rg = new T.ExtrudeGeometry(sh, { depth: d + .3, bevelEnabled: false }); rg.translate(0, 0, -(d + .3) / 2); const r = new T.Mesh(rg, M(T, p.terracotta)); r.position.y = H; g.add(r); }
    return fin(T, g);
  };
  A.temple = function (T, o = {}) {
    const p = pal(), n = o.cols || 6, w = o.w || 8, d = o.d || 12, h = o.h || 5, g = new T.Group(), col = o.color || p.stone;
    for (let s = 0; s < 3; s++) { const st = new T.Mesh(new T.BoxGeometry(w + 1.2 - s * .4, .25, d + 1.2 - s * .4), M(T, col)); st.position.y = .125 + s * .25; g.add(st); }
    const y0 = .75, cr = Math.min(.32, w / n * .22), put = (x, z) => { const c = A.column(T, { h, r: cr, fluted: 12, color: col }); c.position.set(x, y0, z); g.add(c); };
    for (let i = 0; i < n; i++) { const x = -w / 2 + .3 + i * (w - .6) / (n - 1); put(x, d / 2 - .3); put(x, -d / 2 + .3); }
    if (o.sides !== false) { const m = Math.max(2, Math.round(n * d / w)); for (let i = 1; i < m - 1; i++) { const z = -d / 2 + .3 + i * (d - .6) / (m - 1); put(-w / 2 + .3, z); put(w / 2 - .3, z); } }
    const ent = new T.Mesh(new T.BoxGeometry(w + .2, .6, d + .2), M(T, col)); ent.position.y = y0 + h + .3; g.add(ent);
    const sh = new T.Shape([new T.Vector2(-w / 2 - .2, 0), new T.Vector2(w / 2 + .2, 0), new T.Vector2(0, w * .16)]);
    const pg = new T.ExtrudeGeometry(sh, { depth: d + .2, bevelEnabled: false }); pg.translate(0, 0, -(d + .2) / 2);
    const ped = new T.Mesh(pg, M(T, col)); ped.position.y = y0 + h + .6; g.add(ped);
    PROC.shadows(g, true, true); PROC.outline(T, g, { width: .025 }); return g;
  };
  A.pyramid = function (T, o = {}) {
    const p = pal(), b = o.base || 10, h = o.h || 6.5, g = new T.Group(), col = o.color || p.stone2;
    if (!o.steps) { const m = new T.Mesh(new T.ConeGeometry(b / Math.SQRT2, h, 4, 1), M(T, col, { flat: true })); m.rotation.y = Math.PI / 4; m.position.y = h / 2; g.add(m); }
    else for (let i = 0; i < o.steps; i++) { const s = b * (1 - i / o.steps), m = new T.Mesh(new T.BoxGeometry(s, h / o.steps, s), M(T, col)); m.position.y = (i + .5) * h / o.steps; g.add(m); }
    return fin(T, g);
  };
  A.rise = (obj, p) => { const s = Math.max(.0001, p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(11 * p)); obj.scale.y = s; obj.visible = p > 0; };
})();
