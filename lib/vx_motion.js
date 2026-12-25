// ===== vx_motion.js — cinematic motion grammar, deterministic GLB AnimationMixer & PBR texture sets =====
// 100% deterministic (pure functions of t, seeded via rng/noise1 from vx_engine.js). Loaded after vx_studio.js.
(function () {
  const VXM = window.VXM = {};
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  // ---------- cinematic easing curves (input p in [0,1]) ----------
  const E = VXM.ease = {
    linear: p => cl(p),
    outCubic: p => { p = cl(p); return 1 - Math.pow(1 - p, 3); },
    inOutCubic: p => { p = cl(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
    outQuart: p => { p = cl(p); return 1 - Math.pow(1 - p, 4); },
    inOutQuart: p => { p = cl(p); return p < .5 ? 8 * p * p * p * p : 1 - Math.pow(-2 * p + 2, 4) / 2; },
    outExpo: p => { p = cl(p); return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); },
    inExpo: p => { p = cl(p); return p <= 0 ? 0 : Math.pow(2, 10 * p - 10); },
    outBack: (p, s = 1.45) => { p = cl(p); return 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2); },
    anticipate: (p, s = 1.2) => { p = cl(p); return p * p * ((s + 1) * p - s); },
    outElastic: p => {
      p = cl(p); if (p === 0 || p === 1) return p;
      return Math.pow(2, -10 * p) * Math.sin((p * 10 - .75) * (Math.PI * 2 / 3)) + 1;
    },
    // smooth weighted settle: tiny overshoot then crisp lock (product-film feel)
    weighted: p => {
      p = cl(p);
      if (p <= 0) return 0; if (p >= 1) return 1;
      return 1 - Math.exp(-6.5 * p) * Math.cos(p * Math.PI * 2.1);
    },
  };

  // ---------- time helpers ----------
  VXM.beatP = (t, t0, dur = .65, fn = E.outCubic) => fn(cl((t - t0) / Math.max(1e-4, dur)));
  VXM.lerp = (a, b, p) => a + (b - a) * p;
  VXM.lerpV = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);

  // Damped spring response starting at t0 (0 -> settles cleanly at 1)
  VXM.springAt = function (t, t0, o = {}) {
    const dt = t - t0; if (dt <= 0) return 0;
    const freq = o.freq == null ? 9.5 : o.freq;     // stiffness rad/s
    const damp = o.damp == null ? .68 : o.damp;     // < 1 = subtle overshoot
    if (damp < 1) {
      const wd = freq * Math.sqrt(1 - damp * damp);
      return 1 - Math.exp(-damp * freq * dt) * (Math.cos(wd * dt) + (damp * freq / wd) * Math.sin(wd * dt));
    }
    return 1 - Math.exp(-freq * dt) * (1 + freq * dt);
  };

  // Decaying impact / pulse impulse (0 -> peak -> rings down to 0)
  VXM.impulse = function (t, t0, o = {}) {
    const dt = t - t0; if (dt <= 0) return 0;
    const dur = o.dur || .65, decay = o.decay || 6.5, freq = o.freq || 22;
    if (dt > dur) return 0;
    return Math.exp(-decay * dt / dur) * Math.sin(freq * dt) * (o.amp == null ? 1 : o.amp);
  };

  // Subtle organic secondary motion so held objects breathe naturally
  VXM.secondary = function (obj, t, o = {}) {
    const sd = o.seed || 1, bob = o.bob == null ? .025 : o.bob, sway = o.sway == null ? .02 : o.sway;
    const baseY = o.baseY != null ? o.baseY : (obj.userData._baseY != null ? obj.userData._baseY : (obj.userData._baseY = obj.position.y));
    obj.position.y = baseY + bob * noise1(t * (o.speed || .55), sd * 13 + 3);
    obj.rotation.z = sway * noise1(t * (o.speed || .42), sd * 17 + 7);
    obj.rotation.x = (o.tilt == null ? sway * .6 : o.tilt) * noise1(t * (o.speed || .38), sd * 23 + 11);
    return obj;
  };

  // ---------- cinematic camera helpers ----------
  // Add subtle deterministic impact shake to a {p,l,fov,roll} camera state around beat times
  VXM.shake = function (camState, t, events = [], o = {}) {
    const amp = o.amp == null ? .025 : o.amp;
    let dx = 0, dy = 0, dr = 0;
    for (let i = 0; i < events.length; i++) {
      const ev = events[i], t0 = typeof ev === 'number' ? ev : ev.t, k = typeof ev === 'number' ? 1 : (ev.k || 1);
      const dt = t - t0;
      if (dt > 0 && dt < .45) {
        const env = Math.exp(-10 * dt) * amp * k;
        dx += env * noise1(t * 48, 101 + i * 7);
        dy += env * noise1(t * 53, 211 + i * 11);
        dr += env * .35 * noise1(t * 41, 307 + i * 5);
      }
    }
    return { p: [camState.p[0] + dx, camState.p[1] + dy, camState.p[2]], l: camState.l, fov: camState.fov, roll: (camState.roll || 0) + dr };
  };

  // Smooth eased orbital camera pose around center
  VXM.orbit = function (center, r, t, t0, t1, o = {}) {
    const p = (o.ease || E.inOutCubic)(cl((t - t0) / Math.max(1e-4, t1 - t0)));
    const a = VXM.lerp(o.a0 == null ? -.55 : o.a0, o.a1 == null ? .55 : o.a1, p);
    const el = VXM.lerp(o.elev0 == null ? .22 : o.elev0, o.elev1 == null ? .32 : o.elev1, p);
    const rr = Array.isArray(r) ? VXM.lerp(r[0], r[1], p) : r;
    const cy = Math.cos(el) * rr;
    return {
      p: [center[0] + Math.sin(a) * cy, center[1] + Math.sin(el) * rr, center[2] + Math.cos(a) * cy],
      l: o.look || center,
      fov: Array.isArray(o.fov) ? VXM.lerp(o.fov[0], o.fov[1], p) : (o.fov || 30),
    };
  };

  // Distance from camera pose to an object or [x,y,z] (plug into VXS.dof({ focus: t => ... }))
  VXM.focusDist = function (camPose, target) {
    const T = THREE, p = new T.Vector3(...camPose.p);
    let q;
    if (Array.isArray(target)) q = new T.Vector3(...target);
    else { target.updateMatrixWorld(true); q = new T.Box3().setFromObject(target).getCenter(new T.Vector3()); }
    return p.distanceTo(q);
  };

  // ---------- PBR texture trio loader (Poly Haven via `vx.py texture`) ----------
  VXM.pbr = function (prefix, o = {}) {
    const T = THREE, rep = o.repeat || [1, 1];
    const prep = (tex, linear) => {
      if (!tex) return null;
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(rep[0], rep[1]);
      tex.colorSpace = linear ? T.NoColorSpace : T.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      return tex;
    };
    const map = prep(VX3.imgs[prefix + '_diff'] ? VX3.img(prefix + '_diff') : null, false);
    const normalMap = prep(VX3.imgs[prefix + '_nor'] ? VX3.img(prefix + '_nor', { linear: true }) : null, true);
    const roughnessMap = prep(VX3.imgs[prefix + '_rough'] ? VX3.img(prefix + '_rough', { linear: true }) : null, true);
    const params = Object.assign({
      color: '#ffffff',
      metalness: o.metalness == null ? 0 : o.metalness,
      roughness: roughnessMap ? 1.0 : (o.roughness == null ? .5 : o.roughness),
      normalScale: new T.Vector2(o.normalScale == null ? 1 : o.normalScale, o.normalScale == null ? 1 : o.normalScale),
    }, o.mat || {});
    if (map) params.map = map;
    if (normalMap) params.normalMap = normalMap;
    if (roughnessMap) params.roughnessMap = roughnessMap;
    return new T.MeshPhysicalMaterial(params);
  };

  // ---------- real GLB hero loader + deterministic AnimationMixer ----------
  VXM.glb = function (nameOrGltf, o = {}) {
    const T = THREE;
    const gltf = typeof nameOrGltf === 'string' ? VX3.gltf[nameOrGltf] : nameOrGltf;
    if (!gltf) { console.warn('VXM.glb missing:', nameOrGltf); return null; }
    const root = new T.Group();
    const inner = o.clone ? gltf.scene.clone(true) : gltf.scene;
    root.add(inner);

    // Quality upgrade on all embedded PBR materials
    inner.traverse(obj => {
      if (!obj.isMesh) return;
      obj.castShadow = o.castShadow !== false;
      obj.receiveShadow = o.receiveShadow !== false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(m => {
        if (!m) return;
        if (o.envMapIntensity != null && 'envMapIntensity' in m) m.envMapIntensity = o.envMapIntensity;
        ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach(k => {
          if (m[k]) m[k].anisotropy = 8;
        });
      });
    });

    // Normalize scale & center so framing is predictable
    inner.updateMatrixWorld(true);
    let box = new T.Box3().setFromObject(inner);
    const sz = box.getSize(new T.Vector3());
    const maxDim = Math.max(sz.x, sz.y, sz.z, 1e-5);
    if (o.size) inner.scale.multiplyScalar(o.size / maxDim);
    inner.updateMatrixWorld(true);
    box = new T.Box3().setFromObject(inner);
    const c = box.getCenter(new T.Vector3());
    if (o.center !== false) {
      inner.position.x -= c.x;
      inner.position.z -= c.z;
      inner.position.y -= (o.bottom === false ? c.y : box.min.y) - (o.y || 0);
    }
    root.updateMatrixWorld(true);

    // Deterministic AnimationMixer wrapper (safe even if GLB has 0 clips)
    const clips = gltf.animations || [];
    const mixer = clips.length ? new T.AnimationMixer(inner) : null;
    const actions = {};
    if (mixer) {
      clips.forEach((clip, idx) => {
        const a = mixer.clipAction(clip);
        a.setLoop(T.LoopRepeat, Infinity);
        actions[clip.name] = a;
        if (idx === 0) actions.__first = a;
      });
    }
    let activeKey = null;
    function play(t, opts = {}) {
      if (!mixer || !clips.length) return;
      const key = opts.clip || clips[0].name;
      const clip = clips.find(k => k.name === key) || clips[0];
      const act = actions[clip.name] || actions.__first;
      if (activeKey !== clip.name) {
        Object.values(actions).forEach(a => a.stop());
        act.reset().play();
        activeKey = clip.name;
      }
      const speed = opts.speed == null ? 1 : opts.speed;
      const dt = Math.max(0, (t - (opts.start || 0)) * speed);
      const dur = Math.max(1e-4, clip.duration);
      const localT = opts.loop === false ? Math.min(dt, dur - 1e-4) : (dt % dur);
      mixer.setTime(localT);
    }

    const finalBox = new T.Box3().setFromObject(root);
    return {
      group: root,
      scene: inner,
      clips: clips.map(k => ({ name: k.name, duration: k.duration })),
      box: finalBox,
      size: finalBox.getSize(new T.Vector3()),
      center: finalBox.getCenter(new T.Vector3()),
      mixer,
      play,
    };
  };
})();
