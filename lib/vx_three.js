// ===== vx_three.js — semi-realistic Three.js world for VEXORA shorts (r170, deterministic, headless-safe) =====
//   VX3.boot()                 import three + addons (bloom, rounded box, HDR, GLTF); decode WV_GLB / WV_HDR / WV_IMG
//   VX3.world(o)               renderer (ACES, sRGB, PCF soft shadows, MSAA composer) + scene + camera + animated dark
//                              gradient background (inside the scene, so bloom/transmission see it) + HDRI env + key/rim lights
//                              + UnrealBloom. o: {palette:[c1,c2,c3,c4], seed, bloom:{strength,radius,threshold}, exposure,
//                              hdri:'name'|null, envIntensity, fov, ao:true|{quality,aoRadius,intensity,...}}
//                              ao → N8AOPass (N8AO, lib/vendor/n8ao) replaces the RenderPass: screens contact shadows in
//                              corners/crevices (v1.8). X.ao is the pass; X.setAO({...}|false|true) retunes/switches it live.
//   VX3.AO                     default N8AO settings tuned for VEXORA hero scales (override per world or per station)
//   VX3.mat.<preset>(o)        reference-based PBR presets (aluminium, glass, gold, pcb, die …) — see docs/04-materials.md
//   VX3.tex.canvas(w,h,draw)   CanvasTexture from a 2D drawing (labels on chips, PCB traces, iris …)
//   VX3.img(name)              Texture from an image packed by `vx.py photo` (window.WV_IMG[name] base64)
//   VX3.contactShadow(w,d,op)  soft AO-ish blob under an object (radial gradient plane)
//   VX3.cam(keys)              camera track (C1 Hermite over {t,p,l,fov}) + never-zero drift so the camera never freezes
//   VX3.camState(t)            {p,l,fov} for gates (`vx.py check` samples the speed)
(function () {
  const VX3 = window.VX3 = { gltf: {}, models: {}, hdr: {}, imgs: {}, ready: false };
  const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
  VX3.boot = async function () {
    const T = await import('three'); window.THREE = T;
    VX3.A = {
      EffectComposer: (await import('three/addons/postprocessing/EffectComposer.js')).EffectComposer,
      RenderPass: (await import('three/addons/postprocessing/RenderPass.js')).RenderPass,
      UnrealBloomPass: (await import('three/addons/postprocessing/UnrealBloomPass.js')).UnrealBloomPass,
      OutputPass: (await import('three/addons/postprocessing/OutputPass.js')).OutputPass,
      RoundedBoxGeometry: (await import('three/addons/geometries/RoundedBoxGeometry.js')).RoundedBoxGeometry,
      RoomEnvironment: (await import('three/addons/environments/RoomEnvironment.js')).RoomEnvironment,
      ShaderPass: (await import('three/addons/postprocessing/ShaderPass.js')).ShaderPass,
      BokehPass: (await import('three/addons/postprocessing/BokehPass.js')).BokehPass,
    };
    try { const m = await import('n8ao'); VX3.A.N8AOPass = m.N8AOPass; } catch (e) { console.warn('N8AO unavailable (no importmap entry n8ao?): AO off', e); }
    const names = Object.keys(window.WV_GLB || {});
    if (names.length) {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); const loader = new GLTFLoader();
      // GLB slimming (`vx.py model` / assets.py normalize) may emit EXT_meshopt_compression + KHR_mesh_quantization + EXT_texture_webp
      try { const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js'); loader.setMeshoptDecoder(MeshoptDecoder); } catch (e) { console.warn('MeshoptDecoder unavailable', e); }
      for (const n of names) { const g = await new Promise((res, rej) => loader.parse(b64(window.WV_GLB[n]), '', res, rej)); VX3.gltf[n] = g; VX3.models[n] = g.scene; }
    }
    if (window.WV_HDR && Object.keys(window.WV_HDR).length) {
      const { RGBELoader } = await import('three/addons/loaders/RGBELoader.js'); const rl = new RGBELoader();
      for (const n of Object.keys(window.WV_HDR)) { const d = rl.parse(b64(window.WV_HDR[n])); const t = new T.DataTexture(d.data, d.width, d.height, T.RGBAFormat, d.type); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.LinearSRGBColorSpace; t.flipY = true; t.needsUpdate = true; VX3.hdr[n] = t; }
    }
    for (const n of Object.keys(window.WV_IMG || {})) {
      const src = window.WV_IMG[n], mime = /^\/9j/.test(src) ? 'image/jpeg' : 'image/png';
      const im = new Image(); im.src = `data:${mime};base64,${src}`; await im.decode(); VX3.imgs[n] = im;
    }
    VX3.ready = true; return true;
  };
  VX3.img = function (name, o = {}) {
    const T = THREE, im = VX3.imgs[name]; if (!im) { console.warn('VX3.img missing', name); return null; }
    const t = new T.Texture(im); t.colorSpace = o.linear ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
  };

  // ---------- animated dark gradient background (shader, black base, drifting accent blobs, dithered) ----------
  const BG_VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.0,1.0); }`;
  const BG_FS = `precision highp float; varying vec2 vUv; uniform float uT; uniform vec3 uC[4]; uniform vec4 uP[4]; uniform float uAmt; uniform vec2 uRes; uniform float uDim;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 a = vec2(uRes.x/uRes.y, 1.0); vec2 p = vUv * a; vec3 col = vec3(0.0);
      for (int i=0;i<4;i++){
        vec4 P = uP[i];                       // P.xy centre (already drifting, computed on CPU), P.z radius, P.w strength
        float d = length(p - P.xy * a); col += uC[i] * P.w * exp(-d*d/(P.z*P.z));
      }
      float v = smoothstep(1.25, 0.25, length((vUv-0.5)*vec2(1.0,1.15)));   // vignette towards black
      col *= mix(0.55, 1.0, v) * uAmt * uDim;
      col += (h(gl_FragCoord.xy + uT*60.0) - 0.5) / 255.0 * 1.5;            // dither against banding (deterministic per frame)
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`;
  VX3.background = function (scene, o = {}) {
    const T = THREE, pal = (o.palette || ['#6a2cff', '#00c2ff', '#ff3d9a', '#1a3cff']).map(c => new T.Color(c));
    const R = rng(o.seed || 7), blobs = pal.map((c, i) => ({ ph: R() * 100, sp: .05 + R() * .05, r: .38 + R() * .22, w: (o.strength || .34) * (i === 0 ? 1 : .55 + R() * .45) }));
    const mat = new T.ShaderMaterial({ vertexShader: BG_VS, fragmentShader: BG_FS, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { uT: { value: 0 }, uC: { value: pal }, uP: { value: pal.map(() => new T.Vector4()) }, uAmt: { value: 1 }, uRes: { value: new T.Vector2(W, H) }, uDim: { value: 1 } } });
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), mat); q.frustumCulled = false; q.renderOrder = -1000; scene.add(q);
    const upd = t => {   // blob centres wander on seeded smooth noise (random-looking, fully deterministic)
      mat.uniforms.uT.value = t;
      blobs.forEach((b, i) => {
        const x = .5 + .42 * noise1(t * b.sp + b.ph, 11 + i), y = .5 + .40 * noise1(t * b.sp * .9 + b.ph + 50, 31 + i);
        const pulse = 1 + .18 * noise1(t * .23 + b.ph, 71 + i);
        mat.uniforms.uP.value[i].set(x, y, b.r * (1 + .12 * noise1(t * .17 + b.ph, 91 + i)), b.w * pulse);
      });
    };
    upd(0); return { mesh: q, mat, update: upd };
  };

  // ---------- ambient occlusion: N8AO (N8python/n8ao, CC0) — opt-in, deterministic (no temporal accumulation) ----------
  VX3.AO = { quality: 'Medium', aoRadius: 1.1, distanceFalloff: 1.0, intensity: 2.4, halfRes: false, screenSpaceRadius: false,
             color: '#000000', depthMips: true, biasOffset: 0, biasMultiplier: 0, colorMultiply: true };
  const AO_KEYS = ['aoRadius', 'distanceFalloff', 'intensity', 'halfRes', 'screenSpaceRadius', 'color', 'depthMips', 'biasOffset', 'biasMultiplier',
                   'colorMultiply', 'aoSamples', 'denoiseSamples', 'denoiseRadius', 'denoiseIterations', 'aoTones', 'accumulate', 'transparencyAware'];
  VX3._aoPass = function (scene, camera, w, h, o) {
    const T = THREE, N = VX3.A.N8AOPass, cfg = Object.assign({}, VX3.AO, o || {});
    if (!N) return null;
    const p = new N(scene, camera, w, h);
    p.configuration.gammaCorrection = false;        // OutputPass further down the chain does ACES tone-mapping + sRGB, so N8AO must output linear HDR
    p.configuration.renderMode = 0;                 // Combined: beauty × AO
    if (cfg.quality) p.setQualityMode(cfg.quality);
    for (const k of AO_KEYS) if (k !== 'color' && cfg[k] != null && k in p.configuration) p.configuration[k] = cfg[k];
    p.configuration.color = new T.Color(cfg.color || '#000000');
    p.enabled = o && o.enabled === false ? false : true;
    return p;
  };
  VX3._aoApply = function (pass, cfg) {
    const T = THREE;
    if (cfg.quality) pass.setQualityMode(cfg.quality);
    for (const k of AO_KEYS) if (k !== 'color' && cfg[k] != null && k in pass.configuration) pass.configuration[k] = cfg[k];
    if (cfg.color != null) pass.configuration.color = new T.Color(cfg.color);
    return pass;
  };

  // ---------- world ----------
  VX3.world = function (o = {}) {
    const T = THREE, A = VX3.A, S = window.VX_SCALE || 1;
    const cv = E('canvas', VX.el.gl, `position:absolute;left:0;top:0;width:${W}px;height:${H}px`);
    const renderer = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(S); renderer.setSize(W, H, false);
    renderer.transmissionResolutionScale = o.transmissionScale == null ? .5 : o.transmissionScale;   // ½-res refraction buffer: ≈2× faster in SwiftShader, barely visible
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure || 1.0; renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(o.fov || 35, W / H, .02, 800);
    const bg = VX3.background(scene, o);
    // environment: CC0 HDRI when downloaded, else Three's RoomEnvironment (procedural studio)
    const pm = new T.PMREMGenerator(renderer);
    const hn = o.hdri && VX3.hdr[o.hdri] ? o.hdri : Object.keys(VX3.hdr)[0];
    scene.environment = hn ? pm.fromEquirectangular(VX3.hdr[hn]).texture : pm.fromScene(new A.RoomEnvironment(), .04).texture;
    scene.environmentIntensity = o.envIntensity == null ? 1 : o.envIntensity;
    if (o.envRotation) scene.environmentRotation.set(...o.envRotation);
    // lights: key (shadows) + two coloured rims (accent palette) + low ambient
    const key = new T.DirectionalLight(0xfff4e6, o.key == null ? 2.6 : o.key); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0003; key.shadow.normalBias = .015; key.shadow.radius = 4;
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .1, far: 60 });
    scene.add(key, key.target);
    const rimA = new T.DirectionalLight(new T.Color((o.rim || [])[0] || (o.palette || [])[0] || '#6a8cff'), o.rimI == null ? 2.2 : o.rimI);
    const rimB = new T.DirectionalLight(new T.Color((o.rim || [])[1] || (o.palette || [])[1] || '#00c2ff'), o.rimI == null ? 1.6 : o.rimI * .75);
    scene.add(rimA, rimA.target, rimB, rimB.target);
    const amb = new T.AmbientLight(0xffffff, .08); scene.add(amb);
    // post: MSAA render target → bloom → output (tone map + sRGB)
    const rt = new T.WebGLRenderTarget(W * S, H * S, { type: T.HalfFloatType, samples: o.msaa == null ? 4 : o.msaa });
    const composer = new A.EffectComposer(renderer, rt); composer.setPixelRatio(S); composer.setSize(W, H);
    // AO (v1.8): N8AOPass renders the scene itself (it replaces RenderPass) when o.ao is set
    const ao = o.ao ? VX3._aoPass(scene, camera, W * S, H * S, o.ao === true ? {} : o.ao) : null;
    if (o.ao && !ao) console.warn('VX3.world: ao requested but N8AO is not loaded — falling back to plain RenderPass');
    composer.addPass(ao || new A.RenderPass(scene, camera));
    const bl = Object.assign({ strength: .55, radius: .5, threshold: .82 }, o.bloom || {});
    const bloom = new A.UnrealBloomPass(new T.Vector2(W * S / 2, H * S / 2), bl.strength, bl.radius, bl.threshold); composer.addPass(bloom);
    composer.addPass(new A.OutputPass());
    const X = { T, renderer, scene, camera, composer, bloom, bg, key, rimA, rimB, amb, canvas: cv, ao };
    // live AO control: X.setAO({aoRadius, intensity, quality, halfRes, ...}) retunes, X.setAO(false) switches off, X.setAO(true) back on
    X.setAO = function (cfg) {
      if (!X.ao) return null;
      if (cfg === false) { X.ao.enabled = false; return X.ao; }
      if (cfg === true) { X.ao.enabled = true; return X.ao; }
      X.ao.enabled = true; return VX3._aoApply(X.ao, cfg || {});
    };
    // aim the light rig at a point (stations): key from top-front-right, rims from behind
    X.rig = function (c, s = 1, o2 = {}) {
      const v = new T.Vector3(...c);
      key.position.copy(v).add(new T.Vector3(...(o2.keyDir || [4, 7, 6])).multiplyScalar(s)); key.target.position.copy(v);
      const b = (o2.shadow || 6) * s; Object.assign(key.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: .05 * s, far: 40 * s }); key.shadow.camera.updateProjectionMatrix();
      rimA.position.copy(v).add(new T.Vector3(...(o2.rimA || [-6, 3, -6])).multiplyScalar(s)); rimA.target.position.copy(v);
      rimB.position.copy(v).add(new T.Vector3(...(o2.rimB || [6, -2, -5])).multiplyScalar(s)); rimB.target.position.copy(v);
    };
    X.render = function (t) { bg.update(t); composer.render(); };
    VX3.X = X; return X;
  };

  // ---------- camera track with continuous drift ----------
  VX3.cam = function (keys, o = {}) {
    const tr = CINE.track(keys, { tension: o.tension == null ? .9 : o.tension });
    const drift = o.drift == null ? 1 : o.drift;
    const f = t => {
      const k = tr(t), d = Math.hypot(k.p[0] - k.l[0], k.p[1] - k.l[1], k.p[2] - k.l[2]);
      // breathing hand-held drift (≈1.2 % of distance) — guarantees the camera never stands still
      const a = .012 * d * drift, p = [k.p[0] + a * noise1(t * .45, 3), k.p[1] + a * noise1(t * .38, 5), k.p[2] + a * .6 * noise1(t * .41, 9)];
      return { p, l: k.l, fov: k.fov || 35, roll: (k.roll || 0) + .004 * drift * noise1(t * .3, 13) };
    };
    VX3._cam = f; return f;
  };
  VX3.camState = t => VX3._cam ? VX3._cam(t) : null;
  VX3.place = function (cam, v) {
    if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
    cam.position.set(...v.p); cam.up.set(0, 1, 0); cam.lookAt(...v.l); if (v.roll) cam.rotateZ(v.roll);
  };

  // ---------- geometry helpers ----------
  VX3.rbox = (w, h, d, r = .05, seg = 4) => new VX3.A.RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
  // rounded-rectangle slab (phones, camera bumps): extruded shape with bevel, centred, thickness along z
  VX3.slab = function (w, h, d, r, bevel = .02, curve = 10) {
    const T = THREE, s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(1e-3, d - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: curve });
    g.translate(0, 0, -(d - 2 * bevel) / 2); g.computeVertexNormals(); return g;
  };
  // lens element: LatheGeometry from two spherical caps (R1 front, R2 back; negative R = concave), thickness tc, radius r
  VX3.lens = function (r, tc, R1, R2, seg = 48) {
    const T = THREE, pts = [], n = 18;
    const sag = (R, y) => R === 0 ? 0 : Math.sign(R) * (Math.abs(R) - Math.sqrt(Math.max(0, R * R - y * y)));
    for (let i = 0; i <= n; i++) { const y = r * i / n; pts.push(new T.Vector2(y, tc / 2 - sag(R1, y))); }
    for (let i = n; i >= 0; i--) { const y = r * i / n; pts.push(new T.Vector2(y, -tc / 2 + sag(R2, y))); }
    const g = new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(1e-4, p.x), p.y)), seg); g.rotateX(Math.PI / 2); g.computeVertexNormals(); return g;   // optical axis = z
  };
  VX3.tube = (pts, r = .01, seg = 40, rad = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rad, false);
  VX3.contactShadow = function (w, d, op = .55, soft = .5) {
    const T = THREE, c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 64 * (1 - soft) * .6, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: op, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
  };
  VX3.tex = {
    canvas(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); } return t; },
    // fine noise for roughness / brushed metal
    noise(w = 256, h = 256, seed = 1, o = {}) { const R = rng(seed); return VX3.tex.canvas(w, h, (g) => { const im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { let v = 128 + (R() - .5) * (o.amp || 60); if (o.brushed) v = 128 + (R() - .5) * 20 + 30 * Math.sin(i % w * .0 + Math.floor(i / w) * 1.7 + R()); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }, { linear: true, repeat: o.repeat }); },
  };

  // ---------- material presets (real-world references in docs/04-materials.md) ----------
  const P = (o, d) => new THREE.MeshPhysicalMaterial(Object.assign(d, o || {}));
  VX3.mat = {
    aluminium: o => P(o, { color: '#d4d6da', metalness: 1, roughness: .32, clearcoat: .2 }),
    anodized: o => P(o, { color: '#3a4250', metalness: .85, roughness: .38 }),
    titanium: o => P(o, { color: '#8e8a84', metalness: 1, roughness: .3 }),
    steel: o => P(o, { color: '#b9bdc2', metalness: 1, roughness: .22 }),
    gold: o => P(o, { color: '#ffc768', metalness: 1, roughness: .2 }),
    copper: o => P(o, { color: '#f2a07b', metalness: 1, roughness: .28 }),
    tin: o => P(o, { color: '#c9ccd0', metalness: 1, roughness: .35 }),
    glass: o => P(o, { color: '#ffffff', metalness: 0, roughness: .02, transmission: 1, thickness: .3, ior: 1.52, specularIntensity: 1, envMapIntensity: 1.2 }),
    lensGlass: o => P(o, { color: '#f4f8ff', metalness: 0, roughness: .01, transmission: 1, thickness: .25, ior: 1.53, iridescence: .55, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 480], envMapIntensity: 1.4 }),
    frostedGlass: o => P(o, { color: '#1f2a3a', metalness: 0, roughness: .42, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1 }),
    blackGlass: o => P(o, { color: '#05070a', metalness: 0, roughness: .06, clearcoat: 1, clearcoatRoughness: .02 }),
    blackPlastic: o => P(o, { color: '#0d0e10', metalness: 0, roughness: .55 }),
    blackAnodized: o => P(o, { color: '#121316', metalness: .6, roughness: .45 }),
    pcb: o => P(o, { color: '#0f5a32', metalness: 0, roughness: .42, clearcoat: .6, clearcoatRoughness: .25 }),
    epoxy: o => P(o, { color: '#16171a', metalness: 0, roughness: .62 }),
    ceramic: o => P(o, { color: '#d8cfbd', metalness: 0, roughness: .55, clearcoat: .15 }),
    siliconDie: o => P(o, { color: '#3b3550', metalness: .55, roughness: .18, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [250, 900], clearcoat: .5 }),
    silicon: o => P(o, { color: '#4a4f5c', metalness: .5, roughness: .3 }),
    polyimide: o => P(o, { color: '#c97a1a', metalness: 0, roughness: .3, clearcoat: .7, transmission: .15, thickness: .05 }),
    mlcc: o => P(o, { color: '#bfa57c', metalness: 0, roughness: .6 }),
    rubber: o => P(o, { color: '#1a1a1a', metalness: 0, roughness: .9 }),
    emissive: (c, i = 2, o) => new THREE.MeshStandardMaterial(Object.assign({ color: '#000', emissive: new THREE.Color(c), emissiveIntensity: i, roughness: 1, metalness: 0 }, o || {})),
    dye: (c, o) => P(o, { color: c, metalness: 0, roughness: .25, transmission: .55, thickness: .2, attenuationColor: new THREE.Color(c), attenuationDistance: .3, clearcoat: .6 }),
  };
  VX3.shadowy = function (obj, cast = true, recv = true) { obj.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return obj; };
  // render hook (prio 20)
  VX3.hook = function () { VX.on(20, t => { if (VX3.X) VX3.X.render(t); }); };
})();
