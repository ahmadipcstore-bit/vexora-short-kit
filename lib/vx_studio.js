// ===== vx_studio.js — premium look layer for VEXORA shorts: studio light, hero assets, safe framing, finishing =====
// Deterministic: every value is built once from rng(seed) or is a pure function of t. No downloads needed.
//   VXS.studio(X,{accent,env})         softbox reflection environment (long highlights on metal/glass) + calmer lights
//   VXS.floor(X,{y,r})                 dark glossy stage disc that fades into the background
//   VXS.finish(X,{vignette,grain,contrast})  final grade (call once, after VXS.studio)
//   VXS.dof(X,{aperture,maxblur,focus:t=>dist}) optional depth of field for macro shots (slower)
//   VXS.frame(obj,{dir,fov,rect})      → {p,l,fov} camera pose that fits obj inside the safe rect (no clipped subjects)
//   VXS.explode(group,p)               reversible exploded view, p∈[0,1]: children move along userData.out or outward from the group centre
//   VXS.ghost(group,keep,v)            non-kept meshes fade to a translucent ghost shell, v∈[0,1]; v=0 restores the originals (v1.8.1)
//   VXS.phone(o) · VXS.chip(o) · VXS.wafer(o) · VXS.crystalPuller(o)   hero assets; group.userData has named parts
(function () {
  const VXS = window.VXS = {};
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; if (parent) parent.add(q); return q; };
  const lathe = (pts, seg = 96) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
  const tex = (w, h, draw, o) => VX3.tex.canvas(w, h, draw, o);

  VXS.studio = function (X, o = {}) {
    const T = THREE, room = new T.Scene(), accent = o.accent || '#29d3ff';
    room.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: '#07080c', side: T.BackSide })));
    const box = (w, h, pos, color, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m); };
    box(9, 2.2, [0, 9, 2], '#ffffff', 5);        // top softbox
    box(12, 5, [2, 9, 9], '#dfe8ff', 1.4);       // broad front-top fill (tilted wafers, lids, screens)
    box(1.1, 11, [-8, 1, 4], '#fff1e0', 4);      // long warm strip, left
    box(.7, 11, [8, 2, -2], accent, 5);          // accent strip, right
    box(6, .8, [0, 1, -9], '#8a3dff', 3);        // violet back kicker
    box(.9, 14, [6, 2, 9], '#cfe2ff', 2.2);      // thin front-right strip → glint travelling over glass backs
    box(12, 3, [0, -7, 6], '#1b2233', 1.2);      // soft floor bounce
    // large graded softbox behind the camera: flat glass/metal facing the lens needs something bright to mirror
    const grad = tex(256, 256, c => { const q = c.createLinearGradient(0, 0, 256, 256); q.addColorStop(0, '#ffffff'); q.addColorStop(.45, '#5a6274'); q.addColorStop(1, '#0a0c12'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); });
    const front = new T.Mesh(new T.PlaneGeometry(16, 12), new T.MeshBasicMaterial({ map: grad, color: new T.Color(1.5, 1.5, 1.55), side: T.DoubleSide })); front.position.set(-3, 5, 12); front.lookAt(0, 0, 0); room.add(front);
    const pm = new T.PMREMGenerator(X.renderer);
    X.scene.environment = pm.fromScene(room, .02).texture; pm.dispose();
    X.scene.environmentIntensity = o.env == null ? 1 : o.env;
    X.key.intensity = 1.6; X.rimA.intensity = 1.4; X.rimB.intensity = 1.0; X.amb.intensity = 0;
    X.bg.mat.uniforms.uAmt.value = .7;
    X.bloom.strength = .28; X.bloom.radius = .45; X.bloom.threshold = 1.05;
    return X;
  };

  VXS.floor = function (X, o = {}) {
    const r = o.r || 7, a = tex(512, 512, g => { const q = g.createRadialGradient(256, 256, 40, 256, 256, 256); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }, { linear: true });
    const m = phys({ color: '#0a0b10', metalness: .2, roughness: .28, clearcoat: 1, clearcoatRoughness: .2, alphaMap: a, transparent: true, envMapIntensity: .14 });
    const f = mesh(new THREE.CircleGeometry(r, 96), m, X.scene, 0, o.y || 0, 0); f.rotation.x = -Math.PI / 2; f.castShadow = false;
    return f;
  };

  VXS.finish = function (X, o = {}) {
    const P = new VX3.A.ShaderPass({
      uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uV: { value: o.vignette == null ? .32 : o.vignette }, uG: { value: o.grain == null ? .018 : o.grain }, uC: { value: o.contrast == null ? .22 : o.contrast } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uT,uV,uG,uC; varying vec2 v;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        void main(){ vec2 d=v-0.5; float e=dot(d,d)*0.004;
          vec3 c=vec3(texture2D(tDiffuse,v+d*e).r, texture2D(tDiffuse,v).g, texture2D(tDiffuse,v-d*e).b);
          c=mix(c, c*c*(3.0-2.0*c), uC);
          c*=1.0-uV*smoothstep(0.12,0.55,dot(d*vec2(1.25,1.0),d*vec2(1.25,1.0)));
          c+=(h(gl_FragCoord.xy+fract(uT)*91.7)-0.5)*uG;
          gl_FragColor=vec4(c,1.0); }`,
    });
    X.composer.addPass(P);
    const r = X.render; X.render = t => { P.uniforms.uT.value = t; r(t); };
    return P;
  };

  VXS.dof = function (X, o = {}) {
    const p = new VX3.A.BokehPass(X.scene, X.camera, { focus: 5, aperture: o.aperture || .0016, maxblur: o.maxblur || .007 });
    X.composer.insertPass(p, 1);
    const r = X.render; X.render = t => { p.uniforms.focus.value = o.focus ? o.focus(t) : 5; r(t); };
    return p;
  };

  // fit an object's bounding box into a screen rectangle (stage px). rect default = between brand zone and subtitles.
  VXS.frame = function (obj, o = {}) {
    const T = THREE, fov = o.fov || 30, rc = o.rect || { x0: 90, x1: 630, y0: 300, y1: 860 };
    obj.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(obj), c = b.getCenter(V(0, 0, 0)), dir = V(...(o.dir || [.35, .25, 1])).normalize();
    const cam = new T.PerspectiveCamera(fov, W / H, .02, 800), corners = [];
    for (let i = 0; i < 8; i++) corners.push(V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
    const cx = (rc.x0 + rc.x1) / 2, cy = (rc.y0 + rc.y1) / 2;
    cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);      // where the box centre lands on screen
    const fits = d => { cam.position.copy(c).addScaledVector(dir, d); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      return corners.every(q => { const s = q.clone().project(cam), x = (s.x + 1) / 2 * W, y = (1 - s.y) / 2 * H; return s.z < 1 && x >= rc.x0 && x <= rc.x1 && y >= rc.y0 && y <= rc.y1; }); };
    let lo = .05, hi = 400; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; }
    // express the screen offset as a look-at shift so the normal camera track can use the pose
    const d = hi, p = c.clone().addScaledVector(dir, d); cam.clearViewOffset(); cam.position.copy(p); cam.lookAt(c); cam.updateMatrixWorld();
    const right = V(1, 0, 0).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion), wpp = 2 * d * Math.tan(fov * Math.PI / 360) / H;
    const shift = right.multiplyScalar((W / 2 - cx) * wpp).add(up.multiplyScalar((cy - H / 2) * wpp));
    return { p: p.add(shift).toArray(), l: c.add(shift).toArray(), fov };
  };

  // ---------------------------------------------------------------- reveal helpers (v1.8.1)
  // VXS.explode(group, p) — deterministic, reversible exploded view, p ∈ [0,1]. Every direct child of group moves p × dist along
  //   child.userData.out ([x,y,z] direction in group-local space; [0,0,0] pins it) or an auto outward vector from the group centre.
  //   dist = child.userData.outDist (group units) or group.userData.explodeSpread (default 0.45 × the largest box dimension).
  //   explode(group, 0) restores every child exactly; put parts that move together in one child Group. Returns group.
  VXS.explode = function (group, p = 0) {
    const T = THREE, k = Math.min(1, Math.max(0, +p || 0)), u = group.userData;
    let pl = u._vxsExplode;
    if (!pl) {
      group.updateWorldMatrix(true, true);
      const box = new T.Box3().setFromObject(group), gc = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3());
      const spread = u.explodeSpread != null ? +u.explodeSpread : Math.max(sz.x, sz.y, sz.z) * .45;
      const qi = group.getWorldQuaternion(new T.Quaternion()).invert();
      pl = u._vxsExplode = { items: group.children.map(ch => {
        const home = ch.position.clone(), ud = ch.userData || {};
        let dir;
        if (ud.out != null) {
          const a = Array.isArray(ud.out) ? ud.out : [ud.out.x || 0, ud.out.y || 0, ud.out.z || 0];
          dir = new T.Vector3(+a[0] || 0, +a[1] || 0, +a[2] || 0);
        } else {
          const cb = new T.Box3().setFromObject(ch);
          dir = cb.getCenter(new T.Vector3()).sub(gc).applyQuaternion(qi);   // world → group-local direction
        }
        const pinned = dir.lengthSq() < 1e-12; if (!pinned) dir.normalize();
        const dist = ud.outDist != null ? +ud.outDist : spread;
        return { ch, home, dir, dist: pinned ? 0 : dist };
      }) };
    }
    for (const it of pl.items) it.ch.position.set(it.home.x + it.dir.x * it.dist * k, it.home.y + it.dir.y * it.dist * k, it.home.z + it.dir.z * it.dist * k);
    return group;
  };

  // VXS.ghost(group, keep, v) — translucent ghost-shell reveal, v ∈ [0,1]. Every mesh under group that is NOT kept is switched to
  //   a ghost clone of its material (colour/map kept): transparent, opacity lerp(1 → group.userData.ghostOpacity, v), depthWrite off,
  //   DoubleSide, no shadow casting. keep = (mesh)=>bool | Object3D (it + descendants) | name / [names…] (+ 'prefix*') / RegExp tested
  //   against mesh.name, ancestor names inside group, mesh.userData.part. ghost(group, keep, 0) restores the original materials and
  //   shadow flags exactly (originals are never mutated). Deterministic. Returns the number of ghosted meshes.
  VXS.ghost = function (group, keep, v = 1) {
    const T = THREE, k = Math.min(1, Math.max(0, +v || 0)), u = group.userData;
    let pl = u._vxsGhost;
    if (!pl) {
      const items = [], mk = m => { if (!m || typeof m.clone !== 'function') return m; const g = m.clone(); g.transparent = true; g.opacity = 1; g.depthWrite = false; g.side = T.DoubleSide; return g; };
      group.traverse(o => { if (!o.isMesh) return; const orig = o.material; items.push({ mesh: o, orig, cast: o.castShadow, ghost: Array.isArray(orig) ? orig.map(mk) : mk(orig) }); });
      pl = u._vxsGhost = { items };
    }
    const re = keep instanceof RegExp ? keep : null;
    const names = typeof keep === 'string' ? [keep] : (Array.isArray(keep) && keep.every(x => typeof x === 'string') ? keep : null);
    const kept = m => {
      if (keep == null) return false;
      if (typeof keep === 'function') return !!keep(m);
      if (keep.isObject3D) { for (let o = m; o; o = o.parent) { if (o === keep) return true; if (o === group) break; } return false; }
      if (!names && !re) return false;
      for (let o = m; o && o !== group; o = o.parent) {
        for (const s of [o.name, o.userData && o.userData.part]) if (s && (re ? re.test(s) : names.some(n => n === s || (n.endsWith('*') && s.startsWith(n.slice(0, -1)))))) return true;
      }
      return false;
    };
    const op = 1 + ((u.ghostOpacity == null ? .12 : +u.ghostOpacity) - 1) * k;
    let n = 0;
    for (const it of pl.items) {
      const m = it.mesh, g = it.ghost;
      if (k <= 0 || kept(m)) { if (m.material !== it.orig) m.material = it.orig; m.castShadow = it.cast; continue; }
      const setOp = x => { if (x && 'opacity' in x) { x.opacity = op; x.depthWrite = op > .95; } };
      if (Array.isArray(g)) g.forEach(setOp); else setOp(g);
      if (m.material !== g) m.material = g;
      m.castShadow = false; n++;
    }
    return n;
  };

  // ---------------------------------------------------------------- hero assets
  VXS.lens = function (r, ring = '#c9ccd2') {
    const T = THREE, g = new T.Group();
    const metal = phys({ color: ring, metalness: 1, roughness: .14 }), black = phys({ color: '#030406', metalness: .3, roughness: .3 });
    mesh(lathe([[r * .8, 0], [r, 0], [r, r * .34], [r * .96, r * .42], [r * .87, r * .42], [r * .82, r * .33], [r * .8, 0]]), metal, g).rotation.x = Math.PI / 2;
    mesh(new T.CircleGeometry(r * .81, 64), black, g, 0, 0, r * .08);
    [.66, .5, .34].forEach((k, i) => mesh(new T.TorusGeometry(r * k, r * .028, 10, 72), i === 1 ? phys({ color: '#3a3f4a', metalness: 1, roughness: .25 }) : black, g, 0, 0, r * (.12 + i * .05)));
    const dome = mesh(new T.SphereGeometry(r * .78, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), phys({ color: '#0a1230', metalness: 0, roughness: .02, transparent: true, opacity: .42, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [180, 420], envMapIntensity: 2 }), g, 0, 0, r * .2);
    dome.rotation.x = Math.PI / 2; dome.scale.y = .28; dome.castShadow = false;
    return g;
  };

  VXS.phone = function (o = {}) {
    const T = THREE, g = new T.Group(), w = o.w || 1.03, h = o.h || 2.18, d = o.d || .105, r = o.r || .15;
    const frameMat = phys({ color: o.frame || '#8f8b84', metalness: 1, roughness: .22, roughnessMap: VX3.tex.noise(256, 256, 4, { amp: 30, repeat: [2, 8] }) });
    const frameMesh = mesh(VX3.slab(w, h, d, r, .022, 32), frameMat, g); frameMesh.name = 'frame';
    const back = mesh(VX3.slab(w - .032, h - .032, .012, r - .016, .004, 32), phys({ color: o.back || '#56617a', metalness: .62, roughness: .33, clearcoat: 1, clearcoatRoughness: .22 }), g, 0, 0, d / 2 + .001); back.name = 'back';
    const glass = mesh(VX3.slab(w - .026, h - .026, .01, r - .013, .003, 32), VX3.mat.blackGlass(), g, 0, 0, -d / 2 - .001); glass.name = 'glass';
    const hue = o.hue == null ? 210 : o.hue;
    const wall = tex(720, 1560, (c, W2, H2) => {                 // flowing light ribbons, not icon squares
      c.fillStyle = '#03040a'; c.fillRect(0, 0, W2, H2); c.globalCompositeOperation = 'lighter'; const R = rng(11);
      for (let i = 0; i < 46; i++) { const y = H2 * (.34 + i * .009), q = c.createLinearGradient(0, 0, W2, 0), hh = hue + i * 2.4;
        q.addColorStop(0, `hsla(${hh},90%,55%,0)`); q.addColorStop(.5, `hsla(${hh},90%,${48 + R() * 20}%,.24)`); q.addColorStop(1, `hsla(${hh + 60},90%,55%,0)`);
        c.strokeStyle = q; c.lineWidth = 3 + R() * 9; c.beginPath(); c.moveTo(-40, y + 260); c.bezierCurveTo(W2 * .3, y - 380 + i * 6, W2 * .62, y + 420 - i * 8, W2 + 40, y - 240); c.stroke(); }
    });
    const scr = new T.Mesh(new T.PlaneGeometry(w - .08, h - .08), new T.MeshBasicMaterial({ map: wall, toneMapped: false, transparent: true, alphaMap: tex(512, 1080, (c, W2, H2) => { c.fillStyle = '#000'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(0, 0, W2, H2, 58); c.fill(); }, { linear: true }) }));
    scr.rotation.y = Math.PI; scr.position.z = -d / 2 - .0085; scr.name = 'screen'; g.add(scr);
    const isle = new T.Group(); isle.name = 'island'; isle.position.set(-w * .22, h * .28, d / 2 + .006); g.add(isle);
    mesh(VX3.slab(w * .4, w * .72, .034, .11, .012, 32), phys({ color: o.back || '#3d465c', metalness: .7, roughness: .2, clearcoat: 1 }), isle, 0, 0, .012);
    const lenses = [.22, 0, -.22].map((y, i) => { const L = VXS.lens(w * .098); L.name = 'lens' + i; L.position.set(0, y * w, .03); isle.add(L); return L; });
    mesh(new T.CylinderGeometry(.032, .032, .012, 40), phys({ color: '#f5ead0', roughness: .2, clearcoat: 1 }), isle, w * .29, .22 * w, -.004).rotation.x = Math.PI / 2;
    const buttons = [[.34, .3], [.02, .18]].map(([y, l]) => { const b = mesh(VX3.rbox(.03, l, d * .42, .012), frameMat, g, w / 2 + .01, y, 0); b.name = 'buttons'; return b; });
    const port = mesh(VX3.rbox(.14, .016, .034, .008), VX3.mat.blackPlastic(), g, 0, -h / 2 - .001, 0); port.name = 'port';
    const holes = []; for (let i = 0; i < 6; i++) { const hm = mesh(new T.SphereGeometry(.009, 10, 8), VX3.mat.blackPlastic(), g, .14 + i * .03, -h / 2, 0); hm.name = 'holes'; holes.push(hm); }
    g.userData = { screen: scr, island: isle, lenses, frame: frameMesh, back, glass };
    // explode directions (v1.8.1): frame fixed, back + island out (+z), glass + screen forward (−z), buttons/port/holes pinned
    g.userData.explodeSpread = .5;
    frameMesh.userData.out = [0, 0, 0];
    back.userData.out = [0, 0, 1]; back.userData.outDist = .5;
    isle.userData.out = [0, 0, 1]; isle.userData.outDist = .95;
    glass.userData.out = [0, 0, -1]; glass.userData.outDist = .35;
    scr.userData.out = [0, 0, -1]; scr.userData.outDist = .7;
    [...buttons, port, ...holes].forEach(o => { o.userData.out = [0, 0, 0]; });
    return g;
  };

  VXS.chip = function (o = {}) {
    const T = THREE, g = new T.Group(), R = rng(o.seed || 5);
    const traces = tex(1024, 1024, c => { c.fillStyle = '#07261c'; c.fillRect(0, 0, 1024, 1024); c.strokeStyle = 'rgba(120,220,170,.28)'; c.lineWidth = 3; const q = rng(8);
      for (let i = 0; i < 150; i++) { let x = q() * 1024, y = q() * 1024; c.beginPath(); c.moveTo(x, y); x += (q() - .5) * 220; c.lineTo(x, y); const s = (q() - .5) * 120; c.lineTo(x + s, y + s); c.stroke(); c.fillStyle = '#b99a55'; c.beginPath(); c.arc(x + s, y + s, 4, 0, 7); c.fill(); } });
    const body = mesh(VX3.slab(2, 2, .09, .07, .012), phys({ map: traces, color: '#ffffff', roughness: .34, metalness: .15, clearcoat: .8 }), g); body.name = 'substrate';
    const gold = VX3.mat.gold({ roughness: .24 }), cap = VX3.mat.mlcc(), tin = VX3.mat.tin();
    const pad = new T.InstancedMesh(new T.BoxGeometry(.038, .12, .006), gold, 88), D = new T.Object3D(); let n = 0;
    for (let s = 0; s < 4; s++) for (let i = 0; i < 22; i++) { const a = -.82 + i * .078, e = .915, pos = [[a, e], [a, -e], [e, a], [-e, a]][s]; D.position.set(pos[0], pos[1], .048); D.rotation.z = s > 1 ? Math.PI / 2 : 0; D.updateMatrix(); pad.setMatrixAt(n++, D.matrix); }
    pad.name = 'pads'; g.add(pad);
    const caps = [];
    for (let i = 0; i < 56; i++) { const s = i % 4, a = -.62 + Math.floor(i / 4) * .095, e = .7 + (R() > .5 ? .03 : -.03), pos = [[a, e], [a, -e], [e, a], [-e, a]][s], p = new T.Group(); p.position.set(pos[0], pos[1], .06); p.rotation.z = s > 1 ? Math.PI / 2 : 0; p.name = 'caps'; caps.push(p); g.add(p);
      mesh(VX3.rbox(.04, .075, .032, .008), cap, p); [-.04, .04].forEach(y => mesh(VX3.rbox(.042, .018, .034, .006), tin, p, 0, y, 0)); }
    const inter = mesh(VX3.slab(1.18, 1.18, .05, .09, .014), VX3.mat.blackAnodized(), g, 0, 0, .058); inter.name = 'interposer';
    const lid = mesh(VX3.slab(1.04, 1.04, .09, .08, .026), VX3.mat.aluminium({ color: '#b9bec6', roughness: .26, roughnessMap: VX3.tex.noise(256, 256, 12, { amp: 46, repeat: [1, 6] }) }), g, 0, 0, .11); lid.name = 'lid';
    const mark = new T.Mesh(new T.PlaneGeometry(.7, .35), new T.MeshBasicMaterial({ map: tex(512, 256, c => { c.clearRect(0, 0, 512, 256); c.fillStyle = 'rgba(30,34,42,.82)'; c.font = '800 120px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.mark || 'SoC', 256, 128); }), transparent: true })); mark.position.set(0, 0, .047); mark.name = 'mark'; lid.add(mark);
    g.userData = { lid, mark, body, pad, interposer: inter, caps };
    // explode directions (v1.8.1): the substrate stays as the base, the stack lifts, the capacitors fan out radially (auto)
    g.userData.explodeSpread = .55;
    body.userData.out = [0, 0, -1]; body.userData.outDist = .42;
    pad.userData.out = [0, 0, -1]; pad.userData.outDist = .26;
    inter.userData.out = [0, 0, 1]; inter.userData.outDist = .12;
    lid.userData.out = [0, 0, 1]; lid.userData.outDist = .8;
    return g;
  };

  VXS.wafer = function (o = {}) {
    const T = THREE, g = new T.Group(), r = o.r || 1.2;
    const dies = tex(1024, 1024, c => { c.fillStyle = '#8a8f9c'; c.fillRect(0, 0, 1024, 1024); const q = rng(21), s = 64;
      for (let x = 0; x < 1024; x += s) for (let y = 0; y < 1024; y += s) { c.fillStyle = `hsl(${215 + q() * 30},16%,${38 + q() * 6}%)`; c.fillRect(x + 3, y + 3, s - 6, s - 6);
        c.fillStyle = 'rgba(230,235,255,.3)'; c.fillRect(x + 8, y + 8, 30, 20); c.fillRect(x + 42, y + 8, 14, 46); for (let k = 0; k < 6; k++) c.fillRect(x + 8, y + 33 + k * 4, 30, 1.5); } });
    const top = phys({ map: dies, color: '#ffffff', metalness: .72, roughness: .2, emissive: '#ffffff', emissiveMap: dies, emissiveIntensity: .07, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [220, 700], clearcoat: 1, clearcoatRoughness: .04 });
    const side = VX3.mat.steel({ color: '#aab0ba', roughness: .12 }), n = .035;
    const s = new T.Shape(); s.absarc(0, 0, r, -Math.PI / 2 + n, Math.PI * 1.5 - n, false); s.lineTo(0, -r + .06); s.closePath();
    const body = new T.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 3, curveSegments: 160 }); mesh(body, side, g);
    const face = new T.ShapeGeometry(s, 160), uv = face.attributes.uv, p = face.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * r) + .5, p.getY(i) / (2 * r) + .5);
    mesh(face, top, g, 0, 0, .029); g.userData = { top }; return g;
  };

  // Czochralski puller: hollow quartz crucible, glowing melt, heater coil, ingot with seed neck, cone and growth ridges
  VXS.crystalPuller = function (o = {}) {
    const T = THREE, g = new T.Group();
    mesh(lathe([[0, -.62], [.98, -.62], [1.16, -.5], [1.2, .08], [1.14, .12], [1.1, .06], [1.08, -.44], [.94, -.54], [0, -.54]]), phys({ color: '#26272c', metalness: .7, roughness: .38 }), g);
    mesh(lathe([[1.01, -.45], [1.04, .12], [1.075, .12], [1.07, .08]]), phys({ color: '#f1ead8', roughness: .12, clearcoat: 1, side: T.DoubleSide }), g);
    const lava = tex(512, 512, c => { const q = c.createRadialGradient(256, 256, 30, 256, 256, 256); q.addColorStop(0, '#fff3c4'); q.addColorStop(.35, '#ffae3b'); q.addColorStop(1, '#a52d05'); c.fillStyle = q; c.fillRect(0, 0, 512, 512);
      const R = rng(4); for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(255,${150 + R() * 100},80,${.08 + R() * .16})`; c.lineWidth = 1 + R() * 4; c.beginPath(); c.arc(256, 256, 40 + R() * 210, R() * 6.3, R() * 6.3 + .3 + R()); c.stroke(); } });
    const melt = new T.Mesh(new T.CircleGeometry(1.035, 96), new T.MeshBasicMaterial({ map: lava, color: new T.Color(1.35, 1.2, 1.1) })); melt.rotation.x = -Math.PI / 2; melt.position.y = .02; g.add(melt);
    const glow = new T.PointLight('#ff8a2a', 5, 5, 2); glow.position.set(0, .3, 0); g.add(glow);
    const turns = 5, pts = []; for (let i = 0; i <= turns * 72; i++) { const a = i / 72 * Math.PI * 2; pts.push(V(Math.cos(a) * 1.34, -.56 + i / (turns * 72) * .6, Math.sin(a) * 1.34)); }
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), turns * 144, .036, 14), VX3.mat.copper({ roughness: .2 }), g);
    mesh(lathe([[0, -.9], [1.5, -.9], [1.56, -.84], [1.5, -.68], [.8, -.66], [0, -.66]]), phys({ color: '#3a3d45', metalness: 1, roughness: .32 }), g);
    const ingot = new T.Group(); g.add(ingot);
    const prof = [[0, .04], [.4, .04]]; for (let i = 0; i <= 160; i++) { const y = .05 + i / 160 * 1.25; prof.push([.43 + .006 * Math.sin(y * 62) + .003 * Math.sin(y * 157), y]); }
    prof.push([.42, 1.34], [.3, 1.48], [.14, 1.62], [.05, 1.68], [.035, 1.82], [0, 1.82]);
    mesh(lathe(prof, 128), phys({ color: '#8d95a6', metalness: 1, roughness: .17, clearcoat: .4 }), ingot);
    const hot = mesh(new T.TorusGeometry(.445, .014, 12, 128), VX3.mat.emissive('#ffb45a', 2.6), ingot, 0, .045, 0); hot.rotation.x = Math.PI / 2;
    const steel = VX3.mat.steel({ roughness: .18 });
    mesh(new T.CylinderGeometry(.075, .075, .2, 40), steel, ingot, 0, 1.9, 0); mesh(new T.CylinderGeometry(.022, .022, .5, 24), steel, ingot, 0, 2.2, 0);
    g.userData = { ingot, melt, glow }; return g;
  };
})();
