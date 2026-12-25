// ===== procedural/common.js — shared style, palettes, math for every procedural module =====
// Every module is a PURE builder: build once (seeded), then pose/update(t) SETS transforms from t. No clocks, no Math.random.
// Visual consistency: one PROC.style for the whole video — 'toon' (3-step cel shading) or 'clean' (soft matte PBR),
// optional inverted-hull outline in one ink colour, and ONE palette per video (PROC.pal(name)).
(function () {
  const PROC = window.PROC = window.PROC || {};
  PROC.PALETTES = {
    clean:       { bg: '#F4F1EA', ink: '#24456e', accent: '#F26B1D', info: '#2f6fe0', a: '#E9E4D8', b: '#CFC8B8', c: '#8FA3B5', d: '#5E7A93', e: '#16202A' },
    geography:   { bg: '#EEF2F0', ink: '#24456e', accent: '#F26B1D', info: '#2f6fe0', ocean: '#8EC3E0', ocean2: '#5E9FCB', land: '#EADFBF', land2: '#B5CD8F', land3: '#C9A77C', snow: '#FBFBF8', grid: '#ffffff', a: '#EADFBF', b: '#B5CD8F', c: '#8EC3E0', d: '#5E9FCB', e: '#24456e' },
    history:     { bg: '#F3ECDF', ink: '#4a3524', accent: '#B5402A', info: '#2F5D8C', stone: '#E8DCC4', stone2: '#CDB991', terracotta: '#C8683F', bronze: '#A87B3F', wood: '#8A5A36', cloth: '#7A3B2E', a: '#E8DCC4', b: '#CDB991', c: '#C8683F', d: '#A87B3F', e: '#4a3524' },
    science:     { bg: '#EEF3F5', ink: '#1F3B57', accent: '#E8553D', info: '#2F7FD8', a: '#DDEBF2', b: '#9FD3C7', c: '#6CB4E4', d: '#8E7CC3', e: '#1F3B57' },
    biology:     { bg: '#F3F0EE', ink: '#3D2B3A', accent: '#E0476B', info: '#2E9E8C', membrane: '#F6B8C4', cyto: '#FCE6E2', nucleus: '#9C6ADE', mito: '#F28C38', er: '#5BB5A2', a: '#FCE6E2', b: '#F6B8C4', c: '#9C6ADE', d: '#5BB5A2', e: '#3D2B3A' },
    space:       { bg: '#EAEAF4', ink: '#232046', accent: '#F26B1D', info: '#4E6CF2', a: '#C9C6E8', b: '#F4C77C', c: '#E07A5F', d: '#7FB5D8', e: '#232046', star: '#9B98C8' },
    spaceDark:   { bg: '#0E1022', ink: '#DCE3FF', accent: '#FFB347', info: '#7FA7FF', a: '#2A2E55', b: '#F4C77C', c: '#E07A5F', d: '#7FB5D8', e: '#DCE3FF', star: '#FFFFFF' },
    engineering: { bg: '#F1F2F0', ink: '#24456e', accent: '#F26B1D', info: '#2f6fe0', steel: '#B8C2CC', steel2: '#8D99A6', brass: '#D4A84B', paint: '#3E6E9E', a: '#D9DEE3', b: '#B8C2CC', c: '#8D99A6', d: '#3E6E9E', e: '#24456e' },
    code:        { bg: '#F5F5F2', ink: '#1E2430', accent: '#F26B1D', info: '#2f6fe0', panel: '#FFFFFF', gutter: '#F0EEE8', a: '#FFFFFF', b: '#E8E6E0', c: '#C9CED6', d: '#5E7A93', e: '#1E2430' },
  };
  PROC.pal = (p) => typeof p === 'object' ? Object.assign({}, PROC.PALETTES.clean, p) : Object.assign({}, PROC.PALETTES.clean, PROC.PALETTES[p || 'clean']);
  PROC.style = { mode: 'toon', outline: true, outlineColor: null, outlineWidth: .02 };   // set once per video: PROC.style.mode='clean'

  // ---------- deterministic math ----------
  PROC.rng = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const hash2 = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
  PROC.noise2 = (x, y, s = 0) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  PROC.fbm = (x, y, s = 0, oct = 5) => { let a = 0, f = 1, amp = .5, n = 0; for (let i = 0; i < oct; i++) { a += amp * PROC.noise2(x * f, y * f, s + i * 13); n += amp; f *= 2; amp *= .5; } return a / n; };
  PROC.smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  PROC.ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  PROC.P = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

  // ---------- materials ----------
  let _grad = null;
  PROC.gradientMap = (T, steps = 3) => { if (_grad && _grad.steps === steps) return _grad.tex;
    const d = new Uint8Array(steps * 4); for (let i = 0; i < steps; i++) { const v = Math.round(110 + 145 * i / (steps - 1)); d.set([v, v, v, 255], i * 4); }
    const tex = new T.DataTexture(d, steps, 1, T.RGBAFormat); tex.minFilter = tex.magFilter = T.NearestFilter; tex.needsUpdate = true; _grad = { steps, tex }; return tex; };
  // o: {emissive, emissiveIntensity, opacity, flat, rough, metal, side, mode}
  PROC.mat = (T, color, o = {}) => { const mode = o.mode || PROC.style.mode;
    const base = { color: new T.Color(color), transparent: o.opacity != null && o.opacity < 1, opacity: o.opacity == null ? 1 : o.opacity, side: o.side || T.FrontSide };
    if (o.emissive) { base.emissive = new T.Color(o.emissive); base.emissiveIntensity = o.emissiveIntensity == null ? .5 : o.emissiveIntensity; }
    if (o.vertexColors) base.vertexColors = true;
    let m;
    if (mode === 'toon') m = new T.MeshToonMaterial(Object.assign(base, { gradientMap: PROC.gradientMap(T, o.steps || 3) }));
    else m = new T.MeshStandardMaterial(Object.assign(base, { roughness: o.rough == null ? .78 : o.rough, metalness: o.metal || 0, flatShading: !!o.flat }));
    if (o.polyOffset) { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; }
    return m; };
  // inverted-hull outline (normal-extruded back faces). Works on any mesh with normals; w in world units.
  PROC.outline = (T, obj, o = {}) => { if (o.enabled === false || (!PROC.style.outline && !o.force)) return obj;
    const col = new T.Color(o.color || PROC.style.outlineColor || '#24456e'), w = o.width || PROC.style.outlineWidth;
    const hulls = [];
    obj.traverse(m => { if (!m.isMesh || m.userData.noOutline || m.userData.isHull) return; hulls.push(m); });
    hulls.forEach(m => { const mat = new T.MeshBasicMaterial({ color: col, side: T.BackSide, fog: true });
      mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`); };
      const h = new T.Mesh(m.geometry, mat); h.userData.isHull = true; h.castShadow = false; h.renderOrder = -1; m.add(h); });
    return obj; };
  // technical-drawing edges (lesson-video look)
  PROC.edges = (T, obj, o = {}) => { const mat = new T.LineBasicMaterial({ color: o.color || '#24456e', transparent: true, opacity: o.opacity == null ? .6 : o.opacity, fog: true });
    obj.traverse(m => { if (m.isMesh && !m.userData.isHull) { const l = new T.LineSegments(new T.EdgesGeometry(m.geometry, o.angle || 25), mat); l.renderOrder = 1; m.add(l); } }); return obj; };
  PROC.shadows = (obj, cast = true, recv = false) => { obj.traverse(m => { if (m.isMesh && !m.userData.isHull) { m.castShadow = cast; m.receiveShadow = recv; } }); return obj; };
  PROC.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  PROC.texture = (T, canvas, o = {}) => { const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.aniso || 4; if (o.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...o.repeat); } return t; };
  PROC.halo = (T, color = '#ffffff', size = 1, opacity = .8) => { const c = PROC.canvas(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, color); gr.addColorStop(.35, color + '73'); gr.addColorStop(1, color + '00'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const s = new T.Sprite(new T.SpriteMaterial({ map: PROC.texture(T, c), transparent: true, opacity, depthWrite: false, toneMapped: false })); s.scale.set(size, size, 1); return s; };
  // lat/lon (degrees) → point on a sphere of radius r (y up, lon 0 at +z, east = +x)
  PROC.latLon = (T, lat, lon, r = 1) => { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
    return new T.Vector3(r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo)); };
})();
