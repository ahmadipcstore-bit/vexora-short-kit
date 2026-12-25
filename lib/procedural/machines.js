// ===== procedural/machines.js — gears, gear trains, pipes with flow, piston/crank =====
//   PROC.gear(THREE,{teeth:16, module:.25, thick:.4, hole:.2, color, spokes:4}) → mesh (pitch radius in .userData.r)
//   PROC.gearTrain(THREE,[{teeth,color},...],{module, thick, axis:'z'}) → {group, gears, update(t, rpm=10)}  meshing positions + ratios computed
//   PROC.pipe(THREE, pts[[x,y,z]..], {r:.25, color, flow:true, flowColor, n:24}) → {group, update(t, speed=1)}  tube + moving flow pellets
//   PROC.piston(THREE,{stroke:1.2, bore:.6, color}) → {group, update(t, rpm=60)} crank + rod + piston, exact slider-crank kinematics
(function () {
  const PROC = window.PROC;
  PROC.gear = function (T, o = {}) {
    const n = o.teeth || 16, m = o.module || .25, r = n * m / 2, ra = r + m, rd = r - 1.25 * m, th = o.thick || .4, sh = new T.Shape();
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, s = Math.PI * 2 / n;
      const pts = [[rd, a0], [rd, a0 + s * .18], [ra, a0 + s * .32], [ra, a0 + s * .55], [rd, a0 + s * .7], [rd, a0 + s]];
      pts.forEach(([rr, a], k) => { const x = Math.cos(a) * rr, y = Math.sin(a) * rr; (i === 0 && k === 0) ? sh.moveTo(x, y) : sh.lineTo(x, y); }); }
    const hole = new T.Path(); hole.absarc(0, 0, o.hole || r * .18, 0, Math.PI * 2, true); sh.holes.push(hole);
    if (o.spokes !== 0 && r > .9) { const k = o.spokes || 4; for (let i = 0; i < k; i++) { const a = (i + .5) / k * Math.PI * 2, c = new T.Path(); c.absarc(Math.cos(a) * r * .55, Math.sin(a) * r * .55, r * .2, 0, Math.PI * 2, true); sh.holes.push(c); } }
    const geo = new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1, curveSegments: 16 }); geo.translate(0, 0, -th / 2);
    const mesh = new T.Mesh(geo, PROC.mat(T, o.color || '#B8C2CC', { mode: o.mode })); mesh.userData.r = r; mesh.userData.teeth = n;
    PROC.shadows(mesh, true, true); PROC.outline(T, mesh, { width: .02 }); return mesh;
  };
  PROC.gearTrain = function (T, specs, o = {}) {
    const m = o.module || .25, g = new T.Group(), gears = []; let x = 0, dir = 1, prev = null;
    specs.forEach((s, i) => { const gr = PROC.gear(T, { teeth: s.teeth, module: m, thick: o.thick || .4, color: s.color });
      if (prev) { x += prev.userData.r + gr.userData.r; dir = -dir; }
      const ang = s.angle || 0, pos = new T.Vector3(Math.cos(ang) * x, Math.sin(ang) * x, 0); gr.position.copy(pos);
      gr.userData.dir = dir; gr.userData.ratio = specs[0].teeth / s.teeth; gr.userData.phase = (i % 2) ? Math.PI / s.teeth : 0; g.add(gr); gears.push(gr); prev = gr; });
    return { group: g, gears, update(t, rpm = 10) { const w = rpm / 60 * Math.PI * 2; gears.forEach(q => { q.rotation.z = q.userData.dir * w * t * q.userData.ratio + q.userData.phase; }); } };
  };
  PROC.pipe = function (T, pts, o = {}) {
    const g = new T.Group(), curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', .05), r = o.r || .25;
    const tube = new T.Mesh(new T.TubeGeometry(curve, Math.max(64, pts.length * 24), r, 16, false), PROC.mat(T, o.color || '#B8C2CC', { opacity: o.glass ? .35 : 1, mode: o.glass ? 'clean' : undefined }));
    if (o.glass) tube.material.depthWrite = false; g.add(tube); PROC.shadows(tube, true, true); if (!o.glass) PROC.outline(T, tube, { width: .015 });
    const pel = []; const n = o.n || 24;
    if (o.flow !== false) for (let i = 0; i < n; i++) { const p = new T.Mesh(new T.SphereGeometry(r * .45, 10, 8), PROC.mat(T, o.flowColor || '#2f6fe0', { emissive: o.flowColor || '#2f6fe0', emissiveIntensity: .3 })); p.visible = !!o.glass; g.add(p); pel.push(p); }
    return { group: g, curve, update(t, speed = 1, on = 1) { pel.forEach((p, i) => { const u = ((i / n) + t * speed * .08) % 1; p.position.copy(curve.getPointAt(u)); p.visible = on > 0 && !!o.glass; p.scale.setScalar(Math.max(.001, on)); }); } };
  };
  PROC.piston = function (T, o = {}) {
    const s = o.stroke || 1.2, cr = s / 2, L = s * 1.6, b = o.bore || .6, g = new T.Group(), col = o.color || '#B8C2CC';
    const crank = new T.Group(); g.add(crank);
    const disk = new T.Mesh(new T.CylinderGeometry(cr * 1.35, cr * 1.35, .18, 32), PROC.mat(T, '#8D99A6')); disk.rotation.x = Math.PI / 2; crank.add(disk);
    const pin = new T.Mesh(new T.CylinderGeometry(.06, .06, .4, 12), PROC.mat(T, '#D4A84B')); pin.rotation.x = Math.PI / 2; pin.position.x = cr; crank.add(pin);
    const rod = new T.Mesh(new T.BoxGeometry(.1, L, .1), PROC.mat(T, col)); g.add(rod);
    const pist = new T.Mesh(new T.CylinderGeometry(b / 2, b / 2, b * .8, 24), PROC.mat(T, '#3E6E9E')); g.add(pist);
    const cyl = new T.Mesh(new T.CylinderGeometry(b / 2 + .06, b / 2 + .06, s + b, 24, 1, true), PROC.mat(T, '#D9DEE3', { opacity: .35, mode: 'clean', side: T.DoubleSide })); cyl.material.depthWrite = false; cyl.position.y = L + b * .4; g.add(cyl);
    PROC.shadows(g, true, true); PROC.outline(T, crank, { width: .015 });
    return { group: g, update(t, rpm = 60) { const a = t * rpm / 60 * Math.PI * 2; crank.rotation.z = a; const px = Math.cos(a) * cr, py = Math.sin(a) * cr;
      const yp = py + Math.sqrt(L * L - px * px); pist.position.set(0, yp + b * .2, 0); rod.position.set(px / 2, (py + yp) / 2, .12); rod.rotation.z = Math.atan2(px, yp - py); } };
  };
})();
