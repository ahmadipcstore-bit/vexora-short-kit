// (world-video copy: label direction auto from text, safe area from engine SAFE)
// ===== cine_kit.js — reusable helpers for "cinematic world" scenes (Three.js r170, fully deterministic) =====
// Classic script; every function takes THREE explicitly (window.THREE exists only after READY).
//   CINE.track(keys,{tension})        time-parameterised Catmull-Rom (cubic Hermite) over any numeric fields → f(t)
//   CINE.lineMat / CINE.edges          technical-drawing outlines (EdgesGeometry + LineBasicMaterial)
//   CINE.poly(pts)                     polyline with arc-length lookup  .at(d) → {p:Vector3, dir:Vector3}
//   CINE.ribbon(T,poly,opts)           flat trace ribbon whose visible span [d0,d1] is set per frame (drawRange)
//   CINE.particles(T,n,opts)           Points cloud; positions written per frame from a pure function
//   CINE.haloTex(T)                    radial-gradient sprite texture
//   CINE.project(cam,v,W,H)            world → stage px
//   CINE.labels(parent,W,H)            diegetic callouts: leader line + dot + one keyword, revealed RTL
(function () {
  const CINE = {};
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eo = p => 1 - Math.pow(1 - p, 3);

  // ---------- camera / value tracks: keys [{t, p:[x,y,z], l:[x,y,z], fov:n, hold?:true}] ----------
  // C1-continuous in TIME (tangent = (v[i+1]-v[i-1])/(t[i+1]-t[i-1])), zero velocity at first/last/hold keys.
  CINE.track = function (keys, o = {}) {
    const ten = o.tension == null ? 1 : o.tension, n = keys.length;
    const names = Object.keys(keys[0]).filter(k => k !== 't' && k !== 'hold');
    const arr = v => (Array.isArray(v) ? v : [v]);
    const tan = {};
    names.forEach(nm => {
      tan[nm] = keys.map((k, i) => {
        const v = arr(k[nm]);
        if (k.hold || i === 0 || i === n - 1) return v.map(() => 0);
        const a = arr(keys[i - 1][nm]), b = arr(keys[i + 1][nm]), dt = keys[i + 1].t - keys[i - 1].t;
        return v.map((_, j) => ten * (b[j] - a[j]) / dt);
      });
    });
    return function (t) {
      const out = {};
      let i = 0;
      if (t <= keys[0].t) { names.forEach(nm => out[nm] = keys[0][nm]); return out; }
      if (t >= keys[n - 1].t) { names.forEach(nm => out[nm] = keys[n - 1][nm]); return out; }
      while (i < n - 2 && t >= keys[i + 1].t) i++;
      const k0 = keys[i], k1 = keys[i + 1], h = k1.t - k0.t, s = (t - k0.t) / h;
      const s2 = s * s, s3 = s2 * s, h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
      names.forEach(nm => {
        const a = arr(k0[nm]), b = arr(k1[nm]), ma = tan[nm][i], mb = tan[nm][i + 1];
        const r = a.map((_, j) => h00 * a[j] + h10 * h * ma[j] + h01 * b[j] + h11 * h * mb[j]);
        out[nm] = Array.isArray(k0[nm]) ? r : r[0];
      });
      return out;
    };
  };

  // ---------- outlines ----------
  CINE.lineMat = (T, color = 0x2d4f7c, opacity = .7) => new T.LineBasicMaterial({ color, transparent: opacity < 1, opacity, fog: true });
  CINE.edges = (T, mesh, mat, thresh = 25) => { const l = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, thresh), mat); l.renderOrder = 1; mesh.add(l); return l; };

  // ---------- polyline with arc length ----------
  CINE.poly = function (T, pts) {
    const P = pts.map(p => new T.Vector3(p[0], p[1], p[2])), L = [0];
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
    const total = L[L.length - 1];
    const at = (d, out) => {
      d = cl(d, 0, total); let i = 1; while (i < P.length - 1 && L[i] < d) i++;
      const a = P[i - 1], b = P[i], seg = (L[i] - L[i - 1]) || 1, f = (d - L[i - 1]) / seg;
      const p = (out || new T.Vector3()).copy(a).lerp(b, f);
      return { p, dir: b.clone().sub(a).normalize() };
    };
    return { P, L, total, at };
  };

  // ---------- flat ribbon on a horizontal polyline; show(d0,d1) reveals that span ----------
  CINE.ribbon = function (T, poly, o = {}) {
    const step = o.step || .05, w = (o.width || .1) / 2, y = o.y == null ? .015 : o.y;
    const N = Math.max(1, Math.ceil(poly.total / step)), pos = new Float32Array(N * 18);
    for (let i = 0; i < N; i++) {
      const a = poly.at(i * step).p.clone(), b = poly.at(Math.min(poly.total, (i + 1) * step)).p.clone();
      const d = b.clone().sub(a); d.y = 0; d.normalize(); const nx = -d.z * w, nz = d.x * w;
      const q = [[a.x + nx, a.z + nz], [a.x - nx, a.z - nz], [b.x - nx, b.z - nz], [b.x + nx, b.z + nz]];
      [0, 1, 2, 0, 2, 3].forEach((k, j) => { pos[i * 18 + j * 3] = q[k][0]; pos[i * 18 + j * 3 + 1] = y; pos[i * 18 + j * 3 + 2] = q[k][1]; });
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.MeshBasicMaterial({ color: o.color || 0xff7a1a, transparent: true, opacity: o.opacity == null ? 1 : o.opacity, depthWrite: false, toneMapped: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new T.Mesh(g, m); mesh.renderOrder = 2; mesh.frustumCulled = false;
    return {
      mesh, total: poly.total, mat: m,
      show(d0, d1, op = 1) {
        d0 = cl(d0, 0, poly.total); d1 = cl(d1, 0, poly.total);
        const i0 = Math.floor(d0 / step), i1 = Math.ceil(d1 / step);
        mesh.visible = d1 > d0 + 1e-4 && op > 0; if (!mesh.visible) return;
        g.setDrawRange(i0 * 6, (i1 - i0) * 6); m.opacity = op;
      }
    };
  };

  // ---------- particles ----------
  CINE.particles = function (T, n, o = {}) {
    const pos = new Float32Array(n * 3), g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.PointsMaterial({ color: o.color || 0xff7a1a, size: o.size || .12, sizeAttenuation: true, map: o.map || null, transparent: true, depthWrite: false, toneMapped: false, alphaTest: .01 });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3;
    return {
      points: pts, mat: m, n,
      // fn(i) → [x,y,z] or null (hidden: parked far below the floor)
      set(fn, opacity = 1, size) {
        for (let i = 0; i < n; i++) { const v = fn(i); if (v) { pos[i * 3] = v[0]; pos[i * 3 + 1] = v[1]; pos[i * 3 + 2] = v[2]; } else { pos[i * 3] = 0; pos[i * 3 + 1] = -999; pos[i * 3 + 2] = 0; } }
        g.attributes.position.needsUpdate = true; m.opacity = opacity; if (size != null) m.size = size; pts.visible = opacity > 0;
      }
    };
  };

  CINE.haloTex = function (T, stops) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    (stops || [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]).forEach(s => gr.addColorStop(s[0], s[1]));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  };

  CINE.project = function (cam, v, W, H) {
    const p = v.clone().project(cam);
    return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, z: p.z, vis: p.z < 1 && p.z > -1 };
  };

  // ---------- diegetic labels: anchor dot + leader + ONE keyword; no card, white halo for legibility ----------
  CINE.labels = function (parent, W, H, o = {}) {
    const NS = 'http://www.w3.org/2000/svg';
    const root = document.createElement('div'); root.style.cssText = 'position:absolute;inset:0;pointer-events:none'; parent.appendChild(root);
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible'; root.appendChild(svg);
    const mctx = document.createElement('canvas').getContext('2d');
    const ink = o.ink || '#16202A', acc = o.accent || '#F26B1D', line = o.line || '#2d4f7c';
    const list = [];
    function add(html, opt = {}) {
      const size = opt.size || 66, weight = opt.weight || 900, rtl = opt.dir ? opt.dir === 'rtl' : isRTLtext(html);
      const plain = html.replace(/<[^>]+>/g, '');
      mctx.font = `${weight} ${size}px Vaz`; const tw = Math.ceil(mctx.measureText(plain).width) + 8;
      const el = document.createElement('div');
      el.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;direction:${rtl ? 'rtl' : 'ltr'};font:${weight} ${size}px/1.25 Vaz;color:${opt.color || ink};` +
        `text-shadow:0 0 3px rgba(255,255,255,.95),0 0 16px rgba(255,255,255,.95),0 0 34px rgba(255,255,255,.85);padding:0 4px .08em;opacity:0`;
      el.innerHTML = html.replace(/<b>/g, `<b style="color:${acc};font-weight:${weight}">`);
      root.appendChild(el);
      const bar = document.createElement('div'); bar.style.cssText = `position:absolute;left:0;top:0;height:5px;border-radius:3px;background:${acc};opacity:0`; root.appendChild(bar);
      const ln = document.createElementNS(NS, 'line'); ln.setAttribute('stroke', line); ln.setAttribute('stroke-width', '2.5'); ln.setAttribute('stroke-linecap', 'round'); svg.appendChild(ln);
      const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('fill', '#fff'); dot.setAttribute('stroke', acc); dot.setAttribute('stroke-width', '5'); svg.appendChild(dot);
      const L = { el, bar, ln, dot, tw, th: Math.round(size * 1.25), rtl, size };
      // a:{x,y} projected anchor; dx,dy: label offset (px) from anchor to the label's bottom-centre; pin/pout 0..1
      L.set = function (a, dx, dy, pin, pout = 0, jit = 0) {
        const on = pin > 0 && pout < 1 && a && a.vis !== false;
        el.style.opacity = on ? String(1 - pout) : '0'; bar.style.opacity = el.style.opacity;
        const inF = a && a.x > 8 && a.x < W - 8 && a.y > 8 && a.y < H - 8;
        ln.style.opacity = on && inF ? String((1 - pout) * .9) : '0'; dot.style.opacity = ln.style.opacity;
        if (!on) return;
        const M = 64; let cx = a.x + dx + jit, by = a.y + dy;
        cx = cl(cx, M + L.tw / 2, W - M - L.tw / 2); by = cl(by, (typeof SAFE!=='undefined'?SAFE.y0:170) + L.th, (typeof SAFE!=='undefined'?SAFE.y1:H - 260));
        const pl = eo(cl(pin * 1.7)), pt = eo(cl((pin - .25) / .75));
        const x0 = cx - L.tw / 2, y0 = by - L.th;
        const cut = (1 - pt) * 100;
        // reveal by opacity + rise + slight scale, never clip mid-glyph (a clip wipe made «رام» read «راه» / «فقط خ…» mid-reveal)
        el.style.clipPath = 'none'; el.style.opacity = String(((1 - pout) * pt).toFixed(3)); bar.style.opacity = el.style.opacity;
        // (no CSS filter on labels: blur+clip-path+text-shadow produced dark raster blocks in headless SwiftShader)
        el.style.transformOrigin = '50% 100%'; el.style.transform = `translate(${x0.toFixed(1)}px,${(y0 + (1 - pt) * 16 - pout * 18).toFixed(1)}px) scale(${(.95 + .05 * pt).toFixed(4)})`;
        const bw = L.tw * .32 * pt; bar.style.width = bw.toFixed(1) + 'px';
        bar.style.transform = `translate(${(rtl ? x0 + L.tw - bw - 4 : x0 + 4).toFixed(1)}px,${(by + 4 - pout * 18).toFixed(1)}px)`;
        // leader from anchor to the nearest point under/over the label
        const ex = cl(a.x, x0 + 20, x0 + L.tw - 20), ey = a.y > by ? by + 16 : y0 - 6;
        ln.setAttribute('x1', a.x); ln.setAttribute('y1', a.y);
        ln.setAttribute('x2', (a.x + (ex - a.x) * pl).toFixed(1)); ln.setAttribute('y2', (a.y + (ey - a.y) * pl).toFixed(1));
        dot.setAttribute('cx', a.x); dot.setAttribute('cy', a.y); dot.setAttribute('r', (8 * Math.min(1, pin * 4)).toFixed(2));
      };
      list.push(L); return L;
    }
    return { root, svg, add, list };
  };

  window.CINE = CINE;
})();
