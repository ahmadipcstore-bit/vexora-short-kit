// ===== vx_devices.js — cinematic visual devices for ANY topic (also abstract ones). Deterministic; state = pure function of set() args.
//   VXD.morph({shapes,count,size,colors}) → {group,set(k,t)}  glowing particle sculpture; k = 0..shapes-1 morphs shape to shape
//     shapes: VXD.sphere(r) · VXD.draw((g,w,h)=>{…white drawing or Persian word…},{width,depth}) · VXD.surface(mesh)
//   VXD.network({nodes,r,seed})         → {group,set(grow,t)}   ideas, people, internet, AI, contagion
//   VXD.stream({points,count,color})    → {group,set(on,t)}     flow of data, money, energy, blood along a path
//   VXD.compare({values,colors,height}) → {group,set(p),tops}   solid bars to sourced scale (label only at p = 1)
//   VXD.road({n,length})                → {group,set(p),at(i)}  timeline / steps / history: stones light up in order
(function () {
  const VXD = window.VXD = {};
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const dot = () => VX3.tex.canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const points = (pos, col, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; return p; };

  VXD.sphere = (r = 1.2) => (n, R) => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), k = r * (.96 + .08 * R()); return V(Math.cos(a) * q * k, y * k, Math.sin(a) * q * k); });
  VXD.draw = (draw, o = {}) => (n, R) => {
    const w = 512, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; draw(g, w, h);
    const d = g.getImageData(0, 0, w, h).data, hit = []; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 128) hit.push([x, y]);
    if (!hit.length) throw new Error('VXD.draw: empty drawing');
    const W3 = o.width || 2.6, dp = o.depth == null ? .16 : o.depth;
    return Array.from({ length: n }, () => { const [x, y] = hit[Math.floor(R() * hit.length)]; return V((x / w - .5 + (R() - .5) / w * 2) * W3, (.5 - y / h + (R() - .5) / h * 2) * W3, (R() - .5) * dp); });
  };
  VXD.surface = mesh => (n, R) => {
    mesh.updateMatrixWorld(true); const tris = []; let total = 0;
    mesh.traverse(m => { if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position;
      for (let i = 0; i + 2 < p.count; i += 3) { const [a, b, c] = [0, 1, 2].map(j => V(0, 0, 0).fromBufferAttribute(p, i + j).applyMatrix4(m.matrixWorld)); const ar = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; if (ar > 0) { total += ar; tris.push([total, a, b, c]); } } });
    return Array.from({ length: n }, () => { const x = R() * total; let lo = 0, hi = tris.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m][0] < x) lo = m + 1; else hi = m; }
      const [, a, b, c] = tris[lo]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } return a.clone().addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v); });
  };
  VXD.morph = function (o) {
    const n = o.count || 9000, R = rng(o.seed || 9), clouds = o.shapes.map(s => s(n, R)), seeds = Array.from({ length: n }, () => [R(), R() * 6.283, R()]);
    const cols = (o.colors || ['#29d3ff', '#3b6cff', '#8a3dff', '#ffffff']).map(c => new THREE.Color(c));
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const c = cols[Math.floor(seeds[i][2] * cols.length)], k = .8 + 1.2 * seeds[i][0]; col.set([c.r * k, c.g * k, c.b * k], i * 3); }
    const group = new THREE.Group(), pts = points(pos, col, o.size || .04); group.add(pts);
    const set = (k, t = 0) => {
      const last = clouds.length - 1, i0 = Math.min(last, Math.max(0, Math.floor(k))), i1 = Math.min(last, i0 + 1), f = cl(k - i0);
      for (let i = 0; i < n; i++) { const [a, ph] = seeds[i], u = eio(cl((f - a * .35) / .65)), p = clouds[i0][i], q = clouds[i1][i], burst = Math.sin(Math.PI * u) * (.15 + .5 * a);
        pos[i * 3] = p.x + (q.x - p.x) * u + Math.cos(ph + t * .9) * (burst + .008); pos[i * 3 + 1] = p.y + (q.y - p.y) * u + Math.sin(ph * 2 + t * .7) * (burst + .008); pos[i * 3 + 2] = p.z + (q.z - p.z) * u + Math.sin(ph + t) * (burst + .008); }
      pts.geometry.attributes.position.needsUpdate = true;
    };
    set(0, 0); return { group, set };
  };

  VXD.network = function (o = {}) {
    const n = o.nodes || 46, r = o.r || 1.4, R = rng(o.seed || 12), g = new THREE.Group();
    const P = VXD.sphere(r)(n, R).map(p => p.multiplyScalar(.45 + .55 * R())).sort((a, b) => a.length() - b.length());
    const metal = VX3.mat.titanium({ color: '#aab4c8', roughness: .18 }), core = VX3.mat.emissive(o.color || '#29d3ff', 2.2), line = VX3.mat.steel({ color: '#5b6b8c', roughness: .3 });
    const nodes = P.map((p, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(i < 3 ? .12 : .05 + .03 * R(), 32, 20), i % 5 ? metal : core); m.position.copy(p); g.add(m); return m; });
    const links = []; P.forEach((p, i) => P.map((q, j) => [p.distanceTo(q), j]).filter(x => x[1] < i).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([len, j]) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 6).translate(0, .5, 0), line); c.position.copy(P[j]); c.quaternion.setFromUnitVectors(V(0, 1, 0), p.clone().sub(P[j]).normalize()); g.add(c);
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(.018, 12, 8), core); g.add(pulse); links.push({ c, pulse, i, a: P[j], b: p, len, ph: R() }); }));
    const set = (grow, t = 0) => { const k = cl(grow) * n; nodes.forEach((m, i) => { const s = eo(cl(k - i)); m.visible = s > .001; m.scale.setScalar(Math.max(.001, s)); });
      links.forEach(l => { const s = eo(cl(k - l.i)); l.c.visible = s > .001; l.c.scale.set(1, Math.max(.001, s * l.len), 1); l.pulse.visible = s > .98; l.pulse.position.lerpVectors(l.a, l.b, (t * .5 + l.ph) % 1); }); };
    set(1, 0); return { group: g, set };
  };

  VXD.stream = function (o) {
    const curve = new THREE.CatmullRomCurve3(o.points.map(p => V(...p))), n = o.count || 900, R = rng(o.seed || 15), g = new THREE.Group();
    const S = Array.from({ length: n }, () => [R(), (R() - .5), (R() - .5), .5 + R()]), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color(o.color || '#29d3ff');
    S.forEach((s, i) => col.set([c.r * s[3], c.g * s[3], c.b * s[3]], i * 3));
    const pts = points(pos, col, o.size || .05); g.add(pts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, o.tube || .07, 20), VX3.mat.glass({ transmission: 0, transparent: true, opacity: .12, roughness: .05 })));
    const set = (on, t = 0) => { pts.material.opacity = cl(on); for (let i = 0; i < n; i++) { const s = S[i], u = (s[0] + t * .09 * s[3]) % 1, p = curve.getPointAt(u); pos.set([p.x + s[1] * .08, p.y + s[2] * .08, p.z + s[1] * s[2] * .16], i * 3); } pts.geometry.attributes.position.needsUpdate = true; };
    set(1, 0); return { group: g, set };
  };

  VXD.compare = function (o) {
    const g = new THREE.Group(), max = Math.max(...o.values), H0 = o.height || 2.4, n = o.values.length, w = o.width || .46, gap = w * .55;
    const colors = o.colors || ['#3b6cff', '#8a3dff', '#29d3ff'];
    const bars = o.values.map((v, i) => { const h = Math.max(.02, H0 * v / max), x = (i - (n - 1) / 2) * (w + gap), b = new THREE.Group(); b.position.x = x; g.add(b);
      const body = new THREE.Mesh(VX3.rbox(w, h, w, .035), VX3.mat.anodized({ color: colors[i % colors.length], roughness: .24, clearcoat: 1 })); body.position.y = h / 2; b.add(body);
      const cap = new THREE.Mesh(VX3.rbox(w * .86, .018, w * .86, .008), VX3.mat.emissive(colors[i % colors.length], 2)); cap.position.y = h + .006; b.add(cap);
      const base = new THREE.Mesh(VX3.rbox(w * 1.18, .07, w * 1.18, .025), VX3.mat.steel({ color: '#3b404b' })); b.add(base); return { body, cap, h, top: V(x, h + .1, 0) }; });
    const set = p => bars.forEach((b, i) => { const k = eio(cl(p * 1.3 - i * .3 / Math.max(1, n - 1))), s = Math.max(.001, k); b.body.scale.y = s; b.body.position.y = b.h * s / 2; b.cap.position.y = b.h * s + .006; });
    set(1); return { group: g, set, tops: bars.map(b => b.top) };
  };

  VXD.road = function (o = {}) {
    const n = o.n || 5, L = o.length || 6, g = new THREE.Group(), at = i => V(.55 * Math.sin(i * 1.9), 0, -i / Math.max(1, n - 1) * L);
    const stones = Array.from({ length: n }, (_, i) => { const s = new THREE.Group(); s.position.copy(at(i)); g.add(s);
      s.add(new THREE.Mesh(new THREE.CylinderGeometry(.34, .38, .1, 64), VX3.mat.blackAnodized({ roughness: .3 })));
      const m = VX3.mat.emissive(o.color || '#29d3ff', .1), ring = new THREE.Mesh(new THREE.TorusGeometry(.3, .012, 12, 96), m); ring.rotation.x = Math.PI / 2; ring.position.y = .06; s.add(ring); return m; });
    const path = new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => at(i).setY(-.02)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 200, .018, 8), VX3.mat.steel({ color: '#4a5266' })));
    const set = p => stones.forEach((m, i) => { m.emissiveIntensity = .1 + 2.4 * eo(cl(p * (n - 1) - i + 1)); });
    set(1); return { group: g, set, at };
  };
})();
