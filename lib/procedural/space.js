// ===== procedural/space.js — planets, rings, orbits, stars, sun =====
//   PROC.planet(THREE,{radius:1, kind:'rocky'|'gas'|'ice'|'earthlike'|'moon', colors:[...], seed, rings:false|{inner,outer,color}, tilt:.4}) → Pl
//        Pl.group ; Pl.update(t, spin=.15)   (texture is a seeded canvas: bands for gas giants, craters for moons, noise for rocky)
//   PROC.starfield(THREE,{n:1500, radius:300, seed, color, size}) → Points ; .update(t) twinkle (pure)
//   PROC.orbit(THREE,{radius, color, opacity, segments}) → Line (ellipse via {a,b})
//   PROC.orbitPos(radius, period, t, phase=0, incl=0) → [x,y,z]
//   PROC.sun(THREE,{radius:2, color:'#FFB347'}) → {group, update(t)} emissive core + halo sprites (normal blending: visible on light bg)
(function () {
  const PROC = window.PROC;
  const PRES = { rocky: ['#C9A27A', '#A47C5A', '#E3C9A6'], gas: ['#E8C59A', '#C99A6B', '#F3E2C4', '#B97C55'], ice: ['#BFE3F0', '#8EC3E0', '#E8F6FB'],
                 earthlike: ['#5E9FCB', '#B5CD8F', '#EADFBF'], moon: ['#CFCBC4', '#B4AFA6', '#E2DED7'] };
  PROC.planet = function (T, o = {}) {
    const kind = o.kind || 'rocky', cols = o.colors || PRES[kind] || PRES.rocky, R = o.radius || 1, rr = PROC.rng(o.seed || 1);
    const cv = PROC.canvas(1024, 512), g = cv.getContext('2d'); g.fillStyle = cols[0]; g.fillRect(0, 0, 1024, 512);
    if (kind === 'gas') { for (let y = 0; y < 512; y += 4) { const n = PROC.fbm(0, y / 60, o.seed || 1, 4); g.fillStyle = cols[Math.floor(n * cols.length * 1.3) % cols.length]; g.globalAlpha = .55; g.fillRect(0, y, 1024, 4); }
      g.globalAlpha = .5; g.fillStyle = cols[3] || cols[1]; g.beginPath(); g.ellipse(700, 330, 60, 28, 0, 0, 7); g.fill(); }
    else if (kind === 'earthlike') { const img = g.getImageData(0, 0, 1024, 512), d = img.data;
      for (let y = 0; y < 512; y++) for (let x = 0; x < 1024; x++) { const n = PROC.fbm(x / 140, y / 140, o.seed || 1, 5), c = new T.Color(n > .55 ? (n > .62 ? cols[2] : cols[1]) : cols[0]);
        if (y < 40 || y > 472) c.set('#fbfbf8'); const k = (y * 1024 + x) * 4; d[k] = c.r * 255; d[k + 1] = c.g * 255; d[k + 2] = c.b * 255; d[k + 3] = 255; } g.putImageData(img, 0, 0); }
    else { for (let i = 0; i < 1600; i++) { const x = rr() * 1024, y = rr() * 512; g.globalAlpha = .25; g.fillStyle = cols[1 + Math.floor(rr() * (cols.length - 1))]; g.beginPath(); g.arc(x, y, 4 + rr() * 26, 0, 7); g.fill(); }
      if (kind === 'moon' || kind === 'rocky') for (let i = 0; i < 70; i++) { const x = rr() * 1024, y = 40 + rr() * 432, r = 3 + rr() * 18; g.globalAlpha = .45; g.strokeStyle = '#8a857c'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.globalAlpha = .18; g.fillStyle = '#6f6a62'; g.fill(); } }
    g.globalAlpha = 1;
    const grp = new T.Group(), tilt = new T.Group(); tilt.rotation.z = o.tilt == null ? .35 : o.tilt; grp.add(tilt);
    const m = new T.Mesh(new T.SphereGeometry(R, 64, 40), PROC.mat(T, '#ffffff', { mode: o.mode || 'clean', rough: .95 })); m.material.map = PROC.texture(T, cv); m.castShadow = m.receiveShadow = true; tilt.add(m);
    if (o.rings) { const ri = o.rings.inner || R * 1.4, ro = o.rings.outer || R * 2.3, rg = new T.RingGeometry(ri, ro, 96, 1);
      const rc = PROC.canvas(256, 8), rx = rc.getContext('2d'); for (let x = 0; x < 256; x++) { rx.globalAlpha = .35 + .6 * PROC.noise2(x / 9, 0, 4); rx.fillStyle = o.rings.color || '#D9C29A'; rx.fillRect(x, 0, 1, 8); }
      const tex = PROC.texture(T, rc); const uv = rg.attributes.uv, p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (r - ri) / (ro - ri), .5); }
      const ring = new T.Mesh(rg, new T.MeshStandardMaterial({ map: tex, transparent: true, side: T.DoubleSide, roughness: 1, depthWrite: false })); ring.rotation.x = Math.PI / 2; tilt.add(ring); }
    return { group: grp, mesh: m, update(t, spin = .15) { m.rotation.y = t * spin; } };
  };
  PROC.starfield = function (T, o = {}) {
    const n = o.n || 1500, R = o.radius || 300, rr = PROC.rng(o.seed || 3), pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { const u = rr() * 2 - 1, a = rr() * Math.PI * 2, d = R * (.7 + .3 * rr()); pos.set([Math.sqrt(1 - u * u) * Math.cos(a) * d, u * d, Math.sqrt(1 - u * u) * Math.sin(a) * d], i * 3); ph[i] = rr() * 10; }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({ color: o.color || '#9B98C8', size: o.size || 1.6, sizeAttenuation: true, transparent: true, opacity: .85, depthWrite: false, fog: false });
    const pts = new T.Points(geo, mat); pts.update = t => { mat.opacity = .75 + .15 * Math.sin(t * 2.1); }; return pts;
  };
  PROC.orbit = function (T, o = {}) {
    const a = o.a || o.radius || 5, b = o.b || a, n = o.segments || 256, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2; pts.push(new T.Vector3(Math.cos(t) * a, 0, Math.sin(t) * b)); }
    const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: o.color || '#24456e', transparent: true, opacity: o.opacity == null ? .4 : o.opacity })); return l;
  };
  PROC.orbitPos = (r, period, t, ph = 0, incl = 0) => { const a = ph + t / period * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r * Math.sin(incl), Math.sin(a) * r * Math.cos(incl)]; };
  PROC.sun = function (T, o = {}) {
    const R = o.radius || 2, col = o.color || '#FFB347', g = new T.Group();
    const core = new T.Mesh(new T.SphereGeometry(R, 48, 32), new T.MeshBasicMaterial({ color: col, toneMapped: false })); g.add(core);
    const h1 = PROC.halo(T, col, R * 4.2, .75), h2 = PROC.halo(T, '#FFE29A', R * 7, .35); g.add(h1, h2);
    const light = new T.PointLight('#fff3dd', 40, 0, 1.4); g.add(light);
    return { group: g, light, update(t) { const k = 1 + .03 * Math.sin(t * 2.3); h1.scale.set(R * 4.2 * k, R * 4.2 * k, 1); } };
  };
})();
