// ===== procedural/globe.js — stylised globe with real coastlines (Natural Earth) or a seeded fallback =====
// PROC.globe(THREE, o) → G
//   o: {radius:5, pal:'geography', seg:96, texW:2048, graticule:15 (deg, 0=off), atmosphere:true, land:'auto'|'natural'|'stylized', seed:3, outline:false}
//   Land data: window.GEO_LAND (rings of [lon,lat]) from `bin/assets.py geo <proj>`; without it a seeded stylised land mass is drawn and G.landSource='stylized'.
//   G.group                     add to scene; globe is centred at origin, north = +y, lon 0 faces +z, east = +x
//   G.at(lat,lon,alt=0)         Vector3 on/above the surface
//   G.marker(lat,lon,o)         pin + pulsing ring → M.set(t, show 0..1)        o:{color,size,pulse:true,height}
//   G.route(pts[[lat,lon]..],o) great-circle path tube, arcs above the surface → R.show(p0..1, opacity) ; R.at(p) → Vector3 of the head
//                               o:{color,width,alt,arc,seg}
//   G.view(lat,lon,dist,o)      camera pose {p,l,fov} looking at the globe from above (lat,lon); o:{tilt (deg toward north), look:[lat,lon] , fov}
//   G.viewTrack(keys)           keys [{t,lat,lon,dist,tilt,fov}] → f(t) → {p,l,fov}  (interpolates in lat/lon space: never cuts through the planet)
//   G.update(t)                 slow cloud/atmosphere shimmer (pure)
(function () {
  const PROC = window.PROC;
  PROC.globe = function (T, o = {}) {
    const pal = PROC.pal(o.pal || 'geography'), R = o.radius || 5, seg = o.seg || 96, TW = o.texW || 2048, TH = TW / 2;
    const G = { group: new T.Group(), R, pal };
    // ---------- equirectangular texture ----------
    const cv = PROC.canvas(TW, TH), g = cv.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, TH); grd.addColorStop(0, pal.ocean2); grd.addColorStop(.5, pal.ocean); grd.addColorStop(1, pal.ocean2);
    g.fillStyle = grd; g.fillRect(0, 0, TW, TH);
    const X = lon => (lon + 180) / 360 * TW, Y = lat => (90 - lat) / 180 * TH;
    const rings = (o.land !== 'stylized' && window.GEO_LAND) || null;
    G.landSource = rings ? 'natural-earth' : 'stylized';
    if (rings) {
      // shallow-water halo, land fill, coast stroke
      const path = () => { g.beginPath(); rings.forEach(r => { r.forEach(([lo, la], i) => i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la))); g.closePath(); }); };
      path(); g.strokeStyle = pal.ocean + 'ff'; g.lineWidth = TW / 180; g.globalAlpha = .55; g.strokeStyle = '#bfe0ef'; g.stroke(); g.globalAlpha = 1;
      path(); g.fillStyle = pal.land; g.fill('evenodd');
      // elevation-ish tint: seeded noise inside land (purely decorative, keeps the drawing alive)
      g.save(); path(); g.clip('evenodd');
      const r = PROC.rng(o.seed || 3);
      for (let i = 0; i < 900; i++) { const x = r() * TW, y = r() * TH, n = PROC.fbm(x / 140, y / 140, 5);
        g.fillStyle = n > .56 ? pal.land3 : pal.land2; g.globalAlpha = n > .56 ? .35 : .28; g.beginPath(); g.arc(x, y, 8 + 30 * r(), 0, 7); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = pal.snow; g.fillRect(0, Y(-66), TW, TH); g.restore();
      path(); g.strokeStyle = pal.ink; g.globalAlpha = .55; g.lineWidth = 2.2; g.stroke(); g.globalAlpha = 1;
    } else {
      const img = g.getImageData(0, 0, TW, TH), d = img.data, s = o.seed || 3, step = 2;
      for (let y = 0; y < TH; y += step) for (let x = 0; x < TW; x += step) {
        const lat = 90 - y / TH * 180, lon = x / TW * 360 - 180, la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
        const px = Math.cos(la) * Math.cos(lo), py = Math.sin(la), pz = Math.cos(la) * Math.sin(lo);   // seamless 3D noise via 2 planes
        const n = .5 * PROC.fbm(px * 1.6 + 7, pz * 1.6 + py * .7, s) + .5 * PROC.fbm(py * 1.6 + 3, px * 1.4 - pz, s + 9);
        if (n > .52 || Math.abs(lat) > 72) { const c = new T.Color(Math.abs(lat) > 72 ? pal.snow : n > .6 ? pal.land3 : n > .56 ? pal.land2 : pal.land);
          for (let yy = 0; yy < step; yy++) for (let xx = 0; xx < step; xx++) { const k = ((y + yy) * TW + x + xx) * 4; d[k] = c.r * 255; d[k + 1] = c.g * 255; d[k + 2] = c.b * 255; } } }
      g.putImageData(img, 0, 0);
    }
    if (o.graticule !== 0) { const st = o.graticule || 15; g.strokeStyle = pal.grid || '#fff'; g.globalAlpha = .28; g.lineWidth = 1.5;
      for (let lo = -180; lo <= 180; lo += st) { g.beginPath(); g.moveTo(X(lo), 0); g.lineTo(X(lo), TH); g.stroke(); }
      for (let la = -90; la <= 90; la += st) { g.beginPath(); g.moveTo(0, Y(la)); g.lineTo(TW, Y(la)); g.stroke(); }
      g.globalAlpha = .5; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(TW, Y(0)); g.stroke(); g.globalAlpha = 1; }
    const tex = PROC.texture(T, cv, { aniso: 8 }); tex.wrapS = T.RepeatWrapping; tex.offset.x = .25;   // align canvas lon with PROC.latLon
    G.canvas = cv; G.texture = tex;
    const sphere = new T.Mesh(new T.SphereGeometry(R, seg, seg / 2), PROC.mat(T, '#ffffff', { mode: o.mode || 'clean', rough: .9 }));
    sphere.material.map = tex; sphere.receiveShadow = true; G.sphere = sphere; G.group.add(sphere);
    if (o.outline) PROC.outline(T, sphere, { width: R * .012, force: true });
    if (o.atmosphere !== false) {   // fresnel rim (light theme: a pale blue halo, normal blending)
      const am = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, uniforms: { c: { value: new T.Color(o.atmo || '#9fd0ee') } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
        fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.0-abs(dot(vN,vV)),2.2); gl_FragColor=vec4(c, f*0.85); }' });
      const atm = new T.Mesh(new T.SphereGeometry(R * 1.06, 64, 32), am); atm.userData.noOutline = true; G.atmo = atm; G.group.add(atm);
    }
    G.at = (lat, lon, alt = 0) => PROC.latLon(T, lat, lon, R + alt);
    G.normal = (lat, lon) => PROC.latLon(T, lat, lon, 1);

    G.marker = function (lat, lon, mo = {}) {
      const col = mo.color || pal.accent, s = mo.size || R * .05, h = mo.height || s * 3.2;
      const m = new T.Group(), pin = new T.Group(); m.add(pin);
      const head = new T.Mesh(new T.SphereGeometry(s * .55, 20, 14), PROC.mat(T, col, { emissive: col, emissiveIntensity: .25 }));
      head.position.y = h; const stem = new T.Mesh(new T.CylinderGeometry(s * .08, s * .02, h, 8), PROC.mat(T, pal.ink)); stem.position.y = h / 2;
      pin.add(head, stem);
      const ring = new T.Mesh(new T.RingGeometry(s * .7, s * .95, 40), new T.MeshBasicMaterial({ color: col, transparent: true, side: T.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = .002 * R; m.add(ring);
      const p = G.at(lat, lon), nrm = G.normal(lat, lon); m.position.copy(p); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), nrm);
      G.group.add(m);
      return { obj: m, head, set(t, show = 1) { m.visible = show > 0; if (!m.visible) return;
        const sp = PROC.ease(Math.min(1, show)); pin.scale.set(sp, sp, sp);
        const ph = mo.pulse === false ? 0 : (t * .8) % 1; const k = 1 + ph * 2.4; ring.scale.set(k, k, k); ring.material.opacity = (1 - ph) * .8 * sp; } };
    };

    G.route = function (pts, ro = {}) {
      const col = ro.color || pal.accent, wdt = ro.width || R * .012, alt = ro.alt == null ? R * .006 : ro.alt, arc = ro.arc == null ? R * .04 : ro.arc;
      const V = []; const segs = ro.seg || 48;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = G.normal(pts[i][0], pts[i][1]), b = G.normal(pts[i + 1][0], pts[i + 1][1]), ang = a.angleTo(b);
        const n = Math.max(4, Math.round(segs * ang / Math.PI * 2));
        for (let k = (i ? 1 : 0); k <= n; k++) { const f = k / n, s0 = Math.sin(ang) || 1e-6;
          const v = a.clone().multiplyScalar(Math.sin((1 - f) * ang) / s0).add(b.clone().multiplyScalar(Math.sin(f * ang) / s0)).normalize();
          V.push(v.multiplyScalar(R + alt + arc * Math.sin(Math.PI * f) * Math.min(1, ang * 2))); }
      }
      const curve = new T.CatmullRomCurve3(V, false, 'centripetal'), tubular = Math.max(64, V.length * 2), radial = 8;
      const geo = new T.TubeGeometry(curve, tubular, wdt, radial, false);
      const mat = new T.MeshBasicMaterial({ color: col, transparent: true, toneMapped: false });
      const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; G.group.add(mesh);
      const head = new T.Mesh(new T.SphereGeometry(wdt * 2.2, 16, 12), new T.MeshBasicMaterial({ color: col, toneMapped: false })); G.group.add(head);
      const halo = PROC.halo(T, col, ro.halo || wdt * 9, .7); G.group.add(halo);
      // arc-length lookup so p is uniform along the route
      const L = curve.getLengths(400), total = L[L.length - 1];
      const uAt = p => { const d = p * total; let i = 0; while (i < L.length - 1 && L[i + 1] < d) i++; return i / (L.length - 1); };
      return { mesh, curve, head, total, at: p => curve.getPointAt(Math.min(1, Math.max(0, p))),
        show(p, op = 1, headOn = true) { p = Math.min(1, Math.max(0, p)); mesh.visible = p > 0 && op > 0;
          geo.setDrawRange(0, Math.floor(p * tubular) * radial * 6); mat.opacity = op;
          const hp = curve.getPointAt(p); head.position.copy(hp); halo.position.copy(hp);
          head.visible = halo.visible = headOn && p > 0 && p < 1 && op > 0; halo.material.opacity = .7 * op; } };
    };

    G.view = function (lat, lon, dist, vo = {}) {
      const tilt = vo.tilt || 0, look = vo.look || [lat + tilt * .35, lon];
      const p = PROC.latLon(T, lat - tilt, lon, dist), l = PROC.latLon(T, look[0], look[1], vo.lookAlt == null ? R * .0 : vo.lookAlt);
      return { p: [p.x, p.y, p.z], l: vo.center ? [0, 0, 0] : [l.x * (vo.lookDepth == null ? .55 : vo.lookDepth), l.y * (vo.lookDepth == null ? .55 : vo.lookDepth), l.z * (vo.lookDepth == null ? .55 : vo.lookDepth)], fov: vo.fov || 34 };
    };
    G.viewTrack = function (keys) {
      const tr = CINE.track(keys.map(k => ({ t: k.t, lat: k.lat, lon: k.lon, dist: k.dist, tilt: k.tilt || 0, fov: k.fov || 34, hold: k.hold })), { tension: .9 });
      return t => { const v = tr(t); return G.view(v.lat, v.lon, v.dist, { tilt: v.tilt, fov: v.fov }); };
    };
    G.update = function (t) { if (G.atmo) G.atmo.material.uniforms.c.value.offsetHSL(0, 0, 0); };
    return G;
  };
})();
