// ===== procedural/molecules.js — atoms, molecules, cells, DNA =====
//   PROC.atom(THREE,{shells:[2,8,1], nucleus:{p:11,n:12}, r:1, color}) → A ; A.update(t) orbits electrons (pure)
//   PROC.molecule(THREE, spec|'H2O'|'CO2'|'CH4'|'O2'|'NH3'|'C6H6', {scale:1, style:'ballstick'|'spacefill'}) → M ; M.update(t) gentle vibration
//        spec = {atoms:[['O',x,y,z],...], bonds:[[i,j,order],...]}  (Å-ish units)
//   PROC.cell(THREE,{r:3, pal:'biology', organelles:true, seed}) → Cl ; Cl.update(t) membrane wobble + drifting organelles ; Cl.cutaway(p) opens the membrane
//   PROC.dna(THREE,{turns:3, radius:.8, pitch:3.4, colors:{A,T,G,C}}) → D ; D.update(t) spins ; D.build(p) assembles base pairs 0..1 ; D.unzip(p)
//   PROC.CPK  element colours
(function () {
  const PROC = window.PROC;
  PROC.CPK = { H: '#F4F4F4', C: '#3A3A3A', N: '#3F63D8', O: '#E2432F', S: '#E6C73A', P: '#F08A24', Na: '#9B6BDB', Cl: '#3FB950', Fe: '#C36A2D', Ca: '#7F8C8D', Mg: '#5DAA5D' };
  const RAD = { H: .32, C: .52, N: .5, O: .48, S: .62, P: .6, Na: .7, Cl: .62 };
  const PRESET = {
    H2O: { atoms: [['O', 0, 0, 0], ['H', .76, .59, 0], ['H', -.76, .59, 0]], bonds: [[0, 1, 1], [0, 2, 1]] },
    CO2: { atoms: [['C', 0, 0, 0], ['O', 1.16, 0, 0], ['O', -1.16, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]] },
    O2: { atoms: [['O', .6, 0, 0], ['O', -.6, 0, 0]], bonds: [[0, 1, 2]] },
    CH4: { atoms: [['C', 0, 0, 0], ['H', .63, .63, .63], ['H', -.63, -.63, .63], ['H', -.63, .63, -.63], ['H', .63, -.63, -.63]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
    NH3: { atoms: [['N', 0, .1, 0], ['H', .94, -.27, 0], ['H', -.47, -.27, .81], ['H', -.47, -.27, -.81]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  };
  (() => { const a = [], b = []; for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; a.push(['C', Math.cos(t) * 1.4, Math.sin(t) * 1.4, 0]); }
    for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; a.push(['H', Math.cos(t) * 2.48, Math.sin(t) * 2.48, 0]); b.push([i, (i + 1) % 6, i % 2 ? 1 : 2], [i, i + 6, 1]); }
    PRESET.C6H6 = { atoms: a, bonds: b }; })();
  PROC.atom = function (T, o = {}) {
    const g = new T.Group(), r = o.r || 1, sh = o.shells || [2, 8, 1], nuc = o.nucleus || { p: 6, n: 6 }, rr = PROC.rng(o.seed || 2), parts = [];
    const nn = nuc.p + nuc.n, nr = .12 * r * Math.cbrt(nn);
    for (let i = 0; i < nn; i++) { const m = new T.Mesh(new T.SphereGeometry(.09 * r, 12, 10), PROC.mat(T, i < nuc.p ? '#E2432F' : '#8FA3B5'));
      const u = rr() * 2 - 1, a = rr() * Math.PI * 2, d = Math.cbrt(rr()) * nr; m.position.set(Math.sqrt(1 - u * u) * Math.cos(a) * d, u * d, Math.sqrt(1 - u * u) * Math.sin(a) * d); g.add(m); }
    const els = [];
    sh.forEach((n, k) => { const R = r * (.6 + k * .45), tilt = new T.Group(); tilt.rotation.set(rr() * 1.2 - .6, rr() * 3, rr() * 1.2 - .6); g.add(tilt);
      const ring = new T.Mesh(new T.TorusGeometry(R, .006 * r, 6, 96), new T.MeshBasicMaterial({ color: '#2f6fe0', transparent: true, opacity: .45 })); ring.rotation.x = Math.PI / 2; tilt.add(ring);
      for (let i = 0; i < n; i++) { const e = new T.Mesh(new T.SphereGeometry(.05 * r, 10, 8), PROC.mat(T, '#2f6fe0', { emissive: '#2f6fe0', emissiveIntensity: .4 })); tilt.add(e); els.push({ e, R, ph: i / n * Math.PI * 2, sp: .6 / (k + 1) }); } });
    PROC.shadows(g, true, false);
    return { group: g, update(t) { els.forEach(x => { const a = x.ph + t * x.sp * Math.PI * 2; x.e.position.set(Math.cos(a) * x.R, 0, Math.sin(a) * x.R); }); } };
  };
  PROC.molecule = function (T, spec, o = {}) {
    spec = typeof spec === 'string' ? PRESET[spec] : spec; const g = new T.Group(), s = o.scale || 1, sf = o.style === 'spacefill', items = [];
    spec.atoms.forEach(([el, x, y, z], i) => { const m = new T.Mesh(new T.SphereGeometry((sf ? (RAD[el] || .5) * 1.9 : (RAD[el] || .5) * .75) * s, 28, 20), PROC.mat(T, PROC.CPK[el] || '#cc66cc', { mode: o.mode }));
      m.position.set(x * s, y * s, z * s); g.add(m); items.push({ m, p: m.position.clone(), i }); });
    if (!sf) spec.bonds.forEach(([i, j, ord]) => { const a = items[i].p, b = items[j].p, d = b.clone().sub(a), L = d.length(), mid = a.clone().add(b).multiplyScalar(.5);
      const perp = new T.Vector3(0, 0, 1).cross(d).normalize(); if (perp.lengthSq() < .01) perp.set(0, 1, 0);
      for (let k = 0; k < (ord || 1); k++) { const off = ((ord || 1) === 1 ? 0 : (k - ((ord || 1) - 1) / 2) * .16 * s);
        const c = new T.Mesh(new T.CylinderGeometry(.07 * s, .07 * s, L, 10), PROC.mat(T, '#B8C2CC')); c.position.copy(mid).add(perp.clone().multiplyScalar(off));
        c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); g.add(c); } });
    PROC.shadows(g, true, false); PROC.outline(T, g, { width: .015 * s });
    return { group: g, update(t) { items.forEach(x => { const w = Math.sin(t * 6 + x.i * 1.7) * .02 * s; x.m.position.set(x.p.x + w, x.p.y + w * .5, x.p.z); }); } };
  };
  PROC.cell = function (T, o = {}) {
    const pal = PROC.pal(o.pal || 'biology'), R = o.r || 3, g = new T.Group(), rr = PROC.rng(o.seed || 4);
    const memG = new T.SphereGeometry(R, 64, 40), base = Float32Array.from(memG.attributes.position.array);
    const mem = new T.Mesh(memG, PROC.mat(T, pal.membrane, { opacity: .38, mode: 'clean', side: T.DoubleSide })); mem.material.depthWrite = false; mem.renderOrder = 5; g.add(mem);
    const nuc = new T.Mesh(new T.SphereGeometry(R * .3, 32, 24), PROC.mat(T, pal.nucleus)); nuc.position.set(R * .1, 0, 0); g.add(nuc);
    const nl = new T.Mesh(new T.SphereGeometry(R * .1, 16, 12), PROC.mat(T, '#6a3fb0')); nl.position.set(R * .18, R * .08, R * .1); g.add(nl);
    const orgs = [];
    if (o.organelles !== false) {
      for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.CapsuleGeometry(R * .05, R * .14, 4, 10), PROC.mat(T, pal.mito)); const d = R * (.45 + rr() * .35), a = rr() * Math.PI * 2, b = (rr() - .5) * 1.4;
        m.userData.home = new T.Vector3(Math.cos(a) * Math.cos(b) * d, Math.sin(b) * d, Math.sin(a) * Math.cos(b) * d); m.rotation.set(rr() * 3, rr() * 3, 0); g.add(m); orgs.push(m); }
      for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.TorusGeometry(R * .42 + i * R * .05, R * .018, 6, 40, Math.PI * .9), PROC.mat(T, pal.er)); m.rotation.set(.3, .2 + i * .1, 2.2); m.position.set(-R * .15, 0, 0); g.add(m); }
      for (let i = 0; i < 26; i++) { const m = new T.Mesh(new T.SphereGeometry(R * .02, 8, 6), PROC.mat(T, '#3D2B3A')); const d = R * (.4 + rr() * .5), a = rr() * Math.PI * 2, b = (rr() - .5) * 2;
        m.userData.home = new T.Vector3(Math.cos(a) * Math.cos(b) * d, Math.sin(b) * d * .7, Math.sin(a) * Math.cos(b) * d); g.add(m); orgs.push(m); }
    }
    const C = { group: g, membrane: mem, nucleus: nuc };
    C.update = function (t) { const a = memG.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
        const k = 1 + .025 * Math.sin(x * 1.3 + t * 1.4) * Math.cos(y * 1.1 - t) + .015 * Math.sin(z * 2 + t * 2); a.array[i * 3] = x * k; a.array[i * 3 + 1] = y * k; a.array[i * 3 + 2] = z * k; }
      a.needsUpdate = true; memG.computeVertexNormals();
      orgs.forEach((m, i) => { const h = m.userData.home; m.position.set(h.x + Math.sin(t * .7 + i) * R * .03, h.y + Math.cos(t * .6 + i * 2) * R * .03, h.z + Math.sin(t * .5 + i * 3) * R * .03); }); };
    C.cutaway = function (p) { mem.material.opacity = .38 * (1 - p * .7); };
    return C;
  };
  PROC.dna = function (T, o = {}) {
    const turns = o.turns || 3, R = o.radius || .8, pitch = o.pitch || 3.4, per = 10, N = turns * per, g = new T.Group(), rr = PROC.rng(o.seed || 9);
    const cols = Object.assign({ A: '#E2432F', T: '#F4B400', G: '#2f6fe0', C: '#2E9E5B' }, o.colors || {}), pairs = [];
    const bb = PROC.mat(T, '#24456e'), H = turns * pitch;
    for (let i = 0; i < N; i++) { const a = i / per * Math.PI * 2, y = i / N * H - H / 2, pr = new T.Group(); pr.position.y = y; pr.rotation.y = a; g.add(pr);
      const k = Math.floor(rr() * 4), b1 = 'ATGC'[k], b2 = 'TACG'[k];
      const s1 = new T.Mesh(new T.SphereGeometry(.13, 10, 8), bb), s2 = s1.clone(); s1.position.x = R; s2.position.x = -R; pr.add(s1, s2);
      const h1 = new T.Mesh(new T.CylinderGeometry(.06, .06, R * .95, 8), PROC.mat(T, cols[b1])), h2 = new T.Mesh(new T.CylinderGeometry(.06, .06, R * .95, 8), PROC.mat(T, cols[b2]));
      h1.rotation.z = Math.PI / 2; h2.rotation.z = Math.PI / 2; h1.position.x = R / 2; h2.position.x = -R / 2; pr.add(h1, h2); pairs.push({ pr, h1, h2, s1, s2 }); }
    PROC.shadows(g, true, false); PROC.outline(T, g, { width: .012 });
    return { group: g, pairs, update(t) { g.rotation.y = t * .4; },
      build(p) { pairs.forEach((q, i) => { const v = Math.min(1, Math.max(0, p * N - i)); q.pr.scale.setScalar(Math.max(.0001, v)); q.pr.visible = v > 0; }); },
      unzip(p) { pairs.forEach((q, i) => { const v = Math.min(1, Math.max(0, p * N * 1.2 - (N - i))) ; q.h1.position.x = R / 2 + v * R; q.h2.position.x = -R / 2 - v * R; q.s1.position.x = R + v * R; q.s2.position.x = -R - v * R; }); } };
  };
})();
